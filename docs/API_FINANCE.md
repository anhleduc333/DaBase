# 04.13.11 · Đối soát và báo cáo

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_FINANCE.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 11.01 | C09 | `POST platform/adjustments/` | Sàn* | source_id, reason | 201 adjustment_id, amount |
| 11.02 | C10 | `GET platform/settlements/` | Sàn | brand_id?, status? | 200 trang kỳ |
| 11.03 | C10 | `POST platform/settlements/` | Sàn* | brand_id, from, to | 201 settlement_id, net |
| 11.04 | C10 | `POST platform/settlements/{id}/confirm/` | Sàn* | — | 200 status |
| 11.05 | C10 | `POST platform/settlements/{id}/payouts/` | Sàn* | — | 201 payout_ref, status |
| 11.06 | C10 | `GET brand/settlements/` | Hãng | from?, to? | 200 kỳ của hãng |
| 11.07 | C11 | `GET brand/reports/sales/` | Hãng | from, to | 200 doanh số, hoàn, phí, phải trả |
| 11.08 | C12 | `GET platform/reports/contribution/` | Sàn | from, to | 200 doanh thu phí, chi phí biến đổi, phần đóng góp |

## Quy tắc xử lý

Đối soát là xác định số sàn còn phải trả từng hãng, không phải cộng toàn bộ tiền khách trả thành doanh thu sàn. Chốt theo [from,to), cùng tiền tệ; không lấy dòng đang tranh chấp, chưa đủ điều kiện hoặc đã thuộc kỳ khác. Khóa nguồn trước khi đưa vào kỳ. Không sửa kỳ đã xác nhận; ghi điều chỉnh tham chiếu nghiệp vụ gốc. Lệnh chuyển chỉ mô phỏng. Nguồn đã dùng → 409 ALREADY_SETTLED.

Ví dụ minh họa không phí giao, thuế hoặc hoàn: giá sau giảm hãng 500.000, phí giả định 8% = 40.000, voucher sàn chịu 20.000. Khách trả 480.000, hãng nhận 460.000, phần đóng góp trước chi phí khác là 20.000. Không trừ voucher vào tiền hãng lần nữa. Ví dụ kết quả `{"fee_revenue":40000,"variable_cost":20000,"contribution":20000}`. Đây không phải lợi nhuận ròng.

## Kiểm thử tích hợp

Đối chiếu ví dụ; hoàn sau chốt tạo bút toán kỳ sau, không sửa lịch sử. Hai lần bấm chuyển cùng khóa chỉ tạo một lệnh. Hãng khác không thấy số liệu.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
