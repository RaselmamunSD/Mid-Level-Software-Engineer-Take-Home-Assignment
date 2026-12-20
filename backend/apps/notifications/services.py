"""Dedicated service layer for Resend email notifications."""
from html import escape
import logging

from django.conf import settings
from django.db import transaction
import httpx

from apps.leads.models import Lead
from .models import Notification, NotificationStatus, NotificationType

logger = logging.getLogger(__name__)

RESEND_EMAILS_URL = "https://api.resend.com/emails"


def _build_qualified_lead_email(lead: Lead) -> tuple[str, str, str]:
    """Build subject, HTML body, and plain-text body for a qualified lead."""
    latest_analysis = lead.analyses.first()
    subject = f"Qualified Lead Alert: {lead.name} ({lead.company or 'No Company'})"

    ai_section_text = ""
    ai_section_html = ""
    if latest_analysis:
        ai_section_text = (
            f"\nAI Category: {latest_analysis.category} (Score: {latest_analysis.score}/100)\n"
            f"AI Summary: {latest_analysis.summary}\n"
            f"Recommended Action: {latest_analysis.recommended_action}\n"
        )
        ai_section_html = (
            f"<p><strong>AI Category:</strong> {escape(latest_analysis.category)} "
            f"(Score: {latest_analysis.score}/100)</p>"
            f"<p><strong>AI Summary:</strong> {escape(latest_analysis.summary)}</p>"
            f"<p><strong>Recommended Action:</strong> {escape(latest_analysis.recommended_action)}</p>"
        )

    text_body = (
        f"A lead has been marked as Qualified.\n\n"
        f"Name: {lead.name}\n"
        f"Email: {lead.email}\n"
        f"Phone: {lead.phone or 'N/A'}\n"
        f"Company: {lead.company or 'N/A'}\n"
        f"Message: {lead.message}\n"
        f"{ai_section_text}"
    )

    html_body = (
        "<h2>Qualified Lead Notification</h2>"
        "<p>A lead has transitioned to <strong>Qualified</strong> status.</p>"
        f"<p><strong>Name:</strong> {escape(lead.name)}</p>"
        f"<p><strong>Email:</strong> {escape(lead.email)}</p>"
        f"<p><strong>Phone:</strong> {escape(lead.phone or 'N/A')}</p>"
        f"<p><strong>Company:</strong> {escape(lead.company or 'N/A')}</p>"
        f"<p><strong>Message:</strong><br/>{escape(lead.message)}</p>"
        f"{ai_section_html}"
    )
    return subject, html_body, text_body


def send_qualified_lead_notification(lead: Lead) -> Notification | None:
    """
    Send a sales team email via Resend when a lead becomes Qualified.

    Guards against duplicate notifications if a 'sent' record already exists
    for this lead and notification_type. Never raises on provider failure so
    lead updates are not blocked.
    """
    already_sent = Notification.objects.filter(
        lead=lead,
        notification_type=NotificationType.LEAD_QUALIFIED,
        status=NotificationStatus.SENT,
    ).exists()
    if already_sent:
        logger.info("Skipping duplicate qualified notification for lead_id=%s", lead.id)
        return None

    recipient = getattr(settings, "SALES_TEAM_EMAIL", "sales@example.com").strip()
    api_key = getattr(settings, "RESEND_API_KEY", "").strip()
    from_email = getattr(settings, "RESEND_FROM_EMAIL", "LeadFlow AI <onboarding@resend.dev>").strip()
    timeout = getattr(settings, "RESEND_TIMEOUT_SECONDS", 15)

    with transaction.atomic():
        notification = Notification.objects.create(
            lead=lead,
            notification_type=NotificationType.LEAD_QUALIFIED,
            recipient=recipient,
            status=NotificationStatus.PENDING,
        )

    if not api_key:
        notification.status = NotificationStatus.FAILED
        notification.error_message = "RESEND_API_KEY is not configured."
        notification.save(update_fields=["status", "error_message"])
        logger.warning("Resend API key missing; notification_id=%s marked failed.", notification.id)
        return notification

    subject, html_body, text_body = _build_qualified_lead_email(lead)
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "from": from_email,
        "to": [recipient],
        "subject": subject,
        "html": html_body,
        "text": text_body,
    }

    try:
        with httpx.Client(timeout=timeout) as client:
            response = client.post(RESEND_EMAILS_URL, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
            notification.status = NotificationStatus.SENT
            notification.provider_message_id = str(data.get("id", ""))
            notification.error_message = ""
    except httpx.TimeoutException:
        notification.status = NotificationStatus.FAILED
        notification.error_message = "Resend API request timed out."
        logger.warning("Resend timeout for notification_id=%s", notification.id)
    except httpx.HTTPStatusError as exc:
        notification.status = NotificationStatus.FAILED
        notification.error_message = f"Resend API returned HTTP {exc.response.status_code}."
        logger.warning(
            "Resend HTTP %s for notification_id=%s",
            exc.response.status_code,
            notification.id,
        )
    except (httpx.HTTPError, ValueError) as exc:
        notification.status = NotificationStatus.FAILED
        notification.error_message = f"Resend communication error: {type(exc).__name__}"
        logger.warning("Resend error for notification_id=%s: %s", notification.id, exc)

    notification.save(update_fields=["status", "provider_message_id", "error_message"])
    return notification
