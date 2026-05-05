from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import Announcement, LeaveRequest, MealAttendance, MealMenu, Student, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin config for the custom User model."""
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Hostel Info", {"fields": ("role", "phone", "is_deleted")}),
    )
    list_display = ["username", "email", "first_name", "last_name", "role", "is_active", "is_deleted"]
    list_filter = ["role", "is_active", "is_deleted"]
    search_fields = ["username", "email", "first_name", "last_name"]


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    """Admin config for Student profiles."""
    list_display = ["roll_number", "get_full_name", "room_number", "course", "year_of_study", "status"]
    list_filter = ["status", "year_of_study"]
    search_fields = ["roll_number", "user__first_name", "user__last_name", "room_number"]

    def get_full_name(self, obj):
        """Return student full name."""
        return obj.user.get_full_name()
    get_full_name.short_description = "Name"


@admin.register(LeaveRequest)
class LeaveRequestAdmin(admin.ModelAdmin):
    """Admin config for Leave Requests."""
    list_display = ["student", "start_date", "end_date", "status", "approved_by", "created_at"]
    list_filter = ["status"]
    search_fields = ["student__roll_number", "destination"]
    date_hierarchy = "start_date"


@admin.register(MealAttendance)
class MealAttendanceAdmin(admin.ModelAdmin):
    """Admin config for Meal Attendance."""
    list_display = ["student", "meal_type", "date", "present", "marked_at"]
    list_filter = ["meal_type", "present", "date"]
    search_fields = ["student__roll_number"]
    date_hierarchy = "date"


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    """Admin config for Announcements."""
    list_display = ["title", "posted_by", "is_pinned", "created_at"]
    list_filter = ["is_pinned"]
    search_fields = ["title", "content"]


@admin.register(MealMenu)
class MealMenuAdmin(admin.ModelAdmin):
    """Admin config for Meal Menu."""
    list_display = ["date", "meal_type", "posted_by", "created_at"]
    list_filter = ["meal_type"]
    date_hierarchy = "date"