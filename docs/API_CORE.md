# 04.13.13 · Hệ thống và quản trị

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_CORE.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 13.01 | SYS | `GET health/` | Mọi người | — | 200 hoặc 503 project, status, services, timestamp |
| 13.02 | A10 | `GET platform/audit-events/` | Sàn | from, to, action?, subject_id? | 200 trang sự kiện đã lọc |
| 13.03 | A10 | `GET platform/audit-events/{id}/` | Sàn | — | 200 actor_ref, action, subject_id, reason, created_at |

## Quy tắc xử lý

Giữ nguyên health hiện có. Ví dụ services: `{"backend":"online","database":"online"}`. Không trả stack trace, tên đăng nhập DB hay DSN. 503 JSON health khác lỗi proxy HTML. Không dùng kết quả health làm bằng chứng migration đã hoàn tất.

Nhật ký quyết định do server ghi cùng giao dịch nghiệp vụ, không mở POST tùy ý. Không ghi password, cookie, token, nội dung tư vấn hoặc địa chỉ. Quyền xem nhật ký tách khỏi quyền ra quyết định. Khoảng thời gian sai → 400 INVALID_FILTER.

## Kiểm thử tích hợp

Dùng mock lỗi kết nối kiểm tra 503, không cần tắt PostgreSQL thật. Thiếu quyền xem audit → 403. Giao dịch rollback không sinh nhật ký quyết định thành công.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
