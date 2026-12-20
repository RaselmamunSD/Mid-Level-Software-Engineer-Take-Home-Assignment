"""AI lead analysis history model."""
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class AICategory(models.TextChoices):
    HOT = "Hot", "Hot"
    WARM = "Warm", "Warm"
    COLD = "Cold", "Cold"


class LeadAnalysis(models.Model):
    """Stores historical AI qualification analyses for a lead."""

    lead = models.ForeignKey(
        "leads.Lead",
        on_delete=models.CASCADE,
        related_name="analyses",
    )
    category = models.CharField(
        max_length=10,
        choices=AICategory.choices,
        db_index=True,
    )
    score = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    summary = models.TextField()
    recommended_action = models.TextField()
    reasoning = models.TextField()
    provider = models.CharField(max_length=50, default="gemini")
    model_name = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "Lead analyses"
        indexes = [
            models.Index(fields=["lead", "-created_at"], name="analysis_lead_latest_idx"),
            models.Index(fields=["category"], name="analysis_category_idx"),
        ]

    def __str__(self) -> str:
        return f"Analysis #{self.id} for Lead #{self.lead_id} ({self.category} - {self.score})"
