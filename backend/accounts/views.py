import json
import re
from functools import wraps
from uuid import uuid4

from django.contrib import auth
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import HttpResponse, JsonResponse
from django.middleware.csrf import get_token
from django.utils.translation import override
from django.views.csrf import csrf_failure as html_failure
from django.views.decorators.cache import never_cache
from django.views.decorators.debug import sensitive_variables
from .models import User, CustomerProfile, USERNAME


def error(status, code, message, fields=None):
    return JsonResponse({"error": {"code": code, "message": message,
                                   "fields": fields or {}, "request_id": str(uuid4())}}, status=status)


def csrf_failure(request, reason=""):
    if not request.path.startswith("/api/"):
        return html_failure(request, reason)
    return error(403, "CSRF_FAILED", "Phiên xác thực đã thay đổi. Vui lòng thử lại.")


def endpoint(method, *fields):
    def wrap(view):
        @never_cache
        @wraps(view)
        @sensitive_variables()
        def handler(request):
            if request.method != method:
                response = error(405, "METHOD_NOT_ALLOWED", "Sai phương thức.")
                response["Allow"] = method
                return response
            if method == "GET":
                return view(request)
            if request.content_type != "application/json":
                return error(415, "UNSUPPORTED_MEDIA_TYPE", "Cần dữ liệu JSON.")
            try:
                data = json.loads(request.body.decode("utf-8"))
            except (ValueError, RecursionError):
                data = None
            if (not isinstance(data, dict) or set(data) != set(fields)
                    or any(not isinstance(v, str) or not v or len(v) > 1024 or "\x00" in v
                           or re.search(r"[\ud800-\udfff]", v) for v in data.values())):
                return error(400, "VALIDATION_ERROR", "Kiểm tra lại các trường đã nhập.")
            if fields:
                if request.user.is_authenticated:
                    return error(409, "ACTIVE_SESSION", "Đã đăng nhập. Hãy tải lại trang.")
                # Local demo limit, not a distributed rate limiter.
                key = f"attempts:{view.__name__}:{request.META.get('REMOTE_ADDR')}"
                cache.add(key, 0, 60)
                if cache.incr(key) > 20:
                    response = error(429, "RATE_LIMITED", "Vui lòng thử lại sau một phút.")
                    response["Retry-After"] = "60"
                    return response
                data["username"] = User.normalize_username(data["username"])
            return view(request, **data)
        return handler
    return wrap


def public_user(user):
    return {"id": str(user.pk), "username": user.username, "role": user.account_kind}


@endpoint("GET")
def csrf(request):
    return JsonResponse({"csrf_token": get_token(request)})


@endpoint("GET")
def session(request):
    user = request.user
    return JsonResponse({"authenticated": user.is_authenticated,
                         "user": public_user(user) if user.is_authenticated else None})


@endpoint("POST", "username", "email", "password")
@sensitive_variables()
def register(request, username, email, password):
    email = User.objects.normalize_email(email.strip())
    if not re.fullmatch(USERNAME, username):
        return error(400, "VALIDATION_ERROR", "Tên đăng nhập cần 3–150 ký tự: a–z, 0–9, dấu chấm, gạch dưới hoặc gạch ngang.")
    try:
        validate_email(email)
        if len(email) > 254:
            raise ValidationError("email")
    except ValidationError:
        return error(400, "VALIDATION_ERROR", "Email không hợp lệ.")
    user = User(username=username, email=email)
    try:
        with override("vi"):
            validate_password(password, user)
    except ValidationError as exc:
        return error(400, "VALIDATION_ERROR", exc.messages[0], {"password": exc.messages})
    try:
        with transaction.atomic():
            user.set_password(password)
            user.save()
            CustomerProfile.objects.create(user=user)
    except IntegrityError:
        if User.objects.filter(username=username).exists():
            return error(409, "USERNAME_TAKEN", "Tên đăng nhập đã được sử dụng.")
        raise
    return JsonResponse(public_user(user), status=201)


@endpoint("POST", "username", "password")
@sensitive_variables()
def sign_in(request, username, password):
    user = auth.authenticate(request, username=username, password=password)
    if user is None:
        return error(403, "INVALID_CREDENTIALS", "Tên đăng nhập hoặc mật khẩu không đúng.")
    auth.login(request, user)
    return JsonResponse({"authenticated": True, "user": public_user(user)})


@endpoint("POST")
def sign_out(request):
    auth.logout(request)
    return HttpResponse(status=204)
