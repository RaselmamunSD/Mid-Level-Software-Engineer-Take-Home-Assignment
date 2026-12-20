from django.contrib import admin
from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["id", "lead", "notification_type", "recipient", "status", "created_at"]
    list_filter = ["status", "notification_type", "created_at"]
    search_fields = ["lead__name", "lead__email", "recipient", "provider_message_id"]
    readonly_fields = ["created_at"]
