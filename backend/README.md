# DaBase – Backend

Django và Django REST Framework cung cấp API cho giao diện React. Django ORM kết nối PostgreSQL qua Psycopg 3.

## Cấu trúc

| Đường dẫn | Vai trò |
|---|---|
| config/ | Cấu hình và định tuyến tổng |
| core/ | Chức năng dùng chung và kiểm tra kết nối |
| manage.py | Công cụ quản lý Django |
| requirements.txt | Phiên bản thư viện |
| .env.example | Mẫu cấu hình không chứa mật khẩu |

## Chạy trên máy đã cấu hình

Mở PowerShell trong thư mục backend:

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip check
python manage.py check
python manage.py runserver
```

Truy cập [GET /api/v1/health/](http://127.0.0.1:8000/api/v1/health/) để kiểm tra API và kết nối cơ sở dữ liệu.

Trên máy Windows đã kiểm thử, Psycopg dùng chế độ Python và libpq của PostgreSQL. Giữ SECRET_KEY, DB_PASSWORD và cấu hình cục bộ trong .env, không đưa vào Git.

## Phạm vi dự kiến

Xác thực và phân quyền, quản lý thương hiệu và hợp đồng, sản phẩm, tồn kho, đơn hàng, hoa hồng và đổi trả. Backend phải kiểm tra quyền trên từng tài nguyên và tách dữ liệu giữa các thương hiệu. Các chức năng nghiệp vụ chưa được triển khai.
