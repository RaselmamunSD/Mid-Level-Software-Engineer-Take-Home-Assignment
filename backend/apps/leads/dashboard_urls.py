from django.urls import path
from .views import DashboardChartsView, DashboardStatsView

urlpatterns = [
    path("stats/", DashboardStatsView.as_view(), name="dashboard-stats"),
    path("charts/", DashboardChartsView.as_view(), name="dashboard-charts"),
]
