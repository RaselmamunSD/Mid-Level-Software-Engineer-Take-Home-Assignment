from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.ai_analysis.views import LeadAnalysisHistoryView, LeadAnalyzeView
from .views import LeadViewSet

router = DefaultRouter()
router.register("", LeadViewSet, basename="lead")

urlpatterns = [
    path("<int:pk>/analyze/", LeadAnalyzeView.as_view(), name="lead-analyze"),
    path("<int:pk>/analysis/", LeadAnalysisHistoryView.as_view(), name="lead-analysis-history"),
    path("", include(router.urls)),
]
