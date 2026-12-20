"""Centralized DRF exception handling."""
import logging
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """Return consistent JSON error responses without leaking internal details."""
    response = exception_handler(exc, context)

    if response is not None:
        detail = response.data
        message = "Request validation failed."
        if isinstance(detail, dict) and "detail" in detail:
            message = str(detail["detail"])
        elif isinstance(detail, list) and detail:
            message = str(detail[0])

        response.data = {
            "success": False,
            "message": message,
            "errors": detail,
        }
        return response

    if isinstance(exc, DjangoValidationError):
        return Response(
            {
                "success": False,
                "message": "Validation error.",
                "errors": exc.message_dict if hasattr(exc, "message_dict") else exc.messages,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if isinstance(exc, IntegrityError):
        logger.warning("Database integrity error: %s", exc)
        return Response(
            {
                "success": False,
                "message": "A database constraint was violated (possible duplicate record).",
                "errors": {"detail": "Integrity constraint violation."},
            },
            status=status.HTTP_409_CONFLICT,
        )

    logger.exception("Unhandled server exception: %s", exc)
    return Response(
        {
            "success": False,
            "message": "An unexpected internal error occurred.",
            "errors": {"detail": "Internal server error."},
        },
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
