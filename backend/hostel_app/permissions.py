from rest_framework.permissions import BasePermission


class IsWarden(BasePermission):
    """Allow access only to authenticated wardens."""

    message = "Only wardens can perform this action."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "warden"
            and not request.user.is_deleted
        )


class IsStudent(BasePermission):
    """Allow access only to authenticated students."""

    message = "Only students can perform this action."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "student"
            and not request.user.is_deleted
        )


class IsWardenOrReadOnly(BasePermission):
    """Wardens get full access; students get read-only."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return request.user.role == "warden"