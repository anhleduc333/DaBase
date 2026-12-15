# DaBase – Kiểm thử

Thư mục dành cho kiểm thử tích hợp, hệ thống và đầu cuối. Kiểm thử đơn vị có thể đặt cạnh mã nguồn tương ứng.

## Kết quả thủ công tại commit 662888c

| Kịch bản | Kết quả quan sát |
|---|---|
| Kiểm tra cấu hình Django | Không báo lỗi |
| Django kết nối PostgreSQL | Kết nối được tới dabase |
| Health API trực tiếp và qua proxy | healthy |
| Dừng Backend rồi nhấn kiểm tra lại | Hiển thị lỗi, không giữ trạng thái cũ |
| Khởi động lại Backend và thử lại | Hiển thị trạng thái mới |
| Build và lint Frontend | Không báo lỗi |

Đây là kết quả kiểm tra thủ công, không phải bộ kiểm thử tự động. Chưa xác nhận riêng tình huống chỉ mất kết nối PostgreSQL trong khi Django vẫn chạy.

## Kế hoạch

Bổ sung kiểm thử API, phân quyền giữa thương hiệu, tính toàn vẹn dữ liệu, hồi quy, hiệu năng, bảo mật và khả năng sử dụng. Dùng dữ liệu giả lập và môi trường kiểm thử độc lập. Ghi rõ điều kiện, thao tác, kết quả mong đợi và kết quả thực tế.
