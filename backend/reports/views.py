import io
from datetime import date
from django.http import HttpResponse
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from rest_framework.views import APIView
from hostel_app.models import LeaveRequest, MealAttendance
from hostel_app.permissions import IsWarden


def _parse_date(value, fallback):
    """Parse date string or return fallback."""
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        return fallback


def _excel_response(wb, filename):
    """Return workbook as HTTP file download response."""
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    response = HttpResponse(
        buffer.read(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response


def _style_header(ws, columns):
    """Apply blue header styling to first row."""
    for col_num, header in enumerate(columns, 1):
        cell = ws.cell(row=1, column=col_num, value=header)
        cell.font      = Font(bold=True, color="FFFFFF", size=10)
        cell.fill      = PatternFill("solid", fgColor="1E3A5F")
        cell.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 20


class LeaveHistoryReportView(APIView):
    """GET /api/reports/leave-history/ — Excel report of leave requests."""

    permission_classes = [IsWarden]

    def get(self, request):
        today     = date.today()
        from_date = _parse_date(request.query_params.get("from_date"),
                                date(today.year, 1, 1))
        to_date   = _parse_date(request.query_params.get("to_date"), today)

        qs = LeaveRequest.objects.select_related(
            "student__user", "approved_by"
        ).filter(
            is_deleted=False,
            created_at__date__gte=from_date,
            created_at__date__lte=to_date,
        )

        wb = Workbook()
        ws = wb.active
        ws.title = "Leave History"

        columns = [
            "Roll No", "Student Name", "Room", "Destination",
            "Start Date", "End Date", "Days", "Status",
            "Warden Remarks", "Approved By", "Submitted On",
        ]
        _style_header(ws, columns)

        for row_num, leave in enumerate(qs, 2):
            ws.cell(row=row_num, column=1,  value=leave.student.roll_number)
            ws.cell(row=row_num, column=2,  value=leave.student.user.get_full_name())
            ws.cell(row=row_num, column=3,  value=leave.student.room_number)
            ws.cell(row=row_num, column=4,  value=leave.destination)
            ws.cell(row=row_num, column=5,  value=str(leave.start_date))
            ws.cell(row=row_num, column=6,  value=str(leave.end_date))
            ws.cell(row=row_num, column=7,  value=leave.duration_days)
            ws.cell(row=row_num, column=8,  value=leave.get_status_display())
            ws.cell(row=row_num, column=9,  value=leave.warden_remarks)
            ws.cell(row=row_num, column=10, value=(
                leave.approved_by.get_full_name() if leave.approved_by else ""
            ))
            ws.cell(row=row_num, column=11, value=str(leave.created_at.date()))

        # Auto-fit column widths
        for col in ws.columns:
            max_len = max((len(str(c.value or "")) for c in col), default=10)
            ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)

        return _excel_response(wb, f"leave_history_{from_date}_{to_date}.xlsx")


class MealAttendanceReportView(APIView):
    """GET /api/reports/meal-attendance/ — Excel report of meal attendance."""

    permission_classes = [IsWarden]

    def get(self, request):
        today     = date.today()
        from_date = _parse_date(request.query_params.get("from_date"), today)
        to_date   = _parse_date(request.query_params.get("to_date"), today)
        meal_type = request.query_params.get("meal_type", "")

        qs = MealAttendance.objects.select_related("student__user").filter(
            is_deleted=False,
            date__gte=from_date,
            date__lte=to_date,
        )
        if meal_type:
            qs = qs.filter(meal_type=meal_type)

        wb = Workbook()
        ws = wb.active
        ws.title = "Meal Attendance"

        columns = [
            "Date", "Meal Type", "Roll No",
            "Student Name", "Room", "Present", "Marked At",
        ]
        _style_header(ws, columns)

        for row_num, record in enumerate(qs.order_by("date", "meal_type"), 2):
            ws.cell(row=row_num, column=1, value=str(record.date))
            ws.cell(row=row_num, column=2, value=record.get_meal_type_display())
            ws.cell(row=row_num, column=3, value=record.student.roll_number)
            ws.cell(row=row_num, column=4, value=record.student.user.get_full_name())
            ws.cell(row=row_num, column=5, value=record.student.room_number)
            ws.cell(row=row_num, column=6, value="Yes" if record.present else "No")
            ws.cell(row=row_num, column=7,
                    value=record.marked_at.strftime("%H:%M"))

        for col in ws.columns:
            max_len = max((len(str(c.value or "")) for c in col), default=10)
            ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)

        return _excel_response(wb, f"meal_attendance_{from_date}_{to_date}.xlsx")