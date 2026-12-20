"""Root URL configuration for the AI-Powered Lead Management System."""
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@extend_schema(responses={200: dict}, exclude=True)
@api_view(["GET"])
@permission_classes([AllowAny])
def root_index(request):
    return Response(
        {
            "service": "AI-Powered Lead Management System API",
            "status": "running",
            "docs": request.build_absolute_uri("/api/docs/"),
            "swagger": request.build_absolute_uri("/api/swagger/"),
            "redoc": request.build_absolute_uri("/api/redoc/"),
            "admin": request.build_absolute_uri("/admin/"),
            "health": request.build_absolute_uri("/api/health/"),
        }
    )


@extend_schema(responses={200: dict})
@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    return Response({"status": "ok"})


urlpatterns = [
    path("", root_index, name="root-index"),
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    # OpenAPI & Swagger
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/swagger/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui-alias"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    # Application endpoints
    path("api/auth/", include("apps.accounts.urls")),
    path("api/leads/", include("apps.leads.urls")),
    path("api/ai-analyses/", include("apps.ai_analysis.urls")),
    path("api/dashboard/", include("apps.leads.dashboard_urls")),
    path("api/notifications/", include("apps.notifications.urls")),
]
