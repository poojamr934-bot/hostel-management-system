from django.utils import timezone
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import (
    Announcement, LeaveRequest, MealAttendance,
    MealMenu, Student, User,
)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Extends JWT payload with role, full name and student id."""

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        if user.is_deleted or not user.is_active:
            raise serializers.ValidationError(
                "This account is inactive or has been exited."
            )

        data["role"]      = user.role
        data["full_name"] = user.get_full_name()
        data["username"]  = user.username
        data["user_id"]   = user.id

        if user.role == "student":
            try:
                data["student_id"] = user.student_profile.id
            except Student.DoesNotExist:
                data["student_id"] = None

        return data


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ["id", "username", "first_name", "last_name",
                  "email", "role", "phone"]
        read_only_fields = ["id", "role"]


class StudentCreateSerializer(serializers.ModelSerializer):
    """Used by warden to create a new student account + profile."""

    username   = serializers.CharField(write_only=True)
    password   = serializers.CharField(write_only=True,
                     style={"input_type": "password"})
    first_name = serializers.CharField()
    last_name  = serializers.CharField()
    email      = serializers.EmailField()
    phone      = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model  = Student
        fields = [
            "username", "password", "first_name", "last_name",
            "email", "phone", "roll_number", "room_number",
            "course", "year_of_study", "parent_phone", "address",
        ]

    def create(self, validated_data):
        user_fields = ["username", "password", "first_name",
                       "last_name", "email", "phone"]
        user_data = {k: validated_data.pop(k)
                     for k in user_fields if k in validated_data}
        password = user_data.pop("password")
        user = User(**user_data, role=User.Role.STUDENT)
        user.set_password(password)
        user.save()
        return Student.objects.create(user=user, **validated_data)


class StudentSerializer(serializers.ModelSerializer):
    user             = UserSerializer(read_only=True)
    full_name        = serializers.SerializerMethodField()
    is_on_active_leave = serializers.SerializerMethodField()

    class Meta:
        model  = Student
        fields = [
            "id", "user", "full_name", "roll_number", "room_number",
            "course", "year_of_study", "parent_phone", "address",
            "status", "is_on_active_leave", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_full_name(self, obj):
        return obj.user.get_full_name()

    def get_is_on_active_leave(self, obj):
        return obj.is_on_active_leave


class StudentUpdateSerializer(serializers.ModelSerializer):
    """Warden can update all hostel-related fields."""

    class Meta:
        model  = Student
        fields = [
            "room_number", "course", "year_of_study",
            "parent_phone", "address", "status",
        ]


class StudentSelfUpdateSerializer(serializers.ModelSerializer):
    """
    Student can update only their own personal contact info.
    Hostel fields like room, course, year are locked.
    """

    first_name = serializers.CharField(source="user.first_name")
    last_name  = serializers.CharField(source="user.last_name")
    email      = serializers.EmailField(source="user.email")
    phone      = serializers.CharField(
        source="user.phone", required=False, allow_blank=True
    )

    class Meta:
        model  = Student
        fields = [
            "first_name", "last_name", "email",
            "phone", "parent_phone", "address",
        ]

    def update(self, instance, validated_data):
        """Update both User and Student models."""
        user_data = validated_data.pop("user", {})
        # Update user fields
        user = instance.user
        for attr, value in user_data.items():
            setattr(user, attr, value)
        user.save(update_fields=list(user_data.keys()) + ["updated_at"])
        # Update student fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class LeaveRequestSerializer(serializers.ModelSerializer):
    student_name  = serializers.SerializerMethodField()
    student_roll  = serializers.SerializerMethodField()
    duration_days = serializers.SerializerMethodField()

    class Meta:
        model  = LeaveRequest
        fields = [
             "id", "student", "student_name", "student_roll",
              "reason", "destination", "start_date", "end_date",
              "status", "warden_remarks", "approved_by",
              "early_return_date", "overstay_notified",
              "early_return_requested", "early_return_requested_at",
              "duration_days", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "status", "warden_remarks", "approved_by",
            "early_return_date", "overstay_notified",
            "created_at", "updated_at",
        ]

    def get_student_name(self, obj):
        return obj.student.user.get_full_name()

    def get_student_roll(self, obj):
        return obj.student.roll_number

    def get_duration_days(self, obj):
        return obj.duration_days


class LeaveRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = LeaveRequest
        fields = ["reason", "destination", "start_date", "end_date"]

    def validate(self, data):
        today = timezone.localdate()
        if data["start_date"] < today:
            raise serializers.ValidationError(
                "Start date cannot be in the past.")
        if data["end_date"] < data["start_date"]:
            raise serializers.ValidationError(
                "End date must be on or after start date.")
        return data

    def create(self, validated_data):
        student = self.context["request"].user.student_profile
        return LeaveRequest.objects.create(
            student=student, **validated_data)


class LeaveApprovalSerializer(serializers.Serializer):
    action  = serializers.ChoiceField(choices=["approve", "reject"])
    remarks = serializers.CharField(required=False, allow_blank=True)


class EarlyReturnSerializer(serializers.Serializer):
    return_date = serializers.DateField()

    def validate_return_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError(
                "Return date cannot be in the future.")
        return value


class MealAttendanceSerializer(serializers.ModelSerializer):
    student_roll = serializers.SerializerMethodField()

    class Meta:
        model  = MealAttendance
        fields = [
            "id", "student", "student_roll", "meal_type",
            "date", "marked_at", "present", "created_at",
        ]
        read_only_fields = ["id", "marked_at", "created_at"]

    def get_student_roll(self, obj):
        return obj.student.roll_number


class MealMarkSerializer(serializers.Serializer):
    meal_type = serializers.ChoiceField(
        choices=MealAttendance.MealType.choices)


class AnnouncementSerializer(serializers.ModelSerializer):
    posted_by_name = serializers.SerializerMethodField()

    class Meta:
        model  = Announcement
        fields = [
            "id", "title", "content", "is_pinned",
            "posted_by", "posted_by_name", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "posted_by", "created_at", "updated_at"]

    def get_posted_by_name(self, obj):
        return obj.posted_by.get_full_name()

    def create(self, validated_data):
        return Announcement.objects.create(
            posted_by=self.context["request"].user,
            **validated_data)


class MealMenuSerializer(serializers.ModelSerializer):
    posted_by_name = serializers.SerializerMethodField()

    class Meta:
        model  = MealMenu
        fields = [
            "id", "date", "meal_type", "description",
            "posted_by", "posted_by_name", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "posted_by", "created_at", "updated_at"]

    def get_posted_by_name(self, obj):
        return obj.posted_by.get_full_name()

    def create(self, validated_data):
        return MealMenu.objects.create(
            posted_by=self.context["request"].user,
            **validated_data)