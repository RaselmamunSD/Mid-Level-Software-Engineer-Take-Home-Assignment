"""Lead domain model."""
from django.conf import settings
from django.db import models


class LeadStatus(models.TextChoices):
    NEW = "New", "New"
    CONTACTED = "Contacted", "Contacted"
    QUALIFIED = "Qualified", "Qualified"
    CLOSED = "Closed", "Closed"


class Lead(models.Model):
    """Represents a prospective customer lead."""

    name = models.CharField(max_length=150)
    email = models.EmailField(max_length=255, unique=True, db_index=True)
    phone = models.CharField(max_length=30, blank=True, default="")
    company = models.CharField(max_length=150, blank=True, default="")
    message = models.TextField()
    status = models.CharField(
        max_length=20,
        choices=LeadStatus.choices,
        default=LeadStatus.NEW,
        db_index=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="leads",
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"], name="lead_status_created_idx"),
            models.Index(fields=["created_at"], name="lead_created_at_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.email})"
