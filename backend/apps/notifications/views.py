"""Notification API views."""
from rest_framework import generics, permissions
from .models import Notification
from .serializers import NotificationSerializer


class NotificationListView(generics.ListAPIView):
    """List email notification attempts and delivery statuses."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = NotificationSerializer
    queryset = Notification.objects.select_related("lead").all()
    filterset_fields = ["status", "notification_type", "lead"]
    search_fields = ["recipient", "lead__name", "lead__email", "error_message"]
    ordering_fields = ["created_at", "status"]
