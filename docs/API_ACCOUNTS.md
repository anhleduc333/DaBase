# 04.13.02 · Tài khoản và phiên đăng nhập

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_ACCOUNTS.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 02.01 | A02 | `GET auth/csrf/` | Mọi người | — | 200 csrf_token, đặt cookie, no-store |
| 02.02 | A01 | `POST auth/register/` | Chưa đăng nhập | username, email, password | 201 id, username, role=CUSTOMER |
| 02.03 | A02 | `POST auth/login/` | Chưa đăng nhập | username, password | 200 authenticated=true, user |
| 02.04 | A02 | `GET auth/session/` | Mọi người | — | 200 authenticated, user hoặc null |
| 02.05 | A02 | `POST auth/logout/` | Phiên hiện tại | — | 204 hủy phiên |
| 02.06 | A03 | `GET me/profile/` | Khách hàng | — | 200 display_name, email |
| 02.07 | A03 | `PATCH me/profile/` | Khách hàng | display_name | 200 hồ sơ sau sửa |
| 02.08 | A03 | `GET me/addresses/` | Khách hàng | — | 200 danh sách địa chỉ riêng |
| 02.09 | A03 | `POST me/addresses/` | Khách hàng | Address | 201 id, Address |
| 02.10 | A03 | `PATCH me/addresses/{id}/` | Khách hàng | Address từng phần | 200 id, Address |
| 02.11 | A03 | `DELETE me/addresses/{id}/` | Khách hàng | — | 204 bỏ khỏi sổ, giữ bản chụp đơn |

## Quy tắc xử lý

Username: trim, lowercase, 3–150 ký tự [a-z0-9._-], duy nhất sau chuẩn hóa. Email hợp lệ tối đa 254, không dùng làm khóa đăng nhập. Không trim mật khẩu; dùng validator Django và set_password. Không nhận role, is_staff hoặc quyền từ trình duyệt. Đăng ký xong chuyển sang đăng nhập.

Address gồm recipient_name (1–150), recipient_phone (chuỗi 1–24), country_code (2 chữ hoa), province_city, ward_commune, address_line, label? (≤50, mặc định rỗng), is_default? (boolean, mặc định false). Một địa chỉ mặc định tối đa mỗi người. display_name tối đa 100, cho phép rỗng.

Ví dụ phiên khách: `{"authenticated":false,"user":null}`. Sau đăng nhập: `{"authenticated":true,"user":{"id":"7","username":"an.nguyen","role":"CUSTOMER"}}`. Kiểm tra auth_version mỗi phiên; đổi CSRF sau đăng nhập, xóa dữ liệu riêng khi thoát. Sai thông tin → 403 INVALID_CREDENTIALS, thông báo chung. Trùng tên → 409 USERNAME_TAKEN.

## Kiểm thử tích hợp

Đăng ký An.Nguyen rồi an.nguyen chỉ tạo một user. Thiếu CSRF khi login → 403. Tải lại vẫn đăng nhập; sau logout, phiên cũ không đọc được hồ sơ. Hai người không thể sửa chéo địa chỉ.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
