# 04.13.03 · Thương hiệu và tiếp nhận đối tác

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_BRANDS.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 03.01 | A04 | `POST platform/brands/` | Sàn | name, evidence_id | 201 id, status |
| 03.02 | A04 | `POST platform/brands/{id}/reviews/` | Sàn | decision, reason | 201 review_id, status |
| 03.03 | A05 | `POST platform/brands/{id}/contracts/` | Sàn | signed_ref, starts_at, ends_at, scope_ids, fee_plan_id | 201 contract_id, version |
| 03.04 | A05 | `GET brand/contracts/` | Hãng | — | 200 các phiên bản và phạm vi |
| 03.05 | A06 | `POST platform/brands/{id}/invitations/` | Sàn | nominee_id, expires_at | 201 invitation_id, expires_at |
| 03.06 | A06 | `POST platform/invitations/{id}/revoke/` | Sàn | reason | 200 status |
| 03.07 | A06 | `POST invitations/accept/` | Người được mời | token, username, password | 201 trạng thái tiếp nhận |
| 03.08 | A07 | `POST platform/brands/{id}/handover/` | Sàn | successor_id, reason | 200 assignment_id |
| 03.09 | A08 | `GET brand/store/` | Hãng | — | 200 status, blockers |
| 03.10 | A08 | `POST brand/store/submit/` | Hãng | — | 200 status |
| 03.11 | A08 A09 | `POST platform/brands/{id}/transitions/` | Sàn | action, reason, hold_id? | 200 status, blockers |

## Quy tắc xử lý

Không mở đăng ký bán hàng công khai. decision: REQUEST_INFO, VERIFY hoặc REJECT. Hợp đồng đã ký, đúng chủ thể, khoảng [starts_at, ends_at) không trùng phạm vi. Token một lần, lưu bản băm; xác minh đúng người trước khi nhận. Không trả token trong danh sách. Bàn giao khóa hãng, thu hồi phân công và phiên cũ trong cùng giao dịch với cấp quyền mới.

action: OPEN, SUSPEND, RESUME, CLOSE. RESUME cần hold_id và chỉ giải quyết đúng nguyên nhân. OPEN yêu cầu hãng đã xác minh, hợp đồng hiệu lực, một quản trị hợp lệ và SKU sẵn sàng. Ví dụ 200 `{"status":"SUSPENDED","blockers":["CONTRACT_EXPIRED"]}`. Thiếu điều kiện → 409 STORE_NOT_READY. Không ngăn xử lý đơn cũ chỉ vì dừng nhận đơn mới.

## Kiểm thử tích hợp

Nhận một lời mời đồng thời từ hai tab: chỉ một thành công. Gỡ một trong hai lý do tạm dừng không làm cửa hàng mở bán. Bàn giao lỗi giữa chừng phải giữ nguyên quyền cũ.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
