"""Business logic and dashboard aggregation service layer for leads."""
from datetime import timedelta
import logging
from typing import Any

from django.db import transaction
from django.db.models import Count, OuterRef, Subquery
from django.db.models.functions import TruncDate
from django.utils import timezone

from apps.ai_analysis.models import AICategory, LeadAnalysis
from apps.ai_analysis.services import AIProviderError, analyze_lead
from apps.notifications.services import send_qualified_lead_notification
from .models import Lead, LeadStatus

logger = logging.getLogger(__name__)


def get_annotated_leads_queryset():
    """Return Lead queryset annotated with each lead's latest AI analysis fields."""
    latest_analysis = LeadAnalysis.objects.filter(lead=OuterRef("pk")).order_by("-created_at")
    return Lead.objects.select_related("created_by").annotate(
        latest_category=Subquery(latest_analysis.values("category")[:1]),
        latest_score=Subquery(latest_analysis.values("score")[:1]),
        latest_summary=Subquery(latest_analysis.values("summary")[:1]),
        latest_recommended_action=Subquery(latest_analysis.values("recommended_action")[:1]),
        last_analyzed_at=Subquery(latest_analysis.values("created_at")[:1]),
    )


def create_lead(
    *,
    validated_data: dict[str, Any],
    user,
    analyze_with_ai: bool = False,
) -> tuple[Lead, str | None]:
    """
    Create a lead and optionally trigger AI analysis without blocking lead creation
    if the AI provider is unavailable.
    """
    with transaction.atomic():
        lead = Lead.objects.create(created_by=user, **validated_data)

    ai_warning: str | None = None
    if analyze_with_ai:
        try:
            analyze_lead(lead, force=False)
        except AIProviderError as exc:
            logger.warning("Optional AI analysis skipped on lead_id=%s: %s", lead.id, exc)
            ai_warning = str(exc)

    if lead.status == LeadStatus.QUALIFIED:
        send_qualified_lead_notification(lead)

    return lead, ai_warning


def update_lead(*, lead: Lead, validated_data: dict[str, Any]) -> Lead:
    """
    Update a lead and trigger a sales notification only on a real transition
    into the Qualified status.
    """
    previous_status = lead.status
    with transaction.atomic():
        for field, value in validated_data.items():
            setattr(lead, field, value)
        lead.save()

    if previous_status != LeadStatus.QUALIFIED and lead.status == LeadStatus.QUALIFIED:
        send_qualified_lead_notification(lead)

    return lead


def get_dashboard_stats() -> dict[str, int]:
    """Compute dynamic lead and AI category statistics from the database."""
    status_counts = {
        row["status"]: row["count"]
        for row in Lead.objects.values("status").annotate(count=Count("id"))
    }
    total_leads = sum(status_counts.values())

    annotated = get_annotated_leads_queryset()
    category_counts = {
        row["latest_category"]: row["count"]
        for row in annotated.values("latest_category").annotate(count=Count("id"))
        if row["latest_category"]
    }

    return {
        "total_leads": total_leads,
        "new_leads": status_counts.get(LeadStatus.NEW, 0),
        "contacted_leads": status_counts.get(LeadStatus.CONTACTED, 0),
        "qualified_leads": status_counts.get(LeadStatus.QUALIFIED, 0),
        "closed_leads": status_counts.get(LeadStatus.CLOSED, 0),
        "hot_leads": category_counts.get(AICategory.HOT, 0),
        "warm_leads": category_counts.get(AICategory.WARM, 0),
        "cold_leads": category_counts.get(AICategory.COLD, 0),
    }


def get_dashboard_charts(days: int = 14) -> dict[str, Any]:
    """Compute chart series for status breakdown, AI category breakdown, and daily trends."""
    stats = get_dashboard_stats()

    by_status = [
        {"status": LeadStatus.NEW, "count": stats["new_leads"]},
        {"status": LeadStatus.CONTACTED, "count": stats["contacted_leads"]},
        {"status": LeadStatus.QUALIFIED, "count": stats["qualified_leads"]},
        {"status": LeadStatus.CLOSED, "count": stats["closed_leads"]},
    ]

    by_category = [
        {"category": AICategory.HOT, "count": stats["hot_leads"]},
        {"category": AICategory.WARM, "count": stats["warm_leads"]},
        {"category": AICategory.COLD, "count": stats["cold_leads"]},
    ]

    today = timezone.now().date()
    start_date = today - timedelta(days=days - 1)
    daily_qs = (
        Lead.objects.filter(created_at__date__gte=start_date)
        .annotate(day=TruncDate("created_at"))
        .values("day")
        .annotate(count=Count("id"))
        .order_by("day")
    )
    daily_map = {row["day"]: row["count"] for row in daily_qs}

    creation_trends = []
    for offset in range(days):
        current_day = start_date + timedelta(days=offset)
        creation_trends.append(
            {
                "date": current_day.isoformat(),
                "count": daily_map.get(current_day, 0),
            }
        )

    return {
        "by_status": by_status,
        "by_category": by_category,
        "creation_trends": creation_trends,
    }
