"""API views for Lead CRUD and Dashboard analytics."""
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from common.permissions import IsOwnerOrAdmin
from .filters import LeadFilter
from .serializers import LeadSerializer
from .services import (
    create_lead,
    get_annotated_leads_queryset,
    get_dashboard_charts,
    get_dashboard_stats,
    update_lead,
)


class LeadViewSet(viewsets.ModelViewSet):
    """CRUD API for managing prospective customer leads."""

    serializer_class = LeadSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    filterset_class = LeadFilter
    search_fields = ["name", "email", "company", "message"]
    ordering_fields = ["created_at", "updated_at", "name", "status", "latest_score"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return get_annotated_leads_queryset()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = dict(serializer.validated_data)
        analyze_with_ai = validated.pop("analyze_with_ai", False)

        lead, ai_warning = create_lead(
            validated_data=validated,
            user=request.user,
            analyze_with_ai=analyze_with_ai,
        )
        fresh_lead = self.get_queryset().get(pk=lead.pk)
        output = self.get_serializer(fresh_lead).data
        if ai_warning:
            output["ai_warning"] = ai_warning
        return Response(output, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        validated = dict(serializer.validated_data)
        validated.pop("analyze_with_ai", None)

        updated = update_lead(lead=instance, validated_data=validated)
        fresh_lead = self.get_queryset().get(pk=updated.pk)
        return Response(self.get_serializer(fresh_lead).data, status=status.HTTP_200_OK)


class DashboardStatsView(APIView):
    """Return dynamic lead and AI category statistics."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: dict})
    def get(self, request):
        return Response(get_dashboard_stats(), status=status.HTTP_200_OK)


class DashboardChartsView(APIView):
    """Return dynamic chart datasets for the dashboard."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: dict})
    def get(self, request):
        try:
            days = int(request.query_params.get("days", 14))
            days = max(7, min(days, 90))
        except ValueError:
            days = 14
        return Response(get_dashboard_charts(days=days), status=status.HTTP_200_OK)
