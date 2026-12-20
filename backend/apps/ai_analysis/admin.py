from django.contrib import admin
from .models import LeadAnalysis


@admin.register(LeadAnalysis)
class LeadAnalysisAdmin(admin.ModelAdmin):
    list_display = ["id", "lead", "category", "score", "provider", "created_at"]
    list_filter = ["category", "provider", "created_at"]
    search_fields = ["lead__name", "lead__email", "summary"]
    readonly_fields = ["created_at"]
