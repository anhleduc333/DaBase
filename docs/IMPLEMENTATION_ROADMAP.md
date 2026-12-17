# 04.15 · Lộ trình triển khai DaBase

Điểm xuất phát ae04cfd: React gọi được health qua Vite, Django kết nối PostgreSQL. Đây là kế hoạch cho một người làm demo, không phải danh sách tính năng đã chạy. Mỗi đợt giao đồng thời mã nguồn, kiểm thử và cách chạy; không cần tạo thêm hồ sơ trước khi lập trình.

## 05.01 · Màn hình đầu tiên có thể dùng

- Kiểm tra git status, python backend/manage.py showmigrations và cấu hình hiện tại. Nếu đã có bảng auth hoặc dữ liệu cũ, dừng thao tác đổi User, kiểm tra lịch sử và sao lưu; không xóa DB, không fake migration.
- Chốt accounts.User theo [ERD](ERD_ACCOUNTS.md) trong 0001_initial, khai báo AUTH_USER_MODEL trước migrate lần đầu. Xem migrate --plan. Không để accounts phụ thuộc ngược brands. Dùng Django session, CSRF và quyền CUSTOMER do server gán.
- Làm năm tuyến đầu [Accounts](API_ACCOUNTS.md). Bổ sung client React hỗ trợ JSON POST, CSRF, lỗi có cấu trúc và 204. Giữ health làm màn hình kỹ thuật, không để nó là trang chủ.
- Trang chủ responsive có nhận diện DaBase, điều hướng bốn phân khúc, đăng ký/đăng nhập, menu tài khoản, đăng xuất. Khi chưa có danh mục, dùng trạng thái trống rõ ràng, không gắn nút mua giả. Dùng tài nguyên cục bộ có quyền sử dụng.
- Nghiệm thu: tạo người mua, chặn tên trùng và tự nâng quyền, đăng nhập, tải lại vẫn giữ phiên, đăng xuất mất quyền; thử CSRF thật qua Vite. Kiểm tra ở 360px và desktop. Chỉ chuyển đợt sau khi chạy được luồng này.

## Các đợt tiếp theo

| Đợt | Sản phẩm có thể trình diễn | Điều kiện hoàn thành |
|---|---|---|
| 05.02 | Gian hàng, danh mục, tồn và giá | Lệnh tạo dữ liệu mô phỏng chạy lại không trùng; đủ bốn phân khúc, nhiều hãng, cỡ và màu. Lọc đúng SKU; giảm giá đổi phân khúc; chặn hãng ẩn hàng |
| 05.03 | Chi tiết, gợi ý tương tự và trợ lý phối đồ | Tìm được bộ có thật theo [kịch bản](AI_AGENT_ARCHITECTURE.md); mở đúng SKU; hết hàng có phản hồi |
| 05.04 | Giỏ, địa chỉ, báo giá, đặt đơn | Gộp giỏ một lần; thử hai hãng, đổi giá, tranh SKU cuối và gửi lặp |
| 05.05 | Thanh toán mô phỏng và theo dõi đơn | Thành công, thất bại, quá hạn, sự kiện muộn; kiểm tra cả tồn và ưu đãi |
| 05.06 | Quản trị hãng, giao, trả, tranh chấp | Hãng không xem chéo; một đơn vị không thể vừa hủy vừa bàn giao, không hoàn trùng |
| 05.07 | Đối soát, báo cáo, hoàn thiện demo | Đối chiếu ví dụ tiền, chạy thử từ DB thử nghiệm mới, kiểm tra responsive và kịch bản thuyết trình |

Ưu tiên dữ liệu mẫu qua management command và Django Admin có kiểm soát trước khi làm giao diện quản trị riêng. Không bỏ các kiểm tra hợp đồng, phân quyền và tính đúng tiền. Chưa cần thanh toán thật, triển khai cloud hoặc mô hình sinh ảnh. Nếu thiếu thời gian, giảm số màn hình quản trị, không cắt luồng mua và tư vấn.

## Kiểm tra trước khi gộp mã

Tại thư mục gốc, bật đúng môi trường ảo. Chỉ chạy test DB khi tài khoản được thiết lập cho cơ sở dữ liệu kiểm thử độc lập. Không trỏ test vào dữ liệu đang dùng.

~~~powershell
python backend/manage.py check
python backend/manage.py makemigrations --check --dry-run
Push-Location backend
python manage.py test
Pop-Location
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
git status --short
~~~

Kiểm tra từng lệnh, dừng khi có lỗi. Build không thay cho thử thủ công qua trình duyệt. Mỗi đợt chỉ cập nhật phần [hợp đồng](API_OVERVIEW.md) thay đổi thực tế.
