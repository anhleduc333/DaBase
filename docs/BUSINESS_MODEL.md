# DaBase | 04.03 – Mô hình kinh doanh và tài chính thử nghiệm

Đọc cùng [phạm vi MVP](MVP_SCOPE.md) và [phân quyền](ACTORS_AND_ROLES.md). Đây là đề xuất cho mô phỏng bằng VND, không phải hợp đồng, bảng phí thị trường, dự báo lợi nhuận hoặc hướng dẫn hạch toán. Chưa tích hợp thanh toán thật.

## 1. DaBase bán giá trị gì?

Khách mua nhiều hãng trong một giỏ, biết rõ bên bán từng món, thấy tổng chi phí giao hàng và có một đầu mối hỗ trợ sau mua. Không cam kết giá thấp nhất. So sánh giá đến tay khách cho cùng SKU, cùng điều kiện giao và đổi trả.

Chỉ chính thương hiệu ký hợp đồng trực tiếp mới có quyền bán. Hãng kiểm soát giá, tồn kho, hình ảnh và đóng gói; sàn kiểm tra điều kiện kinh doanh, đưa khách mới đến sản phẩm, hỗ trợ xử lý tranh chấp và đối soát. Việc ký hợp đồng không thay thế kiểm soát nguồn gốc và hàng hoàn.

Lợi ích quan trọng nhất với hãng là đơn hàng tăng thêm. Nếu khách vốn đã định mua trên website hãng, việc chuyển đơn sang DaBase có thể chỉ làm hãng mất thêm phí. Báo cáo riêng khách mới với hãng trên DaBase, đơn phát sinh từ gợi ý chéo và khách quay lại. Không gọi khách lần đầu trên sàn là khách mới của toàn thương hiệu nếu chưa có căn cứ.

## 2. Chính sách thương hiệu đề xuất

| Khoản mục | Quy tắc của bản thử nghiệm |
|---|---|
| Gia nhập, đăng sản phẩm, thuê bao cơ bản | Không thu phí |
| Hoa hồng tiêu chuẩn | 8% tiền hàng đủ điều kiện |
| Hãng mới | 6% trong 60 ngày kể từ khi mở bán hoặc 50 đơn con đủ điều kiện đầu tiên, tùy điều kiện đến trước |
| Trần ưu đãi | Đề xuất giới hạn 3.000.000 đồng tiền phí được giảm mỗi hãng; đây là trần chi phí cơ hội, không phải tiền mặt trả cho hãng |
| Hỗ trợ ngoài tiền | Chuẩn hóa 30 SKU đầu, bảng kích thước, báo cáo lượt xem, chuyển đổi, hết size và lý do trả hàng |
| Voucher sàn | Không mặc định cộng với giảm phí; gắn nguồn tài trợ, hạn mức và thời gian hiệu lực |
| Dịch vụ trả phí khác | Chưa triển khai. Không bán chứng nhận chính hãng hay thứ hạng tìm kiếm tự nhiên |

Đơn con đủ điều kiện trong demo là đơn thanh toán mô phỏng thành công trong thời gian ưu đãi. Khi tạo đơn, giữ tạm suất và ngân sách để hai giao dịch đồng thời không cùng nhận suất cuối. Giải phóng nếu thanh toán lỗi hoặc hết hạn. Khi đã thanh toán, không tái cấp suất do hoàn hàng. Nếu trần chỉ còn một phần, giảm đúng phần còn lại, hiển thị phí thực tế cho hãng và lưu số tiền giảm từng dòng. Phân bổ đồng lẻ theo phần dư lớn nhất, phá hòa bằng mã dòng. Không tự đặt lại ưu đãi khi gia hạn hợp đồng.

## 3. Tính lãi trên mỗi đơn

Ví dụ một đơn tổng có một hãng, một kiện và không hoàn hàng. Giá bán sau giảm của hãng là 2.850.000 đồng. Giả định phí thanh toán 2% tiền khách trả, sàn hỗ trợ 30.000 đồng/kiện và tốn 20.000 đồng phục vụ/đơn tổng. Không tính thuế, phí giao hàng khách trả, chi phí có khách và chi phí cố định trong bảng này.

| Phí | Voucher sàn | Khách trả | Hoa hồng | Hãng nhận trước chi phí riêng | Phí thanh toán | Lãi đóng góp |
|---|---:|---:|---:|---:|---:|---:|
| 8% | 0 | 2.850.000 | 228.000 | 2.622.000 | 57.000 | 121.000 |
| 6% | 0 | 2.850.000 | 171.000 | 2.679.000 | 57.000 | 64.000 |
| 8% | 50.000 | 2.800.000 | 228.000 | 2.622.000 | 56.000 | 72.000 |
| 6% | 50.000 | 2.800.000 | 171.000 | 2.679.000 | 56.000 | 15.000 |

Lãi đóng góp = hoa hồng sau điều chỉnh − voucher sàn thực dùng − phí thanh toán thực chịu − hỗ trợ theo kiện − chi phí phục vụ − chi phí biến đổi khác. Không trừ lần thứ hai khoản giảm của hãng hoặc giảm hoa hồng đã phản ánh trong giá và phí.

Nếu đơn gồm hai hãng giao hai kiện mà các số khác không đổi, trừ thêm 30.000 đồng. Kịch bản cuối thành âm 15.000 đồng. Tại 6% không voucher, một kiện, chi phí cố định theo giao dịch 50.000 đồng và phí thanh toán 2%, giá trị hàng phải đạt 1.250.000 đồng chỉ để lãi đóng góp bằng 0. Với đơn 500.000 đồng, sàn âm 30.000 đồng. Không áp dụng hỗ trợ cố định vô điều kiện cho phụ kiện giá thấp.

## 4. Có nên cấp voucher?

Nếu cùng lượng khách truy cập, giá trị giỏ và cơ cấu hoàn hàng không đổi, để giữ nguyên tổng lãi đóng góp, voucher 50.000 đồng ở mức phí 8% cần số đơn tăng ít nhất 121.000 / 72.000 − 1 ≈ 68,1%. Với 100 đơn ban đầu, cần ít nhất 169 đơn. Đây là ngưỡng so sánh, không phải dự báo.

Khi có lưu lượng thật, chia ngẫu nhiên khách đủ điều kiện thành nhóm có và không có voucher; giữ nguyên mức phí và thời gian theo dõi. So sánh tổng lãi sau hoàn chia số khách được phân nhóm, kể cả người không mua. Dừng khi chạm trần ngân sách. Không suy ra hiệu quả thương mại từ 30 sản phẩm hoặc khách giả lập.

## 5. Đối soát và trả hàng

- Lưu giá, hợp đồng, phiên bản chính sách, phí, ưu đãi và nguồn tài trợ từng dòng khi chốt. Tiền hàng sau giảm của hãng là cơ sở phí; voucher sàn không giảm khoản phải trả hãng. Tách tiền vận chuyển và thuế.
- Một giao dịch có thể thanh toán nhiều đơn con. Phí thanh toán tính trên giao dịch thực, không nhân theo số hãng. Chi phí giao hàng tính theo kiện thực, không mặc định mỗi hãng chỉ gửi một kiện.
- Phân bổ voucher theo tỷ trọng giá trị đủ điều kiện. Lưu số tiền đã phân bổ để hoàn đúng phần khách thực trả. Chỉ đưa khoản phải trả đủ điều kiện vào kỳ đối soát sau thời hạn đổi trả khi không còn tranh chấp.
- Hoàn tiền khách và điều chỉnh khoản phải trả hãng là hai sự kiện riêng. Nếu đã trả hãng, ghi khoản cần thu hồi theo thỏa thuận; không sửa lịch sử. Không tự giả định phí thanh toán hay phí vận chuyển được hoàn. Mỗi sự kiện có mã duy nhất, gửi lặp không được ghi sổ lần hai.

**Ca kiểm thử:** A bán 1.200.000, B bán 800.000, phí 8%, voucher sàn 100.000. Khách trả 1.900.000. Hãng A nhận 1.104.000, B nhận 736.000; hoa hồng 160.000. Hoàn toàn bộ B: khách nhận lại 760.000, hủy 64.000 hoa hồng và 736.000 phải trả B, voucher B 40.000 không còn tính vào chi phí thực dùng. A giữ nguyên. Nếu phí thanh toán 38.000 và hỗ trợ hai kiện 60.000 không được hoàn, phục vụ 20.000, lãi đóng góp còn 96.000 − 60.000 − 38.000 − 60.000 − 20.000 = âm 82.000 đồng, chưa tính vận chuyển ngược.

## 6. Khi nào mở rộng?

1. Theo dõi lãi đóng góp sau hoàn theo đơn tổng, số kiện, nhóm giá và hãng. Tách rõ tổng tiền hàng, tiền khách trả, tiền phải trả hãng và khoản sàn giữ lại.
2. Theo dõi chi phí thu hút mỗi khách mua mới (CAC) và tổng lãi đóng góp bình quân trên mỗi khách mới trong 90 ngày, kể cả người không quay lại. Không tính trùng voucher trong CAC.
3. Nếu chi phí cố định tháng là 30 triệu và lãi bình quân mỗi đơn sau mọi chi phí biến đổi, kể cả phân bổ chi phí thu hút khách, còn 60.000 đồng thì cần 500 đơn/tháng để hòa vốn. Nếu lãi bình quân không dương, tăng số đơn không thể tự bù chi phí cố định.
4. Trước khi tăng ngân sách, kiểm tra khả năng bù CAC, tỷ lệ hãng tiếp tục bán khi hết ưu đãi và so sánh lãi của hãng với kênh bán trực tiếp. Với 3 hãng, báo cáo theo từng hãng, không suy rộng ra thị trường.
5. Trước khi nhận tiền thật, cần báo giá thanh toán, vận chuyển, dữ liệu hoàn hàng và rà soát hợp đồng, thuế, quy định thanh toán tại thị trường triển khai.

## 7. Tham khảo thiết kế

- [Zalando Partner Program](https://partner.zalando.com/partnership/partnership-models): quyền chủ động của thương hiệu về giá và danh mục.
- [Stripe Connect – separate charges and transfers](https://docs.stripe.com/connect/separate-charges-and-transfers): ví dụ về tách luồng thanh toán và chuyển tiền; không phải lựa chọn nhà cung cấp cho DaBase.

Các tỷ lệ, trần và chi phí nêu trên do dự án giả định, không lấy từ hai nguồn này.
