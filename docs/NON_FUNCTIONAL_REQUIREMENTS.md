# DaBase | 04.06 – Yêu cầu phi chức năng của MVP

**Trạng thái:** Đề xuất để thiết kế và nghiệm thu. Chưa đo hiệu năng, chưa kiểm thử bảo mật hay phục hồi. Các ngưỡng dưới đây là mục tiêu nội bộ cho môi trường thử nghiệm, không phải cam kết dịch vụ.

Đọc cùng [phạm vi](MVP_SCOPE.md), [vai trò](ACTORS_AND_ROLES.md), [mô hình kinh doanh](BUSINESS_MODEL.md), [tiếp nhận thương hiệu](BRAND_ONBOARDING.md) và [40 yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md).

## 1. Cách quyết định đạt hay chưa đạt

- **Bắt buộc:** mỗi ca phải đạt. Chỉ một lần lộ dữ liệu hãng khác, bán vượt tồn hoặc ghi sai tiền cũng đủ để dừng nghiệm thu luồng liên quan. Không lấy tỷ lệ trung bình để bỏ qua sai lệch.
- **Mục tiêu đo:** ghi kết quả thực tế, cấu hình và chênh lệch. Nếu chưa đạt, tìm nguyên nhân và đo lại trên cùng điều kiện. Không hạ ngưỡng sau khi đo mà không ghi lý do.
- **Mở rộng:** đo để tìm giới hạn, không chặn bản đầu. Không dùng kết quả máy cá nhân để kết luận năng lực phục vụ khách thật.

Áp dụng theo mốc A–D của 04.05. Không đợi hệ thống gợi ý hoàn chỉnh mới kiểm thử mua hàng. Trạng thái ban đầu của từng mã là **Chưa kiểm thử**.

## 2. Bảo mật và quyền riêng tư

| Mã | Yêu cầu bắt buộc | Cách kiểm chứng |
|---|---|---|
| NFR-S01 | Backend từ chối khi thiếu quyền hoặc sai chủ sở hữu, kể cả danh sách, tổng số, tìm kiếm, chi tiết và báo cáo. | Với hai hãng và hai khách thử, kiểm tra đọc và sửa chéo. Không lộ trường dữ liệu, số liệu tổng hợp hoặc làm thay đổi bản ghi bên kia. |
| NFR-S02 | Khi đăng xuất, khóa tài khoản hoặc bàn giao hoàn tất, phiên cũ không được thực hiện yêu cầu bảo vệ tiếp theo. | Giữ hai phiên thử riêng; bàn giao và kiểm tra lại bằng phiên trước. Lời mời đã dùng hoặc hết hạn không tạo thêm quyền. |
| NFR-S03 | Không lưu mật khẩu dạng rõ. Không để khóa bí mật, mật khẩu, mã mời, cookie hay dữ liệu giao hàng đầy đủ trong Git, gói frontend, log và phản hồi lỗi. | Dùng giá trị đánh dấu giả lập; kiểm tra nơi lưu mật khẩu, tệp được theo dõi, bản build, nhật ký và phản hồi lỗi khi tắt chế độ gỡ lỗi. Không dùng bí mật thật làm bằng chứng. |
| NFR-S04 | Chỉ cấp dữ liệu cần cho công việc. Địa chỉ giao dùng cho xử lý kiện được giao, không đưa vào báo cáo nhu cầu hay sự kiện gợi ý. | Đối chiếu trường trả về cho khách, hãng, sàn và báo cáo. Xóa trường thừa ngay tại API, không chỉ ẩn trên giao diện. |
| NFR-S05 | Bảo vệ thay đổi dữ liệu theo cơ chế đăng nhập. Nếu dùng phiên cookie, kiểm tra CSRF; ngoài máy phát triển chỉ truyền phiên qua HTTPS. | Kiểm thử yêu cầu hợp lệ và yêu cầu thiếu bằng chứng cần thiết. Xác nhận yêu cầu bị từ chối không ghi dữ liệu. Ghi riêng kiểm tra HTTPS nếu chưa có môi trường triển khai. |

Liên kết: FR-A01 đến FR-A10, FR-C02, FR-C11, FR-D03. Quản trị sàn không được bỏ qua điều kiện hợp đồng hoặc tự sửa giá của hãng.

## 3. Toàn vẹn giao dịch và dữ liệu

| Mã | Yêu cầu bắt buộc | Cách kiểm chứng |
|---|---|---|
| NFR-I01 | Tồn khả dụng bằng tồn ghi nhận trừ lượng đang giữ; không âm. Giữ toàn bộ giỏ hoặc không giữ gì. | Cho hai khách cùng mua chiếc cuối trong 20 lượt độc lập. Khi cả hai yêu cầu hợp lệ và không có lỗi hạ tầng, đúng một lượt giữ thành công mỗi lần. Kiểm tra cả SKU khác trong giỏ thất bại. |
| NFR-I02 | Một ý định chốt đơn, thanh toán, hoàn hoặc đối soát chỉ gây hiệu lực một lần. Khóa chống lặp gắn với người thực hiện và loại thao tác. | Gửi cùng yêu cầu 3 lần, gồm 2 lần đồng thời. Kiểm tra số bản ghi và tổng tiền. Dùng lại khóa với nội dung khác phải báo xung đột. Hai khách dùng cùng chuỗi khóa không nhận dữ liệu của nhau. |
| NFR-I03 | Mọi khoản tiền khớp đến 1 đồng VND, sai lệch cho phép bằng 0. Không tính lại đơn cũ theo giá hoặc phí mới. | Chạy AT06, AT07 và ca hoàn từng phần ở 04.05. Tổng voucher phân bổ đúng bằng số giảm; tổng hoàn không vượt số đã thu. Tách tiền hàng khỏi phí giao và chi phí không thu hồi. |
| NFR-I04 | Lỗi giữa chừng không để lại đơn thiếu dòng, tồn bị giữ một phần hoặc ngân sách bị trừ đơn độc. | Trong bộ thử cô lập, tạo lỗi sau khi giữ SKU đầu và trước khi hoàn tất đơn. So sánh trạng thái nghiệp vụ trước và sau; nhật ký lỗi có thể được giữ riêng. |
| NFR-I05 | Quyền bán, suất ưu đãi và hạn mức phải đúng tại thời điểm quyết định, kể cả khi tác vụ nền chưa chạy. | Đặt đồng hồ thử ngay trước, đúng và ngay sau mốc kết thúc. Chạy AT03, AT04; thử cả hai giao dịch tranh ngân sách cuối. Không vượt trần hoặc tự cấp lại suất sau hoàn. |

**Ví dụ kiểm tra AT06:** sau khi hoàn toàn bộ B, khách còn trả 1.140.000 đồng tiền hàng. Cộng 60.000 đồng do sàn tài trợ phải bằng 1.104.000 đồng phải trả A cộng 96.000 đồng hoa hồng. B còn 0 đồng phải trả và 0 đồng hoa hồng. Phải kiểm tra từng hãng, không chỉ tổng toàn sàn.

## 4. Hiệu năng và khả năng mở rộng

| Mã | Phạm vi | Chỉ tiêu đề xuất |
|---|---|---|
| NFR-P01 | Mục tiêu đo – danh mục, tìm kiếm và chi tiết | p95 không quá 500 ms cho từng nhóm API đọc. |
| NFR-P02 | Mục tiêu đo – tạo đơn và xác nhận thanh toán mô phỏng | p95 không quá 1.500 ms cho từng thao tác, không tính thời gian người dùng suy nghĩ. |
| NFR-P03 | Mục tiêu đo – độ ổn định | Dưới 1% yêu cầu hợp lệ gặp lỗi ngoài dự kiến ở từng nhóm. Báo riêng lỗi máy chủ, quá thời gian và phản hồi sai nội dung. Không chấp nhận bất kỳ sai lệch giao dịch nào. |
| NFR-P04 | Mở rộng – tăng quy mô danh mục | Lặp lại phép đo với 30 hãng, 1.000 mẫu. Ghi p95, số truy vấn mỗi trang và mức dùng bộ nhớ. Kiểm tra danh mục có phân trang, không tải toàn bộ dữ liệu cho một trang. |

### Cách đo lặp lại

1. Dùng cơ sở dữ liệu thử riêng, 3 hãng, 30 mẫu, mỗi mẫu 3 SKU. Hai hãng hoạt động, hãng thứ ba chờ hiệu lực. Chốt cùng bộ dữ liệu, giá và chính sách trước mỗi lượt. Đảm bảo đủ tồn và hạn mức cho ca đo tốc độ; kiểm thử tranh chấp riêng.
2. Ghi mã commit, CPU, RAM, hệ điều hành, phiên bản phần mềm, chế độ máy chủ, mức ghi log và vị trí máy tạo tải. Ghi rõ nếu chạy trên máy phát triển. Không so sánh hai cấu hình như cùng điều kiện.
3. Chạy 10 người dùng ảo đồng thời. Mỗi người lần lượt mở danh mục, tìm kiếm, xem chi tiết, tạo đơn hai hãng và thanh toán mô phỏng; nghỉ 1 giây giữa hai yêu cầu. Dùng tài khoản và mã giao dịch riêng. Làm nóng 1 phút, đo 5 phút, lặp 3 lượt.
4. Đo từ lúc gửi đến khi nhận đủ phản hồi API, không gồm tải ảnh hoặc dựng trang. Mỗi nhóm cần ít nhất 100 mẫu thành công mỗi lượt; nếu thiếu thì kéo dài và ghi thời lượng. Đặt giới hạn chờ 10 giây; báo riêng các yêu cầu lỗi, không xóa khỏi mẫu số tỷ lệ lỗi.
5. Với n lần thành công, sắp thời gian tăng dần, lấy vị trí làm tròn lên của 0,95 × n, đếm từ 1. Đây là p95: với 100 lần, xem lần thứ 95 sau sắp xếp. Ghi từng lượt; chỉ đạt mục tiêu khi cả ba lượt đạt. Chưa đủ mẫu thì ghi chưa đủ dữ liệu.

Không dùng tốc độ của API health thay cho tốc độ tạo đơn. Không suy ra số người dùng thật từ số người dùng ảo.

## 5. Khả năng chịu lỗi và phục hồi

| Mã | Mức | Điều kiện kiểm tra |
|---|---|---|
| NFR-R01 | Bắt buộc | Khi cơ sở dữ liệu thử không khả dụng, API kiểm tra trạng thái không báo khỏe; trả 503 nếu backend còn phản hồi. Nếu không liên lạc được backend, giao diện ghi chưa xác định, không khẳng định PostgreSQL đã dừng. |
| NFR-R02 | Bắt buộc | Nếu mất phản hồi sau khi máy chủ đã xử lý thanh toán, hiển thị đang xác minh. Tra cứu bằng mã giao dịch hoặc thử lại cùng khóa. Không tạo giao dịch mới và không báo thất bại khi chưa biết kết quả. |
| NFR-R03 | Bắt buộc | Sau khi khởi động lại, xử lý được các lượt giữ đã hết hạn, giải phóng đúng một lần. Khi dịch vụ gợi ý lỗi, khách vẫn xem và đặt được sản phẩm đủ điều kiện. |
| NFR-R04 | Mục tiêu đo | Trong giai đoạn thử có dữ liệu cần giữ, đề xuất bản sao gần nhất không quá 24 giờ và phục hồi trong 60 phút. Phải thử phục hồi vào cơ sở dữ liệu riêng, kiểm tra số đơn, dòng hàng, tồn, số tiền và phiên bản dữ liệu trước khi kết luận. |

Mốc 24 giờ là lượng dữ liệu có thể mất tính theo thời gian (RPO), không phải thời gian sửa lỗi. Mốc 60 phút là thời gian khôi phục mục tiêu (RTO), tính từ lúc bắt đầu tình huống gián đoạn giả lập đến khi các kiểm tra sau phục hồi đạt. Đây chỉ là mục tiêu cho dữ liệu thử, không áp dụng cho tiền thật. Không ghi đè cơ sở dữ liệu đang làm việc. Không đưa bản sao, khóa hoặc thông tin truy cập vào Git.

## 6. Trải nghiệm và khả năng tiếp cận

| Mã | Yêu cầu bắt buộc | Cách kiểm chứng |
|---|---|---|
| NFR-U01 | Luồng mua hàng dùng được ở chiều rộng 360, 768 và 1.440 px. | Xem tên hãng dài, giá nhiều chữ số và giỏ hai hãng. Không mất nút, che tổng tiền hoặc phải cuộn ngang toàn trang. Bảng quản trị rộng được cuộn trong vùng riêng. |
| NFR-U02 | Không phụ thuộc duy nhất vào màu sắc hoặc chuột. | Đi bằng bàn phím từ chọn SKU đến xác nhận. Thấy vị trí đang chọn, nhãn trường, thông báo lỗi bằng chữ và mô tả ảnh sản phẩm có ý nghĩa. |
| NFR-U03 | Người dùng biết trạng thái và cách xử lý tiếp theo. | Thử đang tải, không có dữ liệu, mất kết nối, thay đổi giá và hết hàng. Giữ dữ liệu hợp lệ, chỉ rõ dòng có vấn đề và yêu cầu xác nhận lại nếu tổng tiền đổi. |

Các bài kiểm tra trên không phải chứng nhận tuân thủ một tiêu chuẩn tiếp cận. Với MVP, hiển thị rõ đơn vị VND và giờ Việt Nam; kiểm tra đơn phát sinh sát nửa đêm không hiển thị sai ngày.

## 7. Khả năng vận hành và bảo trì

| Mã | Yêu cầu bắt buộc | Bằng chứng |
|---|---|---|
| NFR-O01 | Truy vết được một đơn từ yêu cầu đến thanh toán, đơn con, hoàn và đối soát bằng mã liên kết. | Từ mã đơn AT06 tìm được giao dịch gốc và điều chỉnh của B; không cần tìm bằng số điện thoại hoặc địa chỉ khách. |
| NFR-O02 | Mỗi thay đổi quan trọng có người hoặc tác vụ thực hiện, thời gian, đối tượng và lý do. | Kiểm tra lịch sử bàn giao, mức phí, tạm dừng và hoàn tiền. Tài khoản vận hành thông thường không sửa hoặc xóa lịch sử. |
| NFR-O03 | Thiết lập lại được môi trường từ mã nguồn và cấu hình mẫu, không phụ thuộc bí mật hoặc đường dẫn máy cá nhân trong mã. | Dựng bản thử sạch theo [SETUP](SETUP.md), chạy kiểm tra Django, build và lint frontend, kiểm tra kết nối. Ghi riêng các bước cấu hình libpq và Rollup nếu có. |
| NFR-O04 | Thay đổi logic tiền, tồn, quyền và chống lặp phải có kiểm thử hồi quy. | Chạy lại ca liên quan trên PostgreSQL thử trước khi gộp thay đổi. Lưu mã commit, dữ liệu đầu vào, kết quả mong đợi, thực tế và bằng chứng đã ẩn thông tin nhạy cảm. |

## 8. Phiếu nghiệm thu mẫu

| Mã | Môi trường / commit | Dữ liệu và thao tác | Mong đợi | Thực tế | Kết luận |
|---|---|---|---|---|---|
| NFR-I01 | Chưa ghi | 2 khách, 1 SKU cuối, 20 lượt | Không âm tồn, không bán trùng | Chưa đo | Chưa kiểm thử |
| NFR-P02 | Chưa ghi | 10 người dùng ảo, 3 lượt | p95 từng thao tác ≤ 1.500 ms | Chưa đo | Chưa kiểm thử |
| NFR-R04 | Chưa ghi | Khôi phục bản sao vào DB riêng | RPO ≤ 24 giờ, RTO ≤ 60 phút, số liệu khớp | Chưa đo | Chưa kiểm thử |

Ghi mỗi mã một dòng trong biên bản thực tế. Nếu chưa có chức năng hoặc môi trường phù hợp, ghi rõ phần còn thiếu; không đánh dấu đạt dựa trên bản thiết kế. Trước khi dùng dữ liệu khách hoặc tiền thật, phải đánh giá lại tải, bảo mật, lưu giữ dữ liệu, sao lưu và phục hồi theo rủi ro thực tế.
