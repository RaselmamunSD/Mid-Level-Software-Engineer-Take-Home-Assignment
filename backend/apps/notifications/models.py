"""Email notification tracking model."""
from django.db import models


class NotificationType(models.TextChoices):
    LEAD_QUALIFIED = "lead_qualified", "Lead Qualified"


class NotificationStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    SENT = "sent", "Sent"
    FAILED = "failed", "Failed"


class Notification(models.Model):
    """Records every email notification attempt and delivery outcome."""

    lead = models.ForeignKey(
        "leads.Lead",
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    notification_type = models.CharField(
        max_length=32,
        choices=NotificationType.choices,
        default=NotificationType.LEAD_QUALIFIED,
    )
    recipient = models.EmailField(max_length=255)
    status = models.CharField(
        max_length=16,
        choices=NotificationStatus.choices,
        default=NotificationStatus.PENDING,
        db_index=True,
    )
    provider_message_id = models.CharField(max_length=255, blank=True, default="")
    error_message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["lead", "notification_type", "status"],
                name="notif_lead_type_status_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"Notification #{self.id} ({self.notification_type} -> {self.status})"
