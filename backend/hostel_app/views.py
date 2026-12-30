from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import (
    Announcement, LeaveRequest, MealAttendance,
    MealMenu, Student,User,
)
from .permissions import IsStudent, IsWarden, IsWardenOrReadOnly
from .serializers import (
    AnnouncementSerializer, CustomTokenObtainPairSerializer,
    EarlyReturnSerializer, LeaveApprovalSerializer,
    LeaveRequestCreateSerializer, LeaveRequestSerializer,
    MealAttendanceSerializer, MealMarkSerializer,
    MealMenuSerializer, OverstayReportSerializer,
    StudentCreateSerializer, StudentSerializer,
    StudentUpdateSerializer, WardenCreateSerializer,
    WardenSerializer,StudentSignupSerializer,
)

TIFFIN_DEADLINE = (7, 30)
DINNER_DEADLINE = (19, 0)


def _within_meal_window(meal_type):
    """Return True if current time is within the meal marking window."""
    now = timezone.localtime()
    h, m = now.hour, now.minute
    deadline = TIFFIN_DEADLINE if meal_type == "tiffin" else DINNER_DEADLINE
    return (h, m) < deadline


# ── Auth ───────────────────────────────────────────────────────────────────────

class LoginView(TokenObtainPairView):
    """POST /api/auth/login/ — returns JWT tokens with role info."""
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]


class LogoutView(APIView):
    """POST /api/auth/logout/ — blacklists the refresh token."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            token = RefreshToken(request.data.get("refresh"))
            token.blacklist()
            return Response({"detail": "Logged out successfully."})
        except Exception:
            return Response({"detail": "Invalid token."},
                            status=status.HTTP_400_BAD_REQUEST)


# ── Student CRUD ───────────────────────────────────────────────────────────────

class StudentListCreateView(generics.ListCreateAPIView):
    """GET /api/students/ and POST /api/students/"""
    filter_backends = [DjangoFilterBackend,
                       filters.SearchFilter, filters.OrderingFilter]
    filterset_fields  = ["status", "year_of_study", "course"]
    search_fields     = ["roll_number", "user__first_name",
                         "user__last_name", "room_number"]
    ordering_fields   = ["roll_number", "created_at"]

    def get_queryset(self):
        return Student.objects.select_related("user").filter(is_deleted=False)

    def get_serializer_class(self):
        return (StudentCreateSerializer if self.request.method == "POST"
                else StudentSerializer)

    def get_permissions(self):
        return [IsWarden()] if self.request.method == "POST" else [IsAuthenticated()]


class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PATCH / DELETE /api/students/<id>/"""
    queryset = Student.objects.select_related("user").filter(is_deleted=False)

    def get_serializer_class(self):
        return (StudentUpdateSerializer
                if self.request.method in ("PATCH", "PUT")
                else StudentSerializer)

    def get_permissions(self):
        return ([IsWarden()]
                if self.request.method in ("PATCH", "PUT", "DELETE")
                else [IsAuthenticated()])

    def destroy(self, request, *args, **kwargs):
       student = self.get_object()
    # Mark as exited but do NOT soft delete
    # so they still appear in the student list
       student.status = Student.Status.EXITED
       student.save(update_fields=["status", "updated_at"])
       student.user.is_active = False
       student.user.save(update_fields=["is_active"])
       return Response({"detail": "Student exited successfully."})

class MyProfileView(generics.RetrieveUpdateAPIView):
    """
    GET   /api/me/   — student views own profile.
    PATCH /api/me/   — student updates own contact info only.
    """
    permission_classes = [IsStudent]

    def get_serializer_class(self):
        """Use self-update serializer for PATCH, read serializer for GET."""
        if self.request.method in ("PATCH", "PUT"):
            from .serializers import StudentSelfUpdateSerializer
            return StudentSelfUpdateSerializer
        return StudentSerializer

    def get_object(self):
        """Return the student profile for the current user."""
        return self.request.user.student_profile


# ── Leave Lifecycle ────────────────────────────────────────────────────────────

class LeaveListCreateView(generics.ListCreateAPIView):
    """GET /api/leaves/ and POST /api/leaves/"""
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["status"]
    ordering_fields  = ["created_at", "start_date"]

    def get_queryset(self):
        user = self.request.user
        if user.role == "warden":
            return LeaveRequest.objects.select_related(
                "student__user", "approved_by").filter(is_deleted=False)
        return LeaveRequest.objects.select_related(
            "student__user", "approved_by"
        ).filter(student=user.student_profile, is_deleted=False)

    def get_serializer_class(self):
        return (LeaveRequestCreateSerializer
                if self.request.method == "POST"
                else LeaveRequestSerializer)

    def get_permissions(self):
        return [IsStudent()] if self.request.method == "POST" else [IsAuthenticated()]


class LeaveDetailView(generics.RetrieveDestroyAPIView):
    """
    GET    /api/leaves/<id>/  — Retrieve a single leave request.
    DELETE /api/leaves/<id>/  — Student deletes their own PENDING leave.
    """
    serializer_class   = LeaveRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Scope access by role."""
        user = self.request.user
        if user.role == "warden":
            return LeaveRequest.objects.filter(is_deleted=False)
        return LeaveRequest.objects.filter(
            student=user.student_profile, is_deleted=False
        )

    def destroy(self, request, *args, **kwargs):
        """
        Student can only delete their OWN leave
        if status is still PENDING and warden has not seen it yet.
        """
        leave = self.get_object()

        # Only students can delete
        if request.user.role != "student":
            return Response(
                {"detail": "Only students can delete leave requests."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Only pending leaves can be deleted
        if leave.status != LeaveRequest.Status.PENDING:
            return Response(
                {"detail": f"Cannot delete a leave that is already {leave.status}. Only pending leaves can be deleted."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Must be their own leave
        if leave.student != request.user.student_profile:
            return Response(
                {"detail": "You can only delete your own leave requests."},
                status=status.HTTP_403_FORBIDDEN
            )

        leave.soft_delete()
        return Response(
            {"detail": "Leave request deleted successfully."},
            status=status.HTTP_200_OK
        )


class LeaveApprovalView(APIView):
    """POST /api/leaves/<id>/action/ — warden approves or rejects."""
    permission_classes = [IsWarden]

    def post(self, request, pk):
        try:
            leave = LeaveRequest.objects.get(pk=pk, is_deleted=False)
        except LeaveRequest.DoesNotExist:
            return Response({"detail": "Leave not found."},
                            status=status.HTTP_404_NOT_FOUND)

        if leave.status != LeaveRequest.Status.PENDING:
            return Response(
                {"detail": "Only pending leaves can be acted upon."},
                status=status.HTTP_400_BAD_REQUEST)

        s = LeaveApprovalSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        action  = s.validated_data["action"]
        remarks = s.validated_data.get("remarks", "")

        if action == "approve":
            leave.status = LeaveRequest.Status.APPROVED
            leave.student.status = Student.Status.ON_LEAVE
            leave.student.save(update_fields=["status", "updated_at"])
        else:
            leave.status = LeaveRequest.Status.REJECTED

        leave.warden_remarks = remarks
        leave.approved_by    = request.user
        leave.save(update_fields=[
            "status", "warden_remarks", "approved_by", "updated_at"])

        return Response(LeaveRequestSerializer(leave).data)


class EarlyReturnView(APIView):
    """POST /api/leaves/<id>/return/ — warden marks early return."""
    permission_classes = [IsWarden]

    def post(self, request, pk):
        try:
            leave = LeaveRequest.objects.get(pk=pk, is_deleted=False)
        except LeaveRequest.DoesNotExist:
            return Response({"detail": "Leave not found."},
                            status=status.HTTP_404_NOT_FOUND)

        if leave.status != LeaveRequest.Status.APPROVED:
            return Response(
                {"detail": "Only approved leaves can be marked as early return."},
                status=status.HTTP_400_BAD_REQUEST)

        s = EarlyReturnSerializer(data=request.data)
        s.is_valid(raise_exception=True)

        leave.status            = LeaveRequest.Status.RETURNED_EARLY
        leave.early_return_date = s.validated_data["return_date"]
        leave.save(update_fields=["status", "early_return_date", "updated_at"])

        leave.student.status = Student.Status.ACTIVE
        leave.student.save(update_fields=["status", "updated_at"])

        return Response(LeaveRequestSerializer(leave).data)


# ── Meal Attendance ────────────────────────────────────────────────────────────

class MealMarkView(APIView):
    """POST /api/meals/mark/ — student marks meal attendance."""
    permission_classes = [IsStudent]

    def post(self, request):
        s = MealMarkSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        meal_type = s.validated_data["meal_type"]
        student   = request.user.student_profile

        if student.is_on_active_leave:
            return Response(
                {"detail": "You are on approved leave."},
                status=status.HTTP_403_FORBIDDEN)

        if not _within_meal_window(meal_type):
            return Response(
                {"detail": f"The {meal_type} window has closed for today."},
                status=status.HTTP_400_BAD_REQUEST)

        today = timezone.localdate()
        attendance, created = MealAttendance.objects.get_or_create(
            student=student, meal_type=meal_type, date=today,
            defaults={"present": True},
        )

        if not created:
            return Response(
                {"detail": f"Already marked {meal_type} for today."},
                status=status.HTTP_400_BAD_REQUEST)

        return Response(MealAttendanceSerializer(attendance).data,
                        status=status.HTTP_201_CREATED)


class MealAttendanceListView(generics.ListAPIView):
    """GET /api/meals/ — list attendance records."""
    serializer_class = MealAttendanceSerializer
    filter_backends  = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["date", "meal_type", "present"]
    ordering_fields  = ["date", "meal_type"]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "warden":
            return MealAttendance.objects.select_related(
                "student__user").filter(is_deleted=False)
        return MealAttendance.objects.filter(
            student=user.student_profile, is_deleted=False)


class TodayMealStatusView(APIView):
    """GET /api/meals/today/ — student's meal status for today."""
    permission_classes = [IsStudent]

    def get(self, request):
        student = request.user.student_profile
        today   = timezone.localdate()
        return Response({
            "date":               today,
            "tiffin_marked":      MealAttendance.objects.filter(
                student=student, meal_type="tiffin", date=today).exists(),
            "dinner_marked":      MealAttendance.objects.filter(
                student=student, meal_type="dinner", date=today).exists(),
            "tiffin_window_open": _within_meal_window("tiffin"),
            "dinner_window_open": _within_meal_window("dinner"),
            "on_leave":           student.is_on_active_leave,
        })


# ── Announcements ──────────────────────────────────────────────────────────────

class AnnouncementListCreateView(generics.ListCreateAPIView):
    """GET /api/announcements/ and POST /api/announcements/"""
    serializer_class = AnnouncementSerializer
    queryset         = Announcement.objects.filter(is_deleted=False)
    filter_backends  = [filters.SearchFilter]
    search_fields    = ["title", "content"]

    def get_permissions(self):
        return [IsWarden()] if self.request.method == "POST" else [IsAuthenticated()]


class AnnouncementDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PATCH / DELETE /api/announcements/<id>/"""
    serializer_class = AnnouncementSerializer
    queryset         = Announcement.objects.filter(is_deleted=False)

    def get_permissions(self):
        return ([IsWarden()]
                if self.request.method in ("PATCH", "PUT", "DELETE")
                else [IsAuthenticated()])

    def destroy(self, request, *args, **kwargs):
        self.get_object().soft_delete()
        return Response({"detail": "Announcement deleted."})


# ── Meal Menu ──────────────────────────────────────────────────────────────────

class MealMenuListCreateView(generics.ListCreateAPIView):
    """GET /api/menu/ and POST /api/menu/"""
    serializer_class   = MealMenuSerializer
    queryset           = MealMenu.objects.filter(is_deleted=False)
    filter_backends    = [DjangoFilterBackend]
    filterset_fields   = ["date", "meal_type"]
    permission_classes = [IsWardenOrReadOnly]


class MealMenuDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PATCH / DELETE /api/menu/<id>/"""
    serializer_class = MealMenuSerializer
    queryset         = MealMenu.objects.filter(is_deleted=False)

    def get_permissions(self):
        return ([IsWarden()]
                if self.request.method in ("PATCH", "PUT", "DELETE")
                else [IsAuthenticated()])

    def destroy(self, request, *args, **kwargs):
        self.get_object().soft_delete()
        return Response({"detail": "Menu entry deleted."})


# ── Dashboards ─────────────────────────────────────────────────────────────────

class WardenDashboardView(APIView):
    """GET /api/dashboard/warden/ — aggregated stats."""
    permission_classes = [IsWarden]

    def get(self, request):
        today = timezone.localdate()
        return Response({
            "students": {
                "total":    Student.objects.filter(is_deleted=False).exclude(status="pending").count(),
                "active":   Student.objects.filter(status="active",   is_deleted=False).count(),
                "on_leave": Student.objects.filter(status="on_leave", is_deleted=False).count(),
                "exited":   Student.objects.filter(status="exited",   is_deleted=False).count(),
            },
            "meal_counts_today": {
                "tiffin": MealAttendance.objects.filter(
                    date=today, meal_type="tiffin",
                    present=True, is_deleted=False).count(),
                "dinner": MealAttendance.objects.filter(
                    date=today, meal_type="dinner",
                    present=True, is_deleted=False).count(),
            },
            "leave_requests": {
                "pending":   LeaveRequest.objects.filter(
                    status="pending",   is_deleted=False).count(),
                "overstayed": LeaveRequest.objects.filter(
                    status="overstayed", is_deleted=False).count(),
            },
            "date": today,
            "pending_registrations": Student.objects.filter(
                 status="pending", is_deleted=False
             ).count(),
        })


class StudentDashboardView(APIView):
    """GET /api/dashboard/student/ — personalised student summary."""
    permission_classes = [IsStudent]

    def get(self, request):
        student = request.user.student_profile
        today   = timezone.localdate()

        active_leave = LeaveRequest.objects.filter(
            student=student,
            status=LeaveRequest.Status.APPROVED,
            start_date__lte=today,
            end_date__gte=today,
            is_deleted=False,
        ).first()

        announcements = Announcement.objects.filter(
            is_deleted=False
        ).order_by("-is_pinned", "-created_at")[:5]

        menu_today = MealMenu.objects.filter(date=today, is_deleted=False)

        return Response({
            "student": StudentSerializer(student).data,
            "meal_today": {
                "tiffin_marked":      MealAttendance.objects.filter(
                    student=student, meal_type="tiffin", date=today).exists(),
                "dinner_marked":      MealAttendance.objects.filter(
                    student=student, meal_type="dinner", date=today).exists(),
                "tiffin_window_open": _within_meal_window("tiffin"),
                "dinner_window_open": _within_meal_window("dinner"),
                "on_leave":           student.is_on_active_leave,
            },
            "active_leave":   LeaveRequestSerializer(active_leave).data if active_leave else None,
            "announcements":  AnnouncementSerializer(announcements, many=True).data,
            "menu_today":     MealMenuSerializer(menu_today, many=True).data,
        })

class StudentEarlyReturnRequestView(APIView):
    """
    POST /api/leaves/<id>/request-return/

    Student indicates they are returning early.
    Warden is then notified to confirm with actual date.
    """
    permission_classes = [IsStudent]

    def post(self, request, pk):
        """Mark the leave as having an early return request from student."""
        from django.utils import timezone as tz
        try:
            leave = LeaveRequest.objects.get(
                pk=pk,
                student=request.user.student_profile,
                is_deleted=False,
            )
        except LeaveRequest.DoesNotExist:
            return Response(
                {"detail": "Leave not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if leave.status != LeaveRequest.Status.APPROVED:
            return Response(
                {"detail": "Only approved leaves can request early return."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if leave.early_return_requested:
            return Response(
                {"detail": "Early return already requested."},
                status=status.HTTP_400_BAD_REQUEST
            )

        leave.early_return_requested = True
        leave.early_return_requested_at = tz.now()
        leave.save(update_fields=[
            "early_return_requested",
            "early_return_requested_at",
            "updated_at"
        ])

        return Response(
            {"detail": "Early return request submitted. Warden will confirm your return."},
            status=status.HTTP_200_OK
        )
    

class MealCancelView(APIView):
    """
    DELETE /api/meals/cancel/

    Student cancels their meal attendance before the deadline.
    Tiffin can be cancelled before 07:30, Dinner before 19:00.
    """
    permission_classes = [IsStudent]

    def delete(self, request):
        """Cancel today's meal attendance if still within window."""
        meal_type = request.data.get("meal_type")
        if meal_type not in ["tiffin", "dinner"]:
            return Response(
                {"detail": "Invalid meal type."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not _within_meal_window(meal_type):
            return Response(
                {"detail": f"Cannot cancel {meal_type} after the deadline."},
                status=status.HTTP_400_BAD_REQUEST
            )

        student = request.user.student_profile
        today   = timezone.localdate()

        try:
            attendance = MealAttendance.objects.get(
                student=student,
                meal_type=meal_type,
                date=today,
                is_deleted=False,
            )
            attendance.soft_delete()
            return Response(
                {"detail": f"{meal_type.capitalize()} attendance cancelled successfully."},
                status=status.HTTP_200_OK
            )
        except MealAttendance.DoesNotExist:
            return Response(
                {"detail": f"No {meal_type} attendance found for today."},
                status=status.HTTP_404_NOT_FOUND
            )


class WardenListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/wardens/  — List all wardens.
    POST /api/wardens/  — Create a new warden account.
    Only accessible by existing wardens.
    """
    permission_classes = [IsWarden]

    def get_queryset(self):
        """Return all non-deleted warden users."""
        return User.objects.filter(
            role="warden",
            is_deleted=False
        )

    def get_serializer_class(self):
        """Use create serializer for POST."""
        if self.request.method == "POST":
            return WardenCreateSerializer
        return WardenSerializer

    def create(self, request, *args, **kwargs):
        """Create new warden account."""
        serializer = WardenCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        warden = serializer.save()
        return Response(
            WardenSerializer(warden).data,
            status=status.HTTP_201_CREATED
        )


class WardenDetailView(generics.RetrieveDestroyAPIView):
    """
    GET    /api/wardens/<id>/  — View warden details.
    DELETE /api/wardens/<id>/  — Soft delete a warden account.
    A warden cannot delete their own account.
    """
    permission_classes = [IsWarden]
    serializer_class   = WardenSerializer

    def get_queryset(self):
        """Return all non-deleted wardens."""
        return User.objects.filter(role="warden", is_deleted=False)

    def destroy(self, request, *args, **kwargs):
        """Soft delete the warden — cannot delete yourself."""
        warden = self.get_object()
        if warden.id == request.user.id:
            return Response(
                {"detail": "You cannot delete your own account."},
                status=status.HTTP_400_BAD_REQUEST
            )
        warden.is_active = False
        warden.soft_delete()
        return Response(
            {"detail": f"Warden {warden.get_full_name()} removed successfully."},
            status=status.HTTP_200_OK
        )
    
class StudentOverstayReportView(APIView):
    """
    POST /api/leaves/<id>/overstay/

    Student reports they are overstaying their approved leave.
    They provide the number of extra days needed and a reason.
    Warden sees this in the dashboard overstay list.
    """
    permission_classes = [IsStudent]

    def post(self, request, pk):
        """Record student overstay report."""
        try:
            leave = LeaveRequest.objects.get(
                pk=pk,
                student=request.user.student_profile,
                is_deleted=False,
            )
        except LeaveRequest.DoesNotExist:
            return Response(
                {"detail": "Leave not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        # Only approved leaves can have overstay reported
        if leave.status != LeaveRequest.Status.APPROVED:
            return Response(
                {"detail": "You can only report overstay for an approved leave."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Cannot report overstay twice
        if leave.overstay_reported:
            return Response(
                {"detail": "You have already reported an overstay for this leave."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = OverstayReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        extra_days = serializer.validated_data["extra_days"]
        reason     = serializer.validated_data["reason"]

        # Calculate new expected return date
        from datetime import timedelta
        new_return_date = leave.end_date + timedelta(days=extra_days)

        # Update leave record
        leave.overstay_reported      = True
        leave.overstay_extra_days    = extra_days
        leave.overstay_reason        = reason
        leave.overstay_reported_at   = timezone.now()
        leave.overstay_new_return_date = new_return_date
        leave.status                 = LeaveRequest.Status.OVERSTAYED
        leave.save(update_fields=[
            "overstay_reported",
            "overstay_extra_days",
            "overstay_reason",
            "overstay_reported_at",
            "overstay_new_return_date",
            "status",
            "updated_at",
        ])

        return Response({
            "detail": (
                f"Overstay reported successfully. "
                f"Your new expected return date is {new_return_date}. "
                f"The warden has been notified."
            ),
            "new_return_date": str(new_return_date),
            "extra_days": extra_days,
        }, status=status.HTTP_200_OK)


class OverstayListView(APIView):
    """
    GET /api/leaves/overstays/

    Warden sees list of all students who have reported overstay
    with their names, original end date, extra days and reason.
    """
    permission_classes = [IsWarden]

    def get(self, request):
        """Return all reported overstays."""
        overstays = LeaveRequest.objects.select_related(
            "student__user"
        ).filter(
            overstay_reported=True,
            is_deleted=False,
        ).order_by("-overstay_reported_at")

        data = []
        for leave in overstays:
            data.append({
                "leave_id":            leave.id,
                "student_name":        leave.student.user.get_full_name(),
                "student_roll":        leave.student.roll_number,
                "room_number":         leave.student.room_number,
                "original_end_date":   str(leave.end_date),
                "extra_days":          leave.overstay_extra_days,
                "overstay_reason":     leave.overstay_reason,
                "new_return_date":     str(leave.overstay_new_return_date),
                "reported_at":         leave.overstay_reported_at.strftime(
                                          "%d %b %Y at %I:%M %p"
                                       ),
                "destination":         leave.destination,
            })

        return Response(data, status=status.HTTP_200_OK)

class StudentSignupView(APIView):
    """POST /api/auth/signup/ - public student registration (needs warden approval)."""
    permission_classes = [AllowAny]

    def post(self, request):
        if not User.objects.filter(role="warden", is_deleted=False).exists():
            return Response({"detail": "The hostel is not set up yet."},
                            status=status.HTTP_403_FORBIDDEN)
        serializer = StudentSignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Registration submitted. You can log in once the warden approves it."},
            status=status.HTTP_201_CREATED,
        )


class PendingRegistrationListView(APIView):
    """GET /api/registrations/ - warden sees students awaiting approval."""
    permission_classes = [IsWarden]

    def get(self, request):
        pending = Student.objects.select_related("user").filter(
            status=Student.Status.PENDING, is_deleted=False
        ).order_by("created_at")
        return Response(StudentSerializer(pending, many=True).data)


class RegistrationActionView(APIView):
    """POST /api/registrations/<id>/action/ - body: {"action": "approve" | "reject"}."""
    permission_classes = [IsWarden]

    def post(self, request, pk):
        try:
            student = Student.objects.select_related("user").get(
                pk=pk, status=Student.Status.PENDING, is_deleted=False
            )
        except Student.DoesNotExist:
            return Response({"detail": "Registration not found."},
                            status=status.HTTP_404_NOT_FOUND)

        user   = student.user
        action = request.data.get("action")

        if action == "approve":
            student.status = Student.Status.ACTIVE
            student.save(update_fields=["status", "updated_at"])
            user.is_active = True
            user.save(update_fields=["is_active", "updated_at"])
            return Response({"detail": f"{user.get_full_name()} approved."})

        if action == "reject":
            suffix = f"~rej{student.pk}"
            student.roll_number = f"{student.roll_number[:18]}{suffix}"
            student.is_deleted  = True
            student.save(update_fields=["roll_number", "is_deleted", "updated_at"])
            user.username   = f"{user.username[:100]}{suffix}"
            user.is_deleted = True
            user.save(update_fields=["username", "is_deleted", "updated_at"])
            return Response({"detail": "Registration rejected."})

        return Response({"detail": "Action must be 'approve' or 'reject'."},
                        status=status.HTTP_400_BAD_REQUEST)