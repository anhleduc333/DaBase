# DaBase – Xử lý lỗi trên Windows

Áp dụng cho môi trường phát triển đã kiểm tra ở commit `662888c`: Windows 11 x64, PowerShell 5.1, Node.js 24, Python 3.13 và PostgreSQL 18. Để cài mới, xem [SETUP.md](SETUP.md). Để xử lý lỗi, chỉ thực hiện mục liên quan.

Mở PowerShell tại thư mục gốc DaBase, nơi có cả `backend` và `frontend`. Các lệnh bên dưới giả định hai thư mục này đã có môi trường và thư viện cần thiết. Không dán dấu nhắc `PS ...>` hay `>>` vào Terminal.

## 1. Xác định thành phần gặp lỗi

Kiểm tra theo thứ tự. Nếu một bước lỗi, xử lý bước đó trước.

| Điểm kiểm tra | Hiện tượng | Xem mục |
|---|---|---|
| PowerShell | Nhấn Enter chỉ xuất hiện thêm dòng `>>` | 2 |
| Python | Sai đường dẫn Python, thiếu Django hoặc pip.exe bị chặn | 3 |
| Django | Không nạp được Psycopg hoặc libpq.dll | 4 |
| [API Django](http://127.0.0.1:8000/api/v1/health/) | Không phản hồi hoặc báo database offline | 5 |
| Vite | Không khởi động, báo native binding hoặc trang trắng | 6 |
| [API qua Vite](http://localhost:5173/api/v1/health/) | API trực tiếp hoạt động nhưng proxy lỗi | 7 |
| [Giao diện](http://localhost:5173/) | Proxy hoạt động nhưng giao diện báo lỗi | 7 |

Các cổng trên là cấu hình phát triển ban đầu. Nếu Vite hiển thị cổng khác tại dòng Local, dùng cổng thực tế cho cả hai địa chỉ của Vite.

## 2. PowerShell chờ nhập tiếp

Nếu Terminal hiển thị `>>` sau khi dán nhiều dòng, PowerShell thường đang chờ phần còn thiếu của câu lệnh. Trong lần tạo README, nội dung dán dừng giữa tài liệu Backend. Không thể xác định lý do bị ngắt chỉ từ ảnh Terminal.

1. Nhấn Ctrl+C trong đúng Terminal đang chờ nhập.
2. Khi dấu nhắc PowerShell trở lại, kiểm tra những thay đổi đã có:

~~~powershell
git status --short --untracked-files=all
~~~

3. Không chạy lại thao tác ghi nếu tệp đích đã tồn tại mà chưa xem xét nội dung. Với đoạn mã dài, lưu thành tệp UTF-8, đọc lại rồi chạy từ đúng thư mục.

Việc hủy nhập không hoàn tác các lệnh đã chạy trước đó. Không nhầm dấu nhắc này với Terminal đang giữ máy chủ Django hoặc Vite hoạt động.

## 3. Python toàn cục, thiếu Django hoặc pip.exe bị chặn

Trong lần mở lại VS Code, lệnh kiểm tra đầu tiên chạy trước khi môi trường ảo được kích hoạt. Nếu kết quả là False, kiểm tra trực tiếp Python của dự án:

~~~powershell
python -c "import sys; print(sys.executable, sys.prefix != sys.base_prefix)"
.\backend\.venv\Scripts\python.exe -c "import sys; print(sys.executable, sys.prefix != sys.base_prefix)"
.\backend\.venv\Scripts\python.exe -m pip check
~~~

Lệnh thứ hai cần in đường dẫn kết thúc bằng `backend\.venv\Scripts\python.exe` và True. Nếu đúng, không cần cài lại môi trường. Chọn đúng trình thông dịch trong VS Code hoặc tiếp tục dùng đường dẫn đầy đủ. Dự án đã chạy được pip dưới dạng mô-đun Python. Nếu thiếu thư mục .venv, xem mục 4 của [SETUP.md](SETUP.md).

## 4. Psycopg báo lỗi nạp thư viện

Các dấu hiệu từng gặp: `no pq wrapper available`, `DLL load failed` do Application Control chặn bản binary, và `libpq library not found` khi bản Python chưa tìm được thư viện PostgreSQL. Cài gói thành công không đồng nghĩa với việc nạp được DLL.

Kiểm tra cấu hình mà không in mật khẩu hoặc khóa:

~~~powershell
.\backend\.venv\Scripts\python.exe -c "from dotenv import dotenv_values; from pathlib import Path; e=dotenv_values('backend/.env'); p=e.get('POSTGRES_BIN'); print('Implementation:', e.get('PSYCOPG_IMPL')); print('libpq exists:', bool(p) and (Path(p)/'libpq.dll').is_file())"
~~~

Cần thấy `python` và `True`. Nếu thiếu, kiểm tra đúng tệp **backend/.env**, không phải .env.example. Trên máy phát triển ban đầu, hai dòng cấu hình là:

~~~ini
PSYCOPG_IMPL=python
POSTGRES_BIN=D:/PostgreSQL/18/bin
~~~

Máy khác cần đường dẫn cài PostgreSQL thực tế. Không thay toàn bộ .env bằng hai dòng trên. Lưu tệp và khởi động lại Django nếu vừa thay đổi cấu hình. Kiểm tra qua manage.py để Django nạp cấu hình trước khi nhập Psycopg:

~~~powershell
.\backend\.venv\Scripts\python.exe backend\manage.py shell -c "import psycopg; print('Implementation:', psycopg.pq.__impl__); print('libpq:', psycopg.pq.version())"
~~~

Kết quả đã ghi nhận: `python` và `180006` với PostgreSQL 18.6. Số phiên bản có thể khác trên máy khác. Không cần cài thêm psycopg-binary cho cấu hình này. Nếu chính sách vẫn chặn thư viện, không tắt Application Control, không tải DLL rời từ nguồn không rõ; nhờ người quản trị kiểm tra.

## 5. Tách lỗi Django khỏi lỗi PostgreSQL

Nếu không mở được API trực tiếp, trước hết xem Terminal Django. Nếu máy chủ chưa chạy, mở một Terminal riêng từ thư mục gốc:

~~~powershell
.\backend\.venv\Scripts\python.exe backend\manage.py runserver
~~~

Nếu API trả JSON với `database: offline`, hoặc Django báo lỗi kết nối, dùng Terminal khác:

~~~powershell
Get-Service postgresql-x64-18
Test-NetConnection localhost -Port 5432
.\backend\.venv\Scripts\python.exe backend\manage.py shell -c "from django.db import connection; c=connection.cursor(); c.execute('SELECT current_database(), current_user, current_schema()'); print(c.fetchone()); c.close(); connection.close()"
~~~

Trên máy ban đầu: dịch vụ Running, TcpTestSucceeded True và truy vấn trả về dabase, dabase_user, public. Tên dịch vụ và cổng có thể khác. Kiểm tra TCP chỉ chứng minh cổng có thể truy cập, không xác nhận đăng nhập. Nếu pg_isready.exe bị chặn, vẫn có thể kiểm tra bằng truy vấn Django trên.

- Sai tài khoản hoặc database: đối chiếu DB_NAME, DB_USER, DB_HOST và DB_PORT với pgAdmin. Không thay đổi database của dự án khác.
- Lỗi xác thực: kiểm tra DB_PASSWORD ở máy cá nhân. Không gửi mật khẩu hoặc ảnh .env.
- Lỗi thụt dòng khi dán vào Django shell: sử dụng nguyên dòng lệnh shell -c phía trên. Không dựa vào dòng SUCCESS nếu trước đó có Traceback.
- 18 migrations đang chờ ở mốc này: chưa chạy migrate cho đến khi chốt mô hình tài khoản. Health API thành công không xác nhận các bảng nghiệp vụ đã tồn tại.
- Riêng lỗi 404 cho /favicon.ico không phải lỗi Health API. Kiểm tra phản hồi của /api/v1/health/ riêng.

## 6. Vite không khởi động hoặc trình duyệt trắng trang

Các cấu hình đã thử trên máy ban đầu:

| Cấu hình | Kết quả quan sát |
|---|---|
| Vite 8 và Rolldown native | Windows chặn tệp .node |
| Rolldown WASM thử nghiệm | Nạp được mô-đun nhưng không phân giải được tệp đầu vào; trình duyệt nhận TSX chưa chuyển đổi |
| Vite 7 và Rollup native | Windows chặn tệp .node |
| Vite 7.3.8, plugin React 5.2.0, Rollup WASM 4.71.1 | Máy chủ phát triển, build và lint đều chạy thành công |

Khi gặp `Cannot find native binding`, đọc nguyên nhân lồng bên trong. Nếu có `An Application Control policy has blocked this file`, không mặc định đây là lỗi thiếu gói npm.

~~~powershell
npm.cmd --prefix frontend list vite @vitejs/plugin-react rollup esbuild
git status --short -- frontend/package.json frontend/package-lock.json
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run lint
~~~

Kiểm tra Rollup trỏ tới `@rollup/wasm-node@4.71.1`, không phải `@rolldown/binding-wasm32-wasi`. Giữ cả khai báo alias và overrides trong package.json cùng package-lock.json. Không xóa lockfile hoặc dùng --force theo phản xạ. Nếu cần cài lại, dừng Vite, kiểm tra cấu hình đã lưu và xem [SETUP.md](SETUP.md); npm ci sẽ thay thế node_modules.

Nếu trình duyệt báo lỗi tại dấu ! của main.tsx, mở DevTools → Network → main.tsx → Response. Nếu vẫn còn JSX và cú pháp TypeScript gốc, kiểm tra bước chuyển đổi của Vite trước khi sửa mã React. Dòng Vite ready chỉ cho biết máy chủ đã khởi động.

## 7. Proxy và giao diện không khớp

Nếu API trực tiếp hoạt động, mở Terminal riêng để chạy Frontend nếu chưa chạy:

~~~powershell
npm.cmd --prefix frontend run dev
~~~

1. So sánh hai đường dẫn API ở mục 1. Mong đợi cùng trạng thái healthy; timestamp có thể khác.
2. Nếu chỉ proxy lỗi, kiểm tra quy tắc /api/ trong frontend/vite.config.ts và địa chỉ Django thực tế. Khởi động lại Vite sau khi chỉnh cấu hình.
3. Nếu cả hai API hoạt động nhưng React báo lỗi, xem mã HTTP, Content-Type và nội dung phản hồi trong Network. Đối chiếu với frontend/src/api/client.ts và health.ts.
4. Thông báo “Không thể nhận phản hồi hợp lệ từ API” không đủ để kết luận PostgreSQL đã ngừng. Sau khi Django hoạt động lại, nhấn **Kiểm tra lại**; thời gian phải cập nhật mà không cần tải lại trang.

Trường hợp dừng rồi khởi động lại Django đã được kiểm tra thủ công. Trường hợp chỉ mất PostgreSQL khi Django vẫn chạy chưa được kiểm thử riêng. Không dừng dịch vụ PostgreSQL dùng chung chỉ để thử lỗi.

## Ghi nhận sự cố

Ghi lệnh, thư mục chạy, thông báo lỗi đầu tiên, nguyên nhân lồng bên trong và kết quả sau khi xử lý. Che mật khẩu, khóa, token và chuỗi kết nối trước khi chia sẻ. Không gửi toàn bộ .env.
