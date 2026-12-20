from django.urls import path
from .views import AIAnalysisListView

urlpatterns = [
    path("", AIAnalysisListView.as_view(), name="ai-analysis-list"),
]
