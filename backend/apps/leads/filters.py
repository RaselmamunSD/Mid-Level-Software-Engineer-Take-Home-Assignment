"""Django-filter definitions for leads."""
import django_filters
from .models import Lead, LeadStatus


class LeadFilter(django_filters.FilterSet):
    """Filter leads by status, latest AI category, and creation date range."""

    status = django_filters.ChoiceFilter(choices=LeadStatus.choices)
    ai_category = django_filters.CharFilter(field_name="latest_category", lookup_expr="iexact")
    created_after = django_filters.DateFilter(field_name="created_at", lookup_expr="date__gte")
    created_before = django_filters.DateFilter(field_name="created_at", lookup_expr="date__lte")

    class Meta:
        model = Lead
        fields = ["status", "ai_category", "created_after", "created_before"]
