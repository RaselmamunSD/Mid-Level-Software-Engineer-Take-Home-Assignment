"""Serializers for Lead CRUD and validation."""
from datetime import datetime
import re
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from .models import Lead


PHONE_PATTERN = re.compile(r"^[0-9+\-().\s]{7,25}$")


class LeadSerializer(serializers.ModelSerializer):
    """Serializes Lead records including latest AI qualification fields."""

    ai_category = serializers.SerializerMethodField()
    ai_score = serializers.SerializerMethodField()
    ai_summary = serializers.SerializerMethodField()
    recommended_next_action = serializers.SerializerMethodField()
    last_analyzed_at = serializers.SerializerMethodField()
    created_by_email = serializers.EmailField(source="created_by.email", read_only=True)
    analyze_with_ai = serializers.BooleanField(write_only=True, required=False, default=False)
    ai_warning = serializers.CharField(read_only=True, required=False, allow_null=True)

    class Meta:
        model = Lead
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "company",
            "message",
            "status",
            "ai_category",
            "ai_score",
            "ai_summary",
            "recommended_next_action",
            "last_analyzed_at",
            "created_by",
            "created_by_email",
            "created_at",
            "updated_at",
            "analyze_with_ai",
            "ai_warning",
        ]
        read_only_fields = [
            "id",
            "created_by",
            "created_by_email",
            "created_at",
            "updated_at",
            "ai_warning",
        ]

    def _get_latest_analysis(self, obj: Lead):
        if hasattr(obj, "latest_category"):
            return None
        if not hasattr(obj, "_cached_latest_analysis"):
            obj._cached_latest_analysis = obj.analyses.first()
        return obj._cached_latest_analysis

    def get_ai_category(self, obj: Lead) -> str | None:
        if hasattr(obj, "latest_category"):
            return obj.latest_category
        latest = self._get_latest_analysis(obj)
        return latest.category if latest else None

    def get_ai_score(self, obj: Lead) -> int | None:
        if hasattr(obj, "latest_score"):
            return obj.latest_score
        latest = self._get_latest_analysis(obj)
        return latest.score if latest else None

    def get_ai_summary(self, obj: Lead) -> str | None:
        if hasattr(obj, "latest_summary"):
            return obj.latest_summary
        latest = self._get_latest_analysis(obj)
        return latest.summary if latest else None

    def get_recommended_next_action(self, obj: Lead) -> str | None:
        if hasattr(obj, "latest_recommended_action"):
            return obj.latest_recommended_action
        latest = self._get_latest_analysis(obj)
        return latest.recommended_action if latest else None

    @extend_schema_field(serializers.DateTimeField(allow_null=True))
    def get_last_analyzed_at(self, obj: Lead) -> datetime | None:
        if hasattr(obj, "last_analyzed_at"):
            return obj.last_analyzed_at
        latest = self._get_latest_analysis(obj)
        return latest.created_at if latest else None

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Full name must be at least 2 characters long.")
        return cleaned

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        qs = Lead.objects.filter(email__iexact=normalized)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A lead with this email address already exists.")
        return normalized

    def validate_phone(self, value: str) -> str:
        cleaned = value.strip()
        if cleaned and not PHONE_PATTERN.match(cleaned):
            raise serializers.ValidationError(
                "Phone number must be 7-25 characters and contain only digits, spaces, or +-()."
            )
        return cleaned

    def validate_message(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError("Message must be at least 5 characters long.")
        return cleaned
