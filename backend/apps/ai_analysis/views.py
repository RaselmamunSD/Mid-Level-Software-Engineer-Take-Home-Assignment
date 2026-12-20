"""API views for AI lead analysis."""
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.leads.models import Lead
from .models import LeadAnalysis
from .serializers import AnalyzeLeadRequestSerializer, LeadAnalysisSerializer
from .services import AIProviderError, analyze_lead


class LeadAnalyzeView(APIView):
    """Trigger AI qualification analysis for a specific lead."""

    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_analysis"
    serializer_class = AnalyzeLeadRequestSerializer

    @extend_schema(
        request=AnalyzeLeadRequestSerializer,
        responses={200: LeadAnalysisSerializer, 201: LeadAnalysisSerializer},
    )
    def post(self, request, pk: int):
        lead = get_object_or_404(Lead, pk=pk)
        req_serializer = AnalyzeLeadRequestSerializer(data=request.data)
        req_serializer.is_valid(raise_exception=True)
        force = req_serializer.validated_data.get("force", False)

        try:
            analysis, reused = analyze_lead(lead, force=force)
        except AIProviderError as exc:
            http_status = (
                status.HTTP_504_GATEWAY_TIMEOUT
                if exc.code == "timeout"
                else status.HTTP_503_SERVICE_UNAVAILABLE
            )
            return Response(
                {
                    "success": False,
                    "message": str(exc),
                    "code": exc.code,
                },
                status=http_status,
            )

        data = LeadAnalysisSerializer(analysis).data
        return Response(
            {
                "reused_cached": reused,
                "analysis": data,
            },
            status=status.HTTP_200_OK if reused else status.HTTP_201_CREATED,
        )


class LeadAnalysisHistoryView(APIView):
    """Retrieve the latest AI analysis and full analysis history for a lead."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: LeadAnalysisSerializer(many=True)})
    def get(self, request, pk: int):
        lead = get_object_or_404(Lead, pk=pk)
        analyses = lead.analyses.all()
        serializer = LeadAnalysisSerializer(analyses, many=True)
        return Response(
            {
                "lead_id": lead.id,
                "latest": serializer.data[0] if serializer.data else None,
                "history": serializer.data,
            },
            status=status.HTTP_200_OK,
        )


class AIAnalysisListView(generics.ListAPIView):
    """List all AI analyses across leads (filterable by category)."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = LeadAnalysisSerializer
    queryset = LeadAnalysis.objects.select_related("lead").all()
    filterset_fields = ["category", "lead"]
    search_fields = ["lead__name", "lead__email", "lead__company", "summary"]
    ordering_fields = ["created_at", "score"]
