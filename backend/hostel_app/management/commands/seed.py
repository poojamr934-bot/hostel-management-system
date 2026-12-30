from datetime import date, timedelta
from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand
from django.utils import timezone
from hostel_app.models import (
    Announcement, LeaveRequest, MealAttendance,
    MealMenu, Student, User,
)


class Command(BaseCommand):
    """Seed the database with sample hostel data."""

    help = "Seed the database with sample data for development"

    def add_arguments(self, parser):
        """Add --reset flag to clear existing seed data."""
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete existing seed data before seeding",
        )

    def handle(self, *args, **options):
        """Execute the seed command."""
        if options["reset"]:
            self.stdout.write("Resetting seed data...")
            MealAttendance.all_objects.all().delete()
            MealMenu.all_objects.all().delete()
            LeaveRequest.all_objects.all().delete()
            Announcement.all_objects.all().delete()
            Student.all_objects.all().delete()
            User.all_objects.filter(is_superuser=False).delete()
            self.stdout.write(self.style.WARNING("Seed data cleared."))

        today = timezone.localdate()

        # ── Warden ─────────────────────────────────────────────────────────
        warden, _ = User.objects.get_or_create(
            username="warden1",
            defaults={
                "first_name": "Priya",
                "last_name": "Sharma",
                "email": "warden@hostel.edu",
                "role": "warden",
                "phone": "9876543210",
                "password": make_password("Warden@123"),
                "is_staff": True,
            },
        )
        self.stdout.write(f"  Warden : warden1 / Warden@123")

        # ── Students ───────────────────────────────────────────────────────
        student_data = [
            ("STU001", "Pooja",    "Reddy",   "A-101", "B.Tech CSE", 1),
            ("STU002", "Priya",    "Patel",   "A-102", "B.Tech ECE", 2),
            ("STU003", "Ananya",   "Singh",   "B-201", "B.Tech ME",  3),
            ("STU004", "Sneha",    "Mehta",   "B-202", "B.Sc Math",  1),
            ("STU005", "Divya",    "Iyer",    "C-301", "B.Tech CSE", 4),
            ("STU006", "Meera",    "Nair",    "C-302", "B.Sc Phys",  2),
            ("STU007", "Kavya",    "Joshi",   "D-401", "B.Tech IT",  3),
            ("STU008", "Lakshmi",  "Verma",   "D-402", "B.Tech ECE", 4),
            ("STU009", "Rashmi",   "Gupta",   "E-501", "M.Tech CSE", 1),
            ("STU010", "Shalini",  "Kumar",   "E-502", "M.Tech ME",  2),
        ]
            

        students = []
        for roll, first, last, room, course, year in student_data:
            user, _ = User.objects.get_or_create(
                username=roll.lower(),
                defaults={
                    "first_name": first,
                    "last_name": last,
                    "email": f"{roll.lower()}@hostel.edu",
                    "role": "student",
                    "phone": f"9800000{year}0{roll[-1]}",
                    "password": make_password("Student@123"),
                },
            )
            student, _ = Student.objects.get_or_create(
                roll_number=roll,
                defaults={
                    "user": user,
                    "room_number": room,
                    "course": course,
                    "year_of_study": year,
                    "parent_phone": f"9700000{year}0{roll[-1]}",
                    "address": f"{first} Home, City, State",
                    "status": Student.Status.ACTIVE,
                },
            )
            students.append(student)

        self.stdout.write(f"  Students : 10 created (password: Student@123)")

        # ── Leave Requests ─────────────────────────────────────────────────
        # Pending
        LeaveRequest.objects.get_or_create(
            student=students[0],
            start_date=today + timedelta(days=2),
            defaults={
                "end_date": today + timedelta(days=5),
                "reason": "Home visit for family function",
                "destination": "Jaipur, Rajasthan",
                "status": LeaveRequest.Status.PENDING,
            },
        )

        # Approved — student is currently away
        LeaveRequest.objects.get_or_create(
            student=students[1],
            start_date=today - timedelta(days=1),
            defaults={
                "end_date": today + timedelta(days=3),
                "reason": "Medical checkup and family visit",
                "destination": "Mumbai, Maharashtra",
                "status": LeaveRequest.Status.APPROVED,
                "approved_by": warden,
                "warden_remarks": "Approved. Please inform on return.",
            },
        )
        students[1].status = Student.Status.ON_LEAVE
        students[1].save()

        # Rejected
        LeaveRequest.objects.get_or_create(
            student=students[2],
            start_date=today - timedelta(days=10),
            defaults={
                "end_date": today - timedelta(days=7),
                "reason": "Attending a friend's wedding",
                "destination": "Delhi",
                "status": LeaveRequest.Status.REJECTED,
                "approved_by": warden,
                "warden_remarks": "Exams approaching. Leave not granted.",
            },
        )

        # Returned early
        LeaveRequest.objects.get_or_create(
            student=students[3],
            start_date=today - timedelta(days=5),
            defaults={
                "end_date": today - timedelta(days=1),
                "reason": "Festival holidays",
                "destination": "Pune",
                "status": LeaveRequest.Status.RETURNED_EARLY,
                "approved_by": warden,
                "early_return_date": today - timedelta(days=2),
                "warden_remarks": "Approved. Returned early.",
            },
        )

        # Overstayed
        LeaveRequest.objects.get_or_create(
            student=students[4],
            start_date=today - timedelta(days=8),
            defaults={
                "end_date": today - timedelta(days=3),
                "reason": "Emergency at home",
                "destination": "Hyderabad",
                "status": LeaveRequest.Status.OVERSTAYED,
                "approved_by": warden,
                "overstay_notified": True,
            },
        )

        self.stdout.write("  Leave requests : 5 created")

        # ── Meal Attendance (last 3 days) ──────────────────────────────────
        active_students = [s for s in students if s.status == Student.Status.ACTIVE]
        for i in range(3):
            day = today - timedelta(days=i)
            for student in active_students[:7]:
                for meal in ["tiffin", "dinner"]:
                    MealAttendance.objects.get_or_create(
                        student=student,
                        meal_type=meal,
                        date=day,
                        defaults={"present": True},
                    )

        self.stdout.write("  Meal attendance : 3 days of records created")

        # ── Announcements ──────────────────────────────────────────────────
        Announcement.objects.get_or_create(
            title="Welcome to New Academic Year 2024-25",
            defaults={
                "content": "Welcome back students! Please ensure your rooms are clean and follow hostel timings.",
                "posted_by": warden,
                "is_pinned": True,
            },
        )
        Announcement.objects.get_or_create(
            title="Water Supply Disruption on Saturday",
            defaults={
                "content": "Water supply will be interrupted between 10 AM and 2 PM on Saturday for maintenance.",
                "posted_by": warden,
                "is_pinned": False,
            },
        )
        Announcement.objects.get_or_create(
            title="Hostel Day Celebration — Save the Date",
            defaults={
                "content": "Hostel Day will be celebrated on 15th March. All students are encouraged to participate.",
                "posted_by": warden,
                "is_pinned": False,
            },
        )

        self.stdout.write("  Announcements : 3 created")

        # ── Meal Menus ─────────────────────────────────────────────────────
        menus = [
            (today,                      "tiffin", "Idli, Sambar, Coconut Chutney, Tea/Coffee"),
            (today,                      "dinner", "Rice, Dal Tadka, Aloo Gobi, Roti, Salad"),
            (today + timedelta(days=1),  "tiffin", "Poha, Jalebi, Tea/Coffee"),
            (today + timedelta(days=1),  "dinner", "Jeera Rice, Rajma, Paneer Butter Masala, Roti"),
            (today + timedelta(days=2),  "tiffin", "Paratha, Curd, Pickle, Tea/Coffee"),
            (today + timedelta(days=2),  "dinner", "Biryani, Raita, Salad, Gulab Jamun"),
        ]
        for d, meal_type, desc in menus:
            MealMenu.objects.get_or_create(
                date=d,
                meal_type=meal_type,
                defaults={"description": desc, "posted_by": warden},
            )

        self.stdout.write("  Meal menus : 6 entries created")

        self.stdout.write(self.style.SUCCESS("\n✅ Seed data created successfully!"))
        self.stdout.write("")
        self.stdout.write("  Warden  → username: warden1   password: Warden@123")
        self.stdout.write("  Student → username: stu001    password: Student@123")