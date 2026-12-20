"""Shared pagination classes."""
from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    """Configurable page-number pagination for list endpoints."""

    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100
