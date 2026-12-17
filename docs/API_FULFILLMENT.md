# 04.13.10 · Giao hàng, trả hàng và tranh chấp

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_FULFILLMENT.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 10.01 | C02 | `POST brand/orders/{id}/confirm/` | Hãng | — | 200 status |
| 10.02 | C02 | `POST brand/orders/{id}/shipments/` | Hãng* | unit_ids | 201 shipment_id, status |
| 10.03 | C02 | `POST brand/shipments/{id}/handover/` | Hãng* | — | 200 status, handed_over_at |
| 10.04 | C03 | `GET me/shipments/{id}/` | Khách hàng | — | 200 trạng thái và lịch sử đã lọc |
| 10.05 | C05 | `POST me/returns/` | Khách hàng* | unit_ids, reason, evidence_ids? | 201 return_id, status |
| 10.06 | C05 C06 | `GET me/returns/{id}/` | Khách hàng | — | 200 trạng thái, kết quả từng đơn vị |
| 10.07 | C05 | `GET brand/returns/` | Hãng | status? | 200 trang hồ sơ liên quan |
| 10.08 | C06 | `POST brand/returns/{id}/inspections/` | Hãng* | unit_id, condition, reason | 201 inspection_id |
| 10.09 | C07 | `POST me/disputes/` | Khách hàng* | unit_id, reason, evidence_ids? | 201 dispute_id |
| 10.10 | C07 | `GET me/disputes/{id}/` | Khách hàng | — | 200 trạng thái và kết luận công khai cho khách |
| 10.11 | C07 | `POST brand/disputes/{id}/responses/` | Hãng | reason, evidence_ids? | 201 response_id |
| 10.12 | C07 | `POST platform/disputes/{id}/decisions/` | Sàn* | decision, reason | 200 status |

## Quy tắc xử lý

Chỉ đóng gói phần đủ điều kiện thuộc đúng hãng. Kết quả giao do trình mô phỏng nội bộ ghi, không có API khách tự xác nhận thành công. Ví dụ `{"shipment_id":"37","status":"PACKED"}`. Không đưa thông tin người nhận vào nhật ký công khai.

Trả hàng kiểm tra đơn vị đã giao, thời hạn theo ERD và hồ sơ mở; đã quá hạn → 409 RETURN_WINDOW_CLOSED. condition đề xuất RESELLABLE hoặc DAMAGED. Chỉ hàng đạt mới được nhập lại một lần. Kiểm tra kho và quyết định hoàn là hai việc riêng. Tranh chấp có quyết định UPHOLD hoặc REJECT kèm lý do; giữ phần tiền liên quan, giới hạn người đọc bằng chứng.

## Kiểm thử tích hợp

Thử yêu cầu trả trước giao, đúng ranh giới hạn và lặp cùng đơn vị. Kiểm tra hàng hỏng không làm tăng tồn bán. Hãng không tự ra kết luận tranh chấp.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
