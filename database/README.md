# DaBase – Cơ sở dữ liệu

Đã kiểm tra kết nối PostgreSQL 18 với Django. Cơ sở dữ liệu phát triển dùng UTF-8. Chưa áp dụng migrations ban đầu; cần chốt mô hình tài khoản trước.

## Tài liệu dự kiến

- Sơ đồ quan hệ, từ điển dữ liệu, ràng buộc và chỉ mục.
- Kế hoạch kiểm tra toàn vẹn, tối ưu truy vấn, sao lưu và phục hồi.

Các nhóm dữ liệu dự kiến gồm tài khoản, thương hiệu và hợp đồng, sản phẩm và biến thể, tồn kho, đơn hàng, thanh toán, giao hàng, hoa hồng và nhật ký hoạt động.

## Quản lý thay đổi

Dùng Django migrations trong từng ứng dụng backend để quản lý schema. Không tạo bản sao migrations tại đây. Dùng kiểu số chính xác cho tiền và lưu mã tiền tệ tương ứng. Không đưa mật khẩu hoặc bản sao lưu cơ sở dữ liệu vào Git.
