from django.contrib import admin
from apps.ai_analysis.models import LeadAnalysis
from apps.notifications.models import Notification
from .models import Lead


class LeadAnalysisInline(admin.TabularInline):
    model = LeadAnalysis
    extra = 0
    readonly_fields = ["category", "score", "summary", "recommended_action", "provider", "created_at"]
    can_delete = False


class NotificationInline(admin.TabularInline):
    model = Notification
    extra = 0
    readonly_fields = ["notification_type", "recipient", "status", "provider_message_id", "error_message", "created_at"]
    can_delete = False


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ["id", "name", "email", "company", "status", "created_by", "created_at"]
    list_filter = ["status", "created_at"]
    search_fields = ["name", "email", "company", "message"]
    readonly_fields = ["created_at", "updated_at"]
    inlines = [LeadAnalysisInline, NotificationInline]
