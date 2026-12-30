from django.contrib.auth.models import AbstractUser , UserManager
from django.db import models
from django.utils import timezone


# ── Mixins ─────────────────────────────────────────────────────────────────────

class AuditMixin(models.Model):
    """Adds created_at / updated_at timestamps and soft-delete to any model."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_deleted = models.BooleanField(default=False, db_index=True)

    class Meta:
        abstract = True

    def soft_delete(self):
        """Mark the record as deleted without removing it from the database."""
        self.is_deleted = True
        self.save(update_fields=["is_deleted", "updated_at"])

    def restore(self):
        """Restore a soft-deleted record."""
        self.is_deleted = False
        self.save(update_fields=["is_deleted", "updated_at"])


class ActiveManager(models.Manager):
    """Default manager that excludes soft-deleted records."""

    def get_queryset(self):
        """Return only non-deleted records."""
        return super().get_queryset().filter(is_deleted=False)

class ActiveUserManager(UserManager):
    """Same as ActiveManager but extends UserManager so Django auth works."""

    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False)

# ── User ───────────────────────────────────────────────────────────────────────

class User(AbstractUser, AuditMixin):
    """
    Custom user model with a role field distinguishing students from wardens.
    """

    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        WARDEN = "warden", "Warden"

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.STUDENT,
    )
    phone = models.CharField(max_length=15, blank=True)

    objects = ActiveUserManager()
    all_objects = UserManager()

    class Meta:
        verbose_name = "User"
        verbose_name_plural = "Users"

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"

    @property
    def is_warden(self):
        """Return True if this user is a warden."""
        return self.role == self.Role.WARDEN

    @property
    def is_student_role(self):
        """Return True if this user is a student."""
        return self.role == self.Role.STUDENT


# ── Student ────────────────────────────────────────────────────────────────────

class Student(AuditMixin):
    """Extended profile for student users."""

    class Status(models.TextChoices):
         PENDING = "pending", "Pending Approval"
         ACTIVE = "active", "Active (In Hostel)"
         ON_LEAVE = "on_leave", "On Approved Leave"
         EXITED = "exited", "Exited / Graduated"

    user = models.OneToOneField(
        User,
        on_delete=models.PROTECT,
        related_name="student_profile",
    )
    roll_number = models.CharField(max_length=30, unique=True)
    room_number = models.CharField(max_length=10)
    course = models.CharField(max_length=100)
    year_of_study = models.PositiveSmallIntegerField()
    parent_phone = models.CharField(max_length=15, blank=True)
    address = models.TextField(blank=True)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.ACTIVE,
    )

    objects = ActiveManager()
    all_objects = models.Manager()

    class Meta:
        verbose_name = "Student"
        verbose_name_plural = "Students"
        ordering = ["roll_number"]

    def __str__(self):
        return f"{self.roll_number} — {self.user.get_full_name()}"

    @property
    def is_on_active_leave(self):
        """Return True if the student has an approved leave that is currently active."""
        today = timezone.localdate()
        return self.leave_requests.filter(
            status=LeaveRequest.Status.APPROVED,
            start_date__lte=today,
            end_date__gte=today,
            is_deleted=False,
        ).exists()


# ── Leave Request ──────────────────────────────────────────────────────────────

class LeaveRequest(AuditMixin):
    """
    Represents a student's request to leave the hostel.

    Lifecycle: pending → approved / rejected
               approved → returned_early / overstayed
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        RETURNED_EARLY = "returned_early", "Returned Early"
        OVERSTAYED = "overstayed", "Overstayed"

    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        related_name="leave_requests",
    )
    reason = models.TextField()
    destination = models.CharField(max_length=200)
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PENDING,
    )
    warden_remarks = models.TextField(blank=True)
    approved_by = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="approved_leaves",
    )
    early_return_date = models.DateField(null=True, blank=True)
    early_return_requested = models.BooleanField(default=False)
    early_return_requested_at = models.DateTimeField(null=True, blank=True)

    # New overstay fields — student reports this manually
    overstay_reported = models.BooleanField(default=False)
    overstay_extra_days = models.PositiveIntegerField(null=True, blank=True)
    overstay_reason = models.TextField(blank=True)
    overstay_reported_at = models.DateTimeField(null=True, blank=True)
    overstay_new_return_date = models.DateField(null=True, blank=True)

    objects = ActiveManager()
    all_objects = models.Manager()

    class Meta:
        verbose_name = "Leave Request"
        verbose_name_plural = "Leave Requests"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.student.roll_number} | {self.start_date} to {self.end_date} [{self.status}]"

    @property
    def duration_days(self):
        """Return the total number of days requested."""
        return (self.end_date - self.start_date).days + 1


# ── Meal Attendance ────────────────────────────────────────────────────────────

class MealAttendance(AuditMixin):
    """Records whether a student attended a particular meal on a given date."""

    class MealType(models.TextChoices):
        TIFFIN = "tiffin", "Tiffin (Breakfast)"
        DINNER = "dinner", "Dinner"

    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        related_name="meal_attendances",
    )
    meal_type = models.CharField(max_length=10, choices=MealType.choices)
    date = models.DateField(default=timezone.localdate)
    marked_at = models.DateTimeField(auto_now_add=True)
    present = models.BooleanField(default=True)

    objects = ActiveManager()
    all_objects = models.Manager()

    class Meta:
        verbose_name = "Meal Attendance"
        verbose_name_plural = "Meal Attendances"
        unique_together = [("student", "meal_type", "date")]
        ordering = ["-date", "meal_type"]

    def __str__(self):
        status = "Present" if self.present else "Absent"
        return f"{self.student.roll_number} | {self.date} {self.meal_type} — {status}"


# ── Announcement ──────────────────────────────────────────────────────────────

class Announcement(AuditMixin):
    """Hostel-wide announcements posted by wardens."""

    title = models.CharField(max_length=200)
    content = models.TextField()
    posted_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="announcements",
    )
    is_pinned = models.BooleanField(default=False)

    objects = ActiveManager()
    all_objects = models.Manager()

    class Meta:
        verbose_name = "Announcement"
        verbose_name_plural = "Announcements"
        ordering = ["-is_pinned", "-created_at"]

    def __str__(self):
        return self.title


# ── Meal Menu ──────────────────────────────────────────────────────────────────

class MealMenu(AuditMixin):
    """Daily meal menu posted by the warden."""

    class MealType(models.TextChoices):
        TIFFIN = "tiffin", "Tiffin (Breakfast)"
        DINNER = "dinner", "Dinner"

    date = models.DateField()
    meal_type = models.CharField(max_length=10, choices=MealType.choices)
    description = models.TextField()
    posted_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="meal_menus",
    )

    objects = ActiveManager()
    all_objects = models.Manager()

    class Meta:
        verbose_name = "Meal Menu"
        verbose_name_plural = "Meal Menus"
        unique_together = [("date", "meal_type")]
        ordering = ["-date", "meal_type"]

    def __str__(self):
        return f"{self.date} | {self.meal_type}"