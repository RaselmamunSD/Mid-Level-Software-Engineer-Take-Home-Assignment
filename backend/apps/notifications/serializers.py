"""Serializers for notifications."""
from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Serializes email notification delivery records."""

    lead_name = serializers.CharField(source="lead.name", read_only=True)
    lead_email = serializers.EmailField(source="lead.email", read_only=True)

    class Meta:
        model = Notification
        fields = [
            "id",
            "lead",
            "lead_name",
            "lead_email",
            "notification_type",
            "recipient",
            "status",
            "provider_message_id",
            "error_message",
            "created_at",
        ]
        read_only_fields = fields
