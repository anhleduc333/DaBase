from django.core.cache import cache
from django.test import Client, TestCase, override_settings
from .models import User, CustomerProfile

BASE = "/api/v1/auth/"


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class AuthTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = Client(enforce_csrf_checks=True)
        self.credentials = {"username": "Anh.Test", "password": "T!ger-59x_sample"}
        self.data = dict(self.credentials, email="test@example.org")

    def post(self, name, body):
        token = self.client.get(BASE+"csrf/").json()["csrf_token"]
        return self.client.post(BASE+name+"/", body, content_type="application/json",
                                HTTP_X_CSRFTOKEN=token)

    def test_guest(self):
        response = self.client.get(BASE+"session/")
        self.assertEqual(response.json(), {"authenticated": False, "user": None})
        self.assertIn("no-store", response["Cache-Control"])

    def test_csrf_anonymous(self):
        for name in ("register", "login", "logout"):
            res = self.client.post(BASE+name+"/", self.data, content_type="application/json")
            self.assertEqual(res.status_code, 403)
            self.assertEqual(res.json()["error"]["code"], "CSRF_FAILED")

    def test_profile(self):
        response = self.post("register", self.data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["role"], "CUSTOMER")
        self.assertNotIn("password", response.json())
        self.assertTrue(CustomerProfile.objects.get().user.check_password(self.data["password"]))
        self.assertFalse(self.client.get(BASE+"session/").json()["authenticated"])

    def test_no_elevation(self):
        for field in ("account_kind", "role", "is_superuser", "is_staff"):
            self.assertEqual(self.post("register", {**self.data, field: "PLATFORM"}).status_code, 400)
        self.assertFalse(User.objects.exists())

    def test_duplicate(self):
        self.post("register", self.data)
        self.assertEqual(self.post("register", dict(self.data, username=" anh.test ")).status_code, 409)
        self.assertEqual(self.post("register", dict(self.data, username="second")).status_code, 201)

    def test_validation(self):
        for change in ({"email":"bad"}, {"username":"xy"}, {"password":"12345678"}):
            self.assertEqual(self.post("register", {**self.data, **change}).status_code, 400)
        self.assertFalse(User.objects.exists())

    def test_auth(self):
        self.post("register", self.data)
        self.assertEqual(self.post("login", self.credentials).status_code, 200)
        self.assertEqual(self.client.get(BASE+"session/").json()["user"]["username"], "anh.test")
        old = self.client.cookies["sessionid"].value
        self.assertEqual(self.post("logout", {}).status_code, 204)
        self.client.cookies["sessionid"] = old
        self.assertFalse(self.client.get(BASE+"session/").json()["authenticated"])

    def test_revocation(self):
        self.post("register", self.data)
        self.post("login", self.credentials)
        User.objects.update(auth_version=2)
        self.assertFalse(self.client.get(BASE+"session/").json()["authenticated"])

    def test_failed_login(self):
        self.post("register", self.data)
        wrong = dict(self.credentials, password="incorrect")
        self.assertEqual(self.post("login", wrong).status_code, 403)
        User.objects.update(is_active=False)
        self.assertEqual(self.post("login", self.credentials).status_code, 403)

    def test_throttle(self):
        for _ in range(20):
            self.post("login", self.credentials)
        self.assertEqual(self.post("login", self.credentials).status_code, 429)

    def test_health(self):
        self.assertEqual(self.client.get("/api/v1/health/").json()["status"], "healthy")
