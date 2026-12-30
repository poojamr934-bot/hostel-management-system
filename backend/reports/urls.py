from django.urls import path
from .views import LeaveHistoryReportView, MealAttendanceReportView

urlpatterns = [
    path("leave-history/",   LeaveHistoryReportView.as_view(),   name="report-leave"),
    path("meal-attendance/", MealAttendanceReportView.as_view(), name="report-meal"),
]