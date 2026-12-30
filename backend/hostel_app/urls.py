from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    AnnouncementDetailView, AnnouncementListCreateView,
    EarlyReturnView, LeaveApprovalView,
    LeaveDetailView, LeaveListCreateView,
    LoginView, LogoutView,
    MealAttendanceListView, MealMarkView, MealCancelView,
    MealMenuDetailView, MealMenuListCreateView,
    MyProfileView, StudentDashboardView,
    StudentDetailView, StudentListCreateView,
    StudentEarlyReturnRequestView,
    StudentOverstayReportView, OverstayListView,
    TodayMealStatusView, WardenDashboardView,
    WardenListCreateView, WardenDetailView,
    StudentSignupView,
    PendingRegistrationListView,
    RegistrationActionView,
)

urlpatterns = [
    # Auth
    path("auth/login/",         LoginView.as_view(),        name="login"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("auth/logout/",        LogoutView.as_view(),       name="logout"),
    # Profile
    path("me/", MyProfileView.as_view(), name="my-profile"),
    # Students
    path("students/",        StudentListCreateView.as_view(), name="student-list"),
    path("students/<int:pk>/", StudentDetailView.as_view(),  name="student-detail"),
    # Leaves
    path("leaves/",                LeaveListCreateView.as_view(),  name="leave-list"),
    path("leaves/<int:pk>/",       LeaveDetailView.as_view(),      name="leave-detail"),
    path("leaves/<int:pk>/action/",LeaveApprovalView.as_view(),    name="leave-action"),
    path("leaves/<int:pk>/return/",EarlyReturnView.as_view(),      name="leave-return"),
    path("leaves/<int:pk>/request-return/", StudentEarlyReturnRequestView.as_view(), name="leave-request-return"),
    # Meals
    path("meals/",        MealAttendanceListView.as_view(), name="meal-list"),
    path("meals/mark/",   MealMarkView.as_view(),           name="meal-mark"),
    path("meals/today/",  TodayMealStatusView.as_view(),    name="meal-today"),
    path("meals/cancel/", MealCancelView.as_view(),          name="meal-cancel"),
    # Announcements
    path("announcements/",        AnnouncementListCreateView.as_view(), name="ann-list"),
    path("announcements/<int:pk>/",AnnouncementDetailView.as_view(),   name="ann-detail"),
    # Menu
    path("menu/",         MealMenuListCreateView.as_view(), name="menu-list"),
    path("menu/<int:pk>/", MealMenuDetailView.as_view(),   name="menu-detail"),
    # Dashboards
    path("dashboard/warden/",  WardenDashboardView.as_view(), name="warden-dashboard"),
    path("dashboard/student/", StudentDashboardView.as_view(),name="student-dashboard"),

    # Warden management
    path("wardens/",         WardenListCreateView.as_view(), name="warden-list"),
    path("wardens/<int:pk>/", WardenDetailView.as_view(),   name="warden-detail"),

    # Overstay
    path("leaves/<int:pk>/overstay/", StudentOverstayReportView.as_view(), name="leave-overstay"),
    path("leaves/overstays/",         OverstayListView.as_view(),           name="overstay-list"),

    path("auth/signup/",                   StudentSignupView.as_view(),           name="student-signup"),
    path("registrations/",                 PendingRegistrationListView.as_view(), name="registration-list"),
    path("registrations/<int:pk>/action/", RegistrationActionView.as_view(),      name="registration-action"),
]