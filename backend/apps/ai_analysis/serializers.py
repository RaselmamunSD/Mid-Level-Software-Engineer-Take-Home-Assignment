"""Serializers for AI lead analysis."""
from rest_framework import serializers
from .models import LeadAnalysis


class LeadAnalysisSerializer(serializers.ModelSerializer):
    """Serializes a LeadAnalysis record."""

    lead_name = serializers.CharField(source="lead.name", read_only=True)
    lead_email = serializers.EmailField(source="lead.email", read_only=True)
    lead_company = serializers.CharField(source="lead.company", read_only=True)

    class Meta:
        model = LeadAnalysis
        fields = [
            "id",
            "lead",
            "lead_name",
            "lead_email",
            "lead_company",
            "category",
            "score",
            "summary",
            "recommended_action",
            "reasoning",
            "provider",
            "model_name",
            "created_at",
        ]
        read_only_fields = fields


class AnalyzeLeadRequestSerializer(serializers.Serializer):
    """Optional parameters when triggering AI lead analysis."""

    force = serializers.BooleanField(required=False, default=False)
