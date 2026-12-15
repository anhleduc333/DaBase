# DaBase – Cài đặt trên máy Windows mới

Phạm vi: chạy giao diện kiểm tra kết nối React → Vite proxy → Django → PostgreSQL ở mốc mã nguồn `662888c`. Đây không phải hướng dẫn triển khai production. Các lệnh dùng PowerShell; không cần kích hoạt môi trường ảo nếu gọi đúng đường dẫn Python như dưới đây.

## 1. Chuẩn bị

Cài Git, Python 3.13 (64-bit), Node.js 24 kèm npm, PostgreSQL 18 và pgAdmin 4. Máy phát triển ban đầu dùng Windows 11, PowerShell 5.1, Python 3.13.15, Node.js 24.21.0, npm 11.19.0 và PostgreSQL 18.6. Đây là phiên bản tham chiếu, không phải yêu cầu dùng đúng từng bản vá.

Kiểm tra trên Terminal mới:

```powershell
git --version
py -3.13 --version
node --version
npm.cmd --version
Get-Service *postgres*
```

Xác nhận dịch vụ PostgreSQL đang chạy. Nếu máy không có trình khởi chạy py, thay lệnh py -3.13 bên dưới bằng đường dẫn tới Python 3.13 đã kiểm tra.

## 2. Lấy mã nguồn

Cần tài khoản được cấp quyền truy cập kho riêng tư. Mở PowerShell tại thư mục cha muốn dùng. Chỉ thực hiện khi chưa có thư mục DaBase tại đây.

```powershell
git clone https://github.com/anhleduc333/DaBase.git
cd .\DaBase
git status
```

Không đưa token vào URL. Các bước tiếp theo giả định Terminal đang ở thư mục gốc chứa backend và frontend.

## 3. Tạo cơ sở dữ liệu phát triển

Trong pgAdmin, kết nối máy chủ PostgreSQL cục bộ bằng tài khoản có quyền tạo role và database.

1. Trong Login/Group Roles, tạo `dabase_user`. Đặt mật khẩu riêng bằng trình quản lý mật khẩu, bật Can login. Không cấp Superuser, Create roles hoặc Create databases.
2. Trong Databases, tạo `dabase`, chọn Owner là `dabase_user`, Encoding là UTF8.
3. Kết nối lại bằng chính `dabase_user` vào `dabase`. Kiểm tra bằng Query Tool:

```sql
SELECT current_database(), current_user, current_schema(),
       inet_server_port(), current_setting('server_encoding');
```

Kết quả mặc định: dabase, dabase_user, public, 5432, UTF8. Nếu máy đã có đối tượng cùng tên, kiểm tra chủ sở hữu và mục đích trước khi dùng. Không xóa hoặc thay đổi cơ sở dữ liệu của dự án khác.

## 4. Cài Backend

Từ thư mục gốc:

```powershell
cd .\backend
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
if (!(Test-Path .env)) { Copy-Item .env.example .env }
git check-ignore -v .env
```

Nếu Git không báo quy tắc bỏ qua .env, dừng trước khi thêm bí mật. Mở backend/.env trong VS Code. Không sửa .env.example để lưu thông tin riêng.

Trên bản cài mới, tạo khóa ngẫu nhiên cho dòng SECRET_KEY đang trống mà không in khóa ra Terminal:

```powershell
.\.venv\Scripts\python.exe -c "from dotenv import dotenv_values,set_key; import secrets; p='.env'; print('SECRET_KEY already set' if dotenv_values(p).get('SECRET_KEY') else ('SECRET_KEY generated' if set_key(p,'SECRET_KEY',secrets.token_urlsafe(64))[0] else 'Write failed'))"
```

Mở lại tệp từ đĩa sau lệnh trên. Giữ khóa đã tạo. Cập nhật các dòng còn lại, không tạo tên biến trùng:

| Biến | Giá trị cho môi trường phát triển |
|---|---|
| DEBUG | True |
| ALLOWED_HOSTS | localhost,127.0.0.1 |
| DB_NAME | dabase |
| DB_USER | dabase_user |
| DB_PASSWORD | Mật khẩu vừa đặt trong pgAdmin, không để trống |
| DB_HOST | localhost |
| DB_PORT | 5432 hoặc cổng thực tế |
| PSYCOPG_IMPL | python |
| POSTGRES_BIN | Đường dẫn tuyệt đối đến thư mục bin có libpq.dll trên máy mới |

Ví dụ nếu cài PostgreSQL ở vị trí mặc định trên ổ C, kiểm tra:

```powershell
Test-Path 'C:\Program Files\PostgreSQL\18\bin\libpq.dll'
```

Nếu trả về True, có thể dùng `POSTGRES_BIN=C:/Program Files/PostgreSQL/18/bin`. Máy phát triển ban đầu dùng `D:/PostgreSQL/18/bin`; không sao chép đường dẫn đó nếu không có tệp tương ứng. Lưu .env dưới dạng UTF-8 không BOM. Không chia sẻ tệp, mật khẩu hoặc khóa.

## 5. Kiểm tra và chạy Django

Vẫn trong backend:

```powershell
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py shell -c "import psycopg; from django.db import connection; connection.ensure_connection(); print('Driver:', psycopg.pq.__impl__, 'Database:', connection.settings_dict['NAME'], 'Usable:', connection.is_usable()); connection.close()"
.\.venv\Scripts\python.exe manage.py runserver
```

Kỳ vọng: driver python, database dabase, Usable True. Giữ Terminal này chạy. Mở [API trực tiếp](http://127.0.0.1:8000/api/v1/health/).

Ở mốc 662888c, Django có thể báo 18 migrations chưa áp dụng. Bản kiểm tra kết nối chưa cần bảng nghiệp vụ. Chưa chạy migrate cho đến khi chốt mô hình tài khoản và cập nhật hướng dẫn.

## 6. Cài và chạy Frontend

Mở Terminal thứ hai tại thư mục gốc dự án:

```powershell
cd .\frontend
npm.cmd ci
npm.cmd run build
npm.cmd run lint
npm.cmd run dev
```

Dùng package-lock.json của dự án. Không thay Rollup WASM bằng bản native, không dùng --force. Nếu một lệnh lỗi, dừng tại đó và kiểm tra thông báo trước khi tiếp tục.

## 7. Xác nhận kết quả

| Kiểm tra | Kết quả mong đợi |
|---|---|
| [Django](http://127.0.0.1:8000/api/v1/health/) | JSON có status healthy và cả hai dịch vụ online |
| [Qua Vite](http://localhost:5173/api/v1/health/) | Cùng trạng thái với Django |
| [React](http://localhost:5173/) | Frontend, Backend, PostgreSQL đều Online |
| Nhấn Kiểm tra lại sau vài giây | Thời gian phản hồi thay đổi |

Nếu Vite dùng cổng khác, thay 5173 bằng cổng tại dòng Local. Khi kết thúc, nhấn Ctrl+C ở từng Terminal. Không cần dừng dịch vụ PostgreSQL dùng chung.

## 8. Khoanh vùng lỗi

- Django không nạp được libpq: kiểm tra POSTGRES_BIN, PSYCOPG_IMPL và kiến trúc Python. Chạy phép thử qua manage.py để cấu hình Django được nạp.
- API trực tiếp không phản hồi: xem Terminal Django trước khi sửa Vite. Nếu database offline, kiểm tra dịch vụ, tên database, cổng và tài khoản ở pgAdmin.
- Django hoạt động nhưng proxy lỗi: kiểm tra cổng Django, cấu hình frontend/vite.config.ts và khởi động lại Vite.
- Windows chặn thư viện: giữ nguyên chính sách bảo mật; kiểm tra đúng phiên bản và liên hệ quản trị viên nếu cần.
- Git báo thiếu quyền: xác nhận tài khoản được cấp quyền vào kho riêng tư. Không gửi token hoặc mật khẩu cho người hỗ trợ.

Tài liệu dựa trên môi trường phát triển đã chạy thành công. Quy trình cài mới toàn bộ từ bản clone chưa được xác nhận trên máy Windows thứ hai.
