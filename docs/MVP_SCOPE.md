# DaBase | 04.01 – Phạm vi bản thử nghiệm và mô hình doanh thu

**Trạng thái:** Đặc tả đề xuất để triển khai, không phải báo cáo chức năng đã hoàn thành. Các mức phí, giá, thời hạn và chi phí bên dưới là biến thử nghiệm, không phải báo giá thị trường hay hợp đồng thực.

## 1. Điều cần chứng minh

Một khách hàng có thể mua sản phẩm từ hai thương hiệu trong một lần đặt hàng, biết ai bán từng món và trả một món mà không làm sai tồn kho, tiền hàng hoặc hoa hồng của món còn lại. Mỗi thương hiệu chỉ quản lý dữ liệu của mình. DaBase giải thích được số tiền từng bên nhận.

**Điều kiện không thay đổi:** chỉ chính thương hiệu ký hợp đồng trực tiếp với DaBase mới được bán. Không có người bán cá nhân, đại lý hoặc nhà phân phối. Xác minh chủ thể ký, thẩm quyền, phạm vi thương hiệu, thời hạn và thị trường trước khi kích hoạt. Trong demo dùng hồ sơ giả lập; không tuyên bố quan hệ đối tác thực.

## 2. Phạm vi và thứ tự

| Mốc | Phải hoạt động | Có thể mô phỏng |
|---|---|---|
| A – Quyền bán | Đăng nhập, phân quyền, hợp đồng có hiệu lực, kích hoạt và đình chỉ gian hàng, nhật ký | Pháp nhân, tài liệu ký |
| B – Mua hàng | Danh mục, tìm kiếm, chọn SKU, giỏ nhiều hãng, xác nhận giá và tồn, tách đơn theo hãng | 3 hãng, 30 mẫu sản phẩm có thật, giá và số tồn giả lập |
| C – Sau mua | Cập nhật trạng thái, trả từng dòng hàng, điều chỉnh tiền và hoa hồng, báo cáo đối soát | Thanh toán, vận chuyển, chuyển tiền và hoàn tiền bên ngoài |
| D – Khám phá | Đề xuất sản phẩm tương tự theo thuộc tính, gợi ý phổ biến khi thiếu dữ liệu, đo lượt chọn | Tương tác tổng hợp để kiểm thử |

Ba giao diện React dùng chung Django và PostgreSQL. Quyền thực thi do Backend quyết định. Không đợi tất cả tính năng mở rộng mới trình diễn A–C.

**Sau luồng đầu:** bộ sưu tập, đánh giá, nhập CSV, ưu đãi nâng cao, nhiều nhân viên, cá nhân hóa sâu, gợi ý phối đồ và kích cỡ. Mở rộng dần tới 30 hãng, 1.000 mẫu và các nhóm thời trang khác. Chưa tích hợp tiền thật, kho quốc tế, thuế xuyên biên giới, AR hoặc huấn luyện mô hình lớn.

**Quốc tế hóa:** tiếng Việt và VND làm mặc định. Tách ngôn ngữ, tiền hiển thị, tiền giao dịch và nơi giao hàng. Mục tiêu giao diện VI/EN/ZH/JA/FR, gợi ý VND/USD/CNY/JPY/EUR, cho phép chọn riêng. MVP tính sổ bằng VND; quy đổi chỉ để tham khảo, ghi nguồn giả lập và thời điểm. Chưa nhận đơn quốc tế thật.

## 3. Chính sách thử nghiệm cho thương hiệu

- Không phí gia nhập hay thuê bao bắt buộc. Hãng giữ hàng, quyết định giá và danh mục, chịu trách nhiệm đóng gói và bàn giao. DaBase quản lý trải nghiệm mua, theo dõi nghĩa vụ và xử lý tranh chấp.
- Đề xuất thử 6% trong 60 ngày từ ngày mở bán hoặc 50 đơn con đủ điều kiện đầu tiên, tùy mốc nào đến trước; sau đó 8%. Giới hạn tổng giá trị ưu đãi theo hợp đồng. Một đơn con tính một lần, không tính từng SKU. Khi đặt hàng, lưu phiên bản chính sách, suất ưu đãi và mức phí; hoàn hàng không tự động cấp lại suất.
- Hỗ trợ nhập danh mục, lập bảng size, thiết lập gian hàng và báo cáo nhu cầu theo SKU. Không bắt giảm giá đồng loạt, không bán thứ hạng tìm kiếm tự nhiên.
- Thử nghiệm ưu đãi phí và voucher do sàn tài trợ ở các nhóm tách biệt. Không cộng dồn mặc định. Đặt ngân sách tối đa trước khi thử, đo phần lãi tăng thêm so với nhóm không ưu đãi.
- Chỉ cân nhắc gói phân tích trả phí sau khi chứng minh nhu cầu. Không gắn việc trả phí với chứng nhận nguồn gốc.

## 4. Quy tắc tính tiền cho demo

Đơn vị: VND nguyên. Ví dụ bỏ qua thuế và phí giao hàng khách trả. Đây là mô hình quản trị nội bộ, không phải hướng dẫn hạch toán thuế.

1. Cơ sở hoa hồng = tiền hàng sau giảm giá của hãng, trước voucher sàn, không tính phần bị hủy hoặc hoàn.
2. Hoa hồng = cơ sở hoa hồng × tỷ lệ đã lưu. Tính theo dòng hàng, làm tròn đến đồng; điều chỉnh hoàn theo số tiền gốc, không lấy giá hiện tại.
3. Tiền hãng dự kiến nhận = cơ sở hoa hồng − hoa hồng. Khách trả tiền hàng = cơ sở hoa hồng − voucher sàn.
4. Lãi đóng góp = hoa hồng − voucher sàn − phí thanh toán − hỗ trợ vận chuyển − chi phí biến đổi khác. Đây là phần còn lại để bù chi phí cố định, không phải lợi nhuận ròng.
5. Phân bổ voucher theo tỷ trọng tiền hàng đủ điều kiện, xử lý đồng lẻ theo phần dư lớn nhất, dùng mã dòng hàng để phá hòa. Lưu phân bổ để hoàn đúng phần khách đã trả. Không hoàn trùng; chi phí phát sinh không thu hồi được vẫn giữ trong báo cáo.
6. Ghi hoa hồng tạm tính khi đặt, chỉ chuyển sang đủ điều kiện đối soát khi hết thời hạn đổi trả và không có tranh chấp. Nếu đã đối soát, ghi bút toán điều chỉnh tham chiếu giao dịch cũ thay vì sửa lịch sử.

### Ví dụ một dòng hàng

Giá hãng 2.850.000; hoa hồng 8% = 228.000; hãng nhận 2.622.000. Voucher sàn 50.000; khách trả 2.800.000. Giả định phí thanh toán 2% số khách trả = 56.000, hỗ trợ giao hàng 30.000 và chi phí phục vụ 20.000. Còn 72.000 trước chi phí cố định và thu hút khách. Nếu chi quảng bá 90.000 để có khách mới, đơn đầu âm 18.000. Không mặc định khách sẽ mua lại.

### Ca nghiệm thu hai thương hiệu

Đơn A 1.200.000, B 800.000, phí 8% cả hai. Voucher sàn 100.000 chia A 60.000 và B 40.000. Khách trả 1.900.000. A nhận dự kiến 1.104.000; B nhận 736.000; tổng hoa hồng 160.000. Khi hoàn toàn bộ B, khách nhận lại 760.000, khoản phải trả B và hoa hồng B đều về 0; A không đổi. Phí không thu hồi ghi riêng. Chỉ nhập lại tồn bán được sau khi kiểm tra hàng trả.

## 5. Tiêu chí nghiệm thu bắt buộc

- Hãng chưa ký, hết hạn hoặc bị đình chỉ không thể mở bán hay nhận đơn mới kể cả gọi API trực tiếp. Đơn cũ vẫn có luồng xử lý, hoàn tiền và đối soát.
- Một quản trị viên chính được chỉ định cho mỗi hãng; không chia sẻ mật khẩu. Hãng A không đọc hay sửa đơn, tồn kho hoặc báo cáo của B kể cả biết mã bản ghi.
- Hai khách cùng mua SKU cuối: tối đa một người được xác nhận. Thanh toán lỗi hoặc giữ hàng hết hạn giải phóng tồn. Gửi lại cùng yêu cầu không tạo đơn hoặc hoàn tiền lần hai.
- Giá, tỷ lệ và phân bổ voucher của đơn cũ không thay đổi khi sửa chính sách mới. Tổng đơn con khớp đơn tổng. Ca hoàn B ở trên phải đạt.
- Khiếu nại về nguồn gốc liên kết được với SKU, đơn và hãng; có thể tạm ẩn sản phẩm, lưu bằng chứng và ghi kết quả xử lý.
- Không đề xuất hàng hết tồn hoặc hãng mất quyền bán. Dữ liệu giả lập chỉ xác nhận thuật toán chạy đúng, không chứng minh khách thật sẽ mua.

## 6. Quyết định mở rộng

Theo dõi tỷ lệ mua, tỷ lệ trả theo SKU/size, lãi đóng góp sau hoàn, chi phí có khách mua lần đầu, tỷ lệ mua lại 90 ngày và số hãng tiếp tục bán sau ưu đãi. Đo riêng đơn một hãng và nhiều hãng. Tính cả chi phí hỗ trợ theo từng kiện hàng. Không tăng ngân sách chỉ dựa trên tổng giá trị giao dịch.

Chỉ tăng quy mô khi dữ liệu thật cho thấy lãi đóng góp tích lũy của nhóm khách trong thời hạn đã chọn bù được chi phí thu hút nhóm đó và hãng có lý do tiếp tục hợp tác. Cần xét thêm chi phí cố định trước khi kết luận hòa vốn.

## 7. Tài liệu tham khảo

- [Zalando – mô hình hợp tác và quyền chủ động giá của đối tác](https://partner.zalando.com/partnership/partnership-models). Không dùng làm căn cứ cho tỷ lệ phí minh họa.
- [Tổng quan DaBase](../README.md)
