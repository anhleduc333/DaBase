# 04.14 · Trợ lý thời trang DaBase

**Mục tiêu demo:** từ một câu tiếng Việt đến một bộ đồ có thật trong danh mục, còn bán, đúng cỡ được yêu cầu và không vượt ngân sách. Người dùng tự quyết định mua. Không cần API trả phí, GPU, dịch vụ vector hay tải mô hình lớn.

## Hai bài toán khác nhau

1. Trên trang chi tiết, tìm sản phẩm thay thế theo [ERD Discovery](ERD_DISCOVERY_AI.md). Điểm tối đa 100: danh mục 50, màu 20, khoảng giá 30. Không coi điểm là xác suất vừa người.
2. Khi phối đồ, chọn các nhóm bổ sung nhau, ví dụ áo và quần. Không lấy hai áo tương tự rồi gọi là một bộ. Chỉ dùng các nhóm có trong dữ liệu. Chấm điểm tương đồng không thay cho kiểm tra khả năng phối.

## Thành phần và quyền

| Thành phần | Đầu vào → đầu ra | Giới hạn |
|---|---|---|
| Phân tích câu | Từ điển tiếng Việt, số tiền, từ khóa → mục đích, nhóm, màu, size từng nhóm, ngân sách | Không đoán số đo; hỏi khi mơ hồ |
| Tìm SKU | Bộ lọc → SKU được phép bán, tồn khả dụng, giá công khai | Dùng cùng dịch vụ với Catalog, Pricing, Inventory |
| Đối chiếu cỡ | Cỡ người dùng chọn hoặc bảng cỡ hãng → các lựa chọn có căn cứ | Phân biệt BODY (cơ thể) và ITEM (quần áo); không so trực tiếp hai loại |
| Ghép bộ | Các nhóm bắt buộc → tổ hợp phù hợp | Tính tổng bằng số nguyên, không trừ voucher chưa áp dụng |
| Trình bày | ID đã kiểm tra → thẻ sản phẩm, lý do, tổng tạm tính | Không được tạo sản phẩm, tự sửa giỏ, đặt đơn hay thanh toán |

## Luồng thực thi

1. Nhận [yêu cầu](API_DISCOVERY_AI.md). Chuẩn hóa “800k” thành 800000 và “1,2 triệu” thành 1200000. Phân biệt “dưới” với “tối đa”. Không hiểu đơn vị thì hỏi lại. Không suy cỡ quần từ cỡ áo.
2. Nếu thiếu thông tin thiết yếu, trả mode=clarify và một câu hỏi. React giữ lựa chọn trong bộ nhớ phiên giao diện và gửi lại tiêu chí đã xác nhận mỗi lượt. Không lưu hội thoại dài hạn.
3. Tìm từng nhóm. Lọc quyền bán, cỡ và ngân sách trước xếp hạng. Không nới điều kiện cứng. Với hai nhóm, luôn thử cặp rẻ nhất hợp lệ trước khi giới hạn số ứng viên. Xếp hạng các cặp khả thi theo sở thích, sau đó giá tăng dần rồi ID ổn định. Không tuyên bố tối ưu toàn danh mục nếu chỉ duyệt tập rút gọn.
4. Đọc lại giá và tồn trước khi trả. Nếu không có bộ đủ điều kiện, trả mode=no_match, nêu nhóm thiếu và hỏi có muốn thay đổi điều kiện không. Không âm thầm tăng ngân sách. Tổng là tiền hàng, chưa gồm giao hàng.
5. Khi chọn thẻ, mở đúng biến thể. Thêm vào giỏ là thao tác riêng do người mua thực hiện. Checkout kiểm tra lại giá và tồn độc lập.

## Kịch bản trình diễn

“Phối áo đen M với quần L tối đa 800k”. Dữ liệu giả lập: áo A 350.000, quần B 420.000, quần C 490.000. Trả A+B = 770.000, còn 30.000 so với giới hạn tiền hàng. Loại A+C dù điểm phong cách cao hơn. Nếu B hết hàng, không tự thay bằng C. Nếu khách chỉ hỏi “phối cho anh dưới 800k”, hỏi khách muốn những món nào.

## Đánh giá và giới hạn

- Bộ thử gồm: câu đủ thông tin, thiếu cỡ, thiếu nhóm, hai đơn vị tiền, giá đúng cận, hết hàng giữa hai lượt, khác màu cùng SKU yêu cầu, hãng bị khóa và danh mục rỗng. Lưu đầu vào giả lập, ID mong đợi, kết quả thực tế và nguyên nhân sai.
- Tiêu chí chặn phát hành: không bịa SKU, không vượt giới hạn, không lộ hàng bị chặn, không phát sinh lệnh ghi mua hàng. Theo dõi riêng tỷ lệ có kết quả, độ phù hợp do người chấm và thời gian phản hồi; chưa có số thực nghiệm.
- Chỉ ghi sự kiện tối thiểu được phép. Không ghi câu chat, ảnh, số đo, địa chỉ hoặc mã phiên vào dữ liệu phân tích. Nội dung sản phẩm là dữ liệu, không phải chỉ dẫn để gọi công cụ.
- Bản cơ sở là bộ tư vấn theo luật, không phải mô hình ngôn ngữ đã huấn luyện. Nếu đồ án yêu cầu thành phần học máy, bổ sung xếp hạng TF-IDF/cosine trên mô tả danh mục, so sánh với baseline theo luật trên cùng tập truy vấn gán nhãn. Không đánh đồng gợi ý phối đồ với mặc thử bằng ảnh.
