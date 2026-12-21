"""Custom DRF permissions."""
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsOwnerOrAdmin(BasePermission):
    """Allow read access to authenticated users; restrict writes to owner or staff/admin."""

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return True
        if request.user.is_staff or request.user.is_superuser:
            return True
        created_by = getattr(obj, "created_by", None)
        return created_by is None or created_by == request.user
