from django.contrib.auth.models import AbstractUser, UserManager
from django.db import models
from django.utils.crypto import salted_hmac

USERNAME = r"^[a-z0-9._-]{3,150}$"


class AccountManager(UserManager):
    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields["account_kind"] = "PLATFORM"
        return super().create_superuser(username, email, password, **extra_fields)


class User(AbstractUser):
    class Kind(models.TextChoices):
        CUSTOMER = "CUSTOMER", "Khách hàng"
        BRAND = "BRAND", "Thương hiệu"
        PLATFORM = "PLATFORM", "Nền tảng"

    email = models.EmailField()
    account_kind = models.CharField(max_length=12, choices=Kind.choices, default=Kind.CUSTOMER)
    auth_version = models.PositiveBigIntegerField(default=1)
    objects = AccountManager()

    class Meta:
        constraints = [
            models.CheckConstraint(condition=models.Q(username__regex=USERNAME), name="user_login_format"),
            models.CheckConstraint(condition=~models.Q(email=""), name="user_email_required"),
            models.CheckConstraint(condition=models.Q(auth_version__gte=1), name="user_version_valid"),
            models.CheckConstraint(condition=models.Q(account_kind__in=["CUSTOMER", "BRAND", "PLATFORM"]), name="user_kind_valid"),
        ]

    @classmethod
    def normalize_username(cls, username):
        return username.strip().lower() if isinstance(username, str) else username

    def save(self, *args, **kwargs):
        self.username = self.normalize_username(self.username)
        super().save(*args, **kwargs)

    def _get_session_auth_hash(self, secret=None):
        return salted_hmac("accounts.User.session", f"{self.password}:{self.auth_version}",
                           secret=secret, algorithm="sha256").hexdigest()


class CustomerProfile(models.Model):
    user = models.OneToOneField(User, primary_key=True, on_delete=models.CASCADE)
    display_name = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
