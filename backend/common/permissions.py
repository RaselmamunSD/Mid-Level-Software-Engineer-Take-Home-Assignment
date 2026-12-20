"""Custom DRF permissions."""
from rest_framework.permissions import BasePermission


class IsOwnerOrAdmin(BasePermission):
    """Allow access to staff/superusers or the user who created the object."""

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff or request.user.is_superuser:
            return True
        created_by = getattr(obj, "created_by", None)
        return created_by is None or created_by == request.user
