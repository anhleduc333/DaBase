# DaBase | 04.05 – Đặc tả yêu cầu chức năng MVP

**Trạng thái:** Đề xuất triển khai. Các kết quả bên dưới là tiêu chí cần đạt, không phải kết quả kiểm thử đã chạy.

Căn cứ: [04.01 Phạm vi](MVP_SCOPE.md) · [04.02 Vai trò](ACTORS_AND_ROLES.md) · [04.03 Mô hình kinh doanh](BUSINESS_MODEL.md) · [04.04 Tiếp nhận thương hiệu](BRAND_ONBOARDING.md).

## 1. Mục tiêu và cách đọc

Khách mua hàng của hai thương hiệu trong một lần thanh toán, theo dõi từng phần và trả một món mà không làm sai tiền, tồn kho hoặc quyền lợi của bên còn lại. Sàn phải giải thích được từng số tiền từ dữ liệu đơn gốc.

Mỗi mã FR xác định một yêu cầu để liên kết với phân quyền, màn hình, API và ca kiểm thử sau này. A–C là luồng cần trình diễn trước. D vẫn thuộc MVP nhưng không chặn việc nghiệm thu A–C. Mọi thao tác đều được kiểm tra tại backend, kể cả khi gọi trực tiếp không qua giao diện.

| Giao diện | Người dùng | Công việc chính |
|---|---|---|
| Storefront | Khách truy cập, khách hàng | Tìm sản phẩm, mua, theo dõi, yêu cầu hỗ trợ |
| Brand Center | Quản trị hãng | Quản lý sản phẩm, tồn, phần đơn của hãng và đối soát |
| Administration | Quản trị DaBase | Xác minh, quản lý hợp đồng, kiểm soát quyền bán và giải quyết ngoại lệ |

Dùng dữ liệu thử tại Việt Nam, giao diện tiếng Việt, tính tiền bằng VND nguyên. Hồ sơ ký, thanh toán, vận chuyển, hoàn và chuyển tiền bên ngoài được mô phỏng. Việc phân quyền, lưu đơn, giữ tồn, tính phí, ghi nhận hoàn và đối soát phải thực hiện trên cơ sở dữ liệu. Không dùng thông báo thành công để thay thế cập nhật dữ liệu.

## 2. Mốc A – Tài khoản và quyền bán

| Mã | Tác nhân và chức năng | Kết quả có thể kiểm tra |
|---|---|---|
| FR-A01 | Khách tự đăng ký | Chỉ tạo tài khoản mua sắm. Gửi thêm trường xin quyền quản trị không cấp được quyền. |
| FR-A02 | Người dùng đăng nhập, đăng xuất | Vào đúng phạm vi được cấp. Phiên đã đăng xuất hoặc bị thu hồi không tiếp tục thao tác được. Tài khoản quản trị không dùng để mua hàng. |
| FR-A03 | Khách hàng sửa hồ sơ và địa chỉ | Chỉ đọc, sửa dữ liệu của mình. Đổi địa chỉ mặc định không thay địa chỉ đã chốt trên đơn cũ. |
| FR-A04 | Sàn lập và xác minh hồ sơ hãng | Ghi căn cứ, người duyệt và kết quả. Hồ sơ thiếu được trả bổ sung; đại lý, nhà phân phối và cá nhân bán lại bị từ chối. |
| FR-A05 | Sàn ghi hợp đồng trực tiếp | Lưu bản ký, hãng, thị trường, nhóm hàng, thời hạn và phiên bản phí. Không chấp nhận khoảng hiệu lực chồng lấn trong cùng phạm vi. |
| FR-A06 | Sàn mời người do hãng chỉ định | Chỉ mời sau khi xác minh và hợp đồng có hiệu lực. Lời mời đúng người, một lần, có hạn; kiểm tra lại khi chấp nhận. |
| FR-A07 | Sàn bàn giao quyền quản trị | Mỗi hãng tối đa một quản trị viên hoạt động; mỗi quản trị viên hãng chỉ phụ trách một hãng. Người cũ mất quyền và phiên cũ hết tác dụng ngay khi bàn giao. |
| FR-A08 | Hãng chuẩn bị, sàn mở gian hàng | Cho phép soạn và xem trước khi chưa công khai. Chỉ mở sau khi đạt điều kiện 04.04, gồm ít nhất một SKU hợp lệ. Ghi ngày mở đầu tiên đúng một lần. |
| FR-A09 | Sàn tạm dừng, mở lại hoặc đóng | Ghi lý do theo phạm vi. Hết hợp đồng chặn bán ngay cả khi tác vụ nền chưa chạy. Gia hạn không xóa lý do đình chỉ khác hoặc đặt lại ưu đãi. |
| FR-A10 | Sàn tra cứu lịch sử quyết định | Tra được người thực hiện, thời điểm, đối tượng, thay đổi và lý do. Không hiển thị mật khẩu hoặc mã mời nguyên văn. |

**Thứ tự triển khai:** để thử A trước giao diện danh mục, dùng một SKU mẫu hợp lệ. Không bỏ kiểm tra SKU khi mở gian hàng. Sau khi hoàn thành B, chạy lại bằng sản phẩm do hãng tự tạo.

## 3. Mốc B – Từ danh mục đến thanh toán

SKU là một biến thể bán được, ví dụ áo đen cỡ M. Cùng mẫu áo nhưng khác màu hoặc cỡ có thể có tồn kho khác nhau.

| Mã | Tác nhân và chức năng | Kết quả có thể kiểm tra |
|---|---|---|
| FR-B01 | Hãng tạo và sửa sản phẩm | Nhập tên, danh mục, mô tả, ảnh, thuộc tính, bảng cỡ nếu có và trạng thái công khai. Không được đổi chủ sở hữu bằng dữ liệu gửi lên. |
| FR-B02 | Hãng quản lý SKU | Phân biệt biến thể theo mã, màu, cỡ phù hợp; lưu giá và tồn riêng. Từ chối mã trùng trong hãng, giá bán không dương hoặc tồn thấp hơn lượng đang giữ. |
| FR-B03 | Hãng đăng bán, sàn kiểm soát | Sản phẩm nháp, bị ẩn hoặc ngoài phạm vi không xuất hiện trên kênh bán. Sàn có thể ẩn có lý do, không sửa giá thay hãng. |
| FR-B04 | Khách duyệt và tìm kiếm | Tìm theo tên, lọc theo hãng, danh mục, cỡ, màu, khoảng giá. Khi lọc đồng thời, các điều kiện biến thể phải khớp trên cùng SKU; không ghép màu của SKU này với cỡ của SKU khác. |
| FR-B05 | Khách xem chi tiết | Biết rõ hãng bán, giá và trạng thái còn hàng của biến thể đã chọn. Không thêm SKU hết hàng; xem được hướng dẫn chọn cỡ nếu có. |
| FR-B06 | Khách quản lý giỏ nhiều hãng | Thêm, đổi số lượng, xóa và xem tạm tính theo hãng. Giỏ tạm không giữ tồn. Yêu cầu đăng nhập trước khi đặt; giữ lại lựa chọn và báo các dòng cần kiểm tra lại. |
| FR-B07 | Khách xác nhận giao hàng | Chọn địa chỉ được hỗ trợ; thấy từng hãng, tiền hàng sau giảm của hãng, voucher sàn, phí giao từng kiện và tổng phải trả trước khi xác nhận. |
| FR-B08 | Hệ thống kiểm tra lại giỏ | Đọc lại quyền bán, giá, ưu đãi và tồn từ máy chủ. Nếu một dòng sai, nêu rõ dòng và thay đổi; không tự bỏ món hoặc thu số tiền khác khi chưa được khách xác nhận. |
| FR-B09 | Hệ thống giữ tồn và tách đơn | Một lần chốt tạo một đơn tổng, mỗi hãng một đơn con và các dòng SKU tương ứng. Giữ đủ toàn giỏ hoặc không giữ gì. Gửi lặp cùng yêu cầu không nhân đôi đơn. |
| FR-B10 | Hệ thống áp dụng phí | Theo 04.03: mặc định 8%; ưu đãi 6% dừng ở mốc sớm nhất trong 60 ngày, 50 đơn con thanh toán thành công, 3.000.000 đồng phí giảm mỗi hãng. Giữ suất và ngân sách khi chốt; chỉ giảm phần còn lại nếu chạm trần. |
| FR-B11 | Hệ thống phân bổ voucher | Kiểm tra nguồn tài trợ, hạn dùng, ngân sách và điều kiện cộng dồn. Chia theo giá trị dòng đủ điều kiện, xử lý đồng lẻ theo phần dư lớn nhất rồi mã dòng. Tổng phân bổ bằng số tiền giảm thực tế. |
| FR-B12 | Hệ thống lưu điều kiện giao dịch | Lưu hãng, SKU, số lượng, giá, giảm giá, hợp đồng, chính sách, cơ sở phí, phí thực tế và voucher từng dòng. Không dùng giá hiện tại để tính lại đơn đã trả tiền. |
| FR-B13 | Khách thanh toán mô phỏng | Kiểm tra lại điều kiện trước khi xác nhận. Thành công ghi một giao dịch chung, chuyển lượng giữ thành lượng đã bán, ghi nhận suất đã dùng và chuyển từng đơn con sang chờ xử lý. |
| FR-B14 | Hệ thống xử lý lỗi hoặc hết hạn | Giải phóng tồn, suất và ngân sách đúng một lần. Không giao hàng nếu thanh toán thất bại. Phản hồi thành công đến sau khi hết hạn không tự khôi phục đơn; ghi ngoại lệ để sàn kiểm tra. |

**Quy tắc nhất quán:** tồn khả dụng = tồn thực tế ghi nhận − lượng đang giữ. Khi bán thành công, cùng giảm tồn thực tế và lượng giữ, không trừ hai lần vào tồn khả dụng. Khóa yêu cầu dùng lại với nội dung khác phải báo xung đột thay vì ghi đè lần trước.

## 4. Mốc C – Giao hàng, trả hàng và đối soát

| Mã | Tác nhân và chức năng | Kết quả có thể kiểm tra |
|---|---|---|
| FR-C01 | Khách theo dõi đơn | Xem đơn tổng, từng hãng, các kiện và trạng thái riêng. A giao xong nhưng B đang vận chuyển thì không báo toàn đơn đã giao. |
| FR-C02 | Hãng xử lý đơn con | Chỉ thấy dòng thuộc hãng và thông tin cần để giao. Xác nhận, đóng gói, bàn giao; ghi mã kiện. Không giao vượt số lượng đã thanh toán hoặc lặp số lượng giữa các kiện. |
| FR-C03 | Hệ thống mô phỏng giao hàng | Ghi thời điểm và kết quả từng kiện. Giao thất bại không tự thành đã giao; chuyển xử lý giao lại hoặc hoàn về, giữ lịch sử. |
| FR-C04 | Khách yêu cầu hủy | Trước thanh toán, hủy lần chốt chung và nhả phần giữ. Sau thanh toán, đề xuất chỉ cho yêu cầu hủy phần chưa bàn giao; khi được duyệt hoàn đúng phần đó và phục hồi tồn một lần nếu còn bán được. |
| FR-C05 | Khách yêu cầu trả hàng | Chọn dòng, số lượng và lý do. Kiểm tra hạn trả từ thời điểm giao phần tương ứng; không nhận vượt số đã giao trừ phần đã trả hoặc đang xử lý. Ngoại lệ chuyển sàn. |
| FR-C06 | Hãng kiểm tra hàng trả | Ghi số lượng nhận, kết quả và căn cứ. Chỉ cộng lại tồn bán được sau kiểm tra đạt; hàng lỗi phải được tách riêng. |
| FR-C07 | Khách khiếu nại, sàn xử lý | Liên kết hồ sơ với hãng, đơn, SKU và bằng chứng. Cho phép chặn bán theo phạm vi, ghi phản hồi và kết luận. Nếu hãng mất quyền, sàn tiếp quản việc còn tồn. |
| FR-C08 | Hệ thống hoàn tiền mô phỏng | Hoàn đúng phần khách thực trả theo phân bổ gốc, không vượt tiền đã thu. Gửi lại cùng sự kiện không hoàn lần hai. Tách trạng thái duyệt trả khỏi trạng thái hoàn thành công. |
| FR-C09 | Hệ thống điều chỉnh phí và tiền hãng | Đảo phần hoa hồng và khoản phải trả theo dòng được hoàn. Không thay đổi hãng khác, không tái cấp suất đã dùng. Nếu đã chuyển tiền thì ghi điều chỉnh tham chiếu bản gốc. |
| FR-C10 | Sàn lập kỳ đối soát | Chỉ đưa phần đã qua hạn trả, không còn yêu cầu mở hoặc tranh chấp liên quan vào kỳ. Không đưa cùng khoản vào hai kỳ. Ghi riêng kết quả chuyển tiền mô phỏng. |
| FR-C11 | Hãng xem báo cáo | Đối chiếu từng đơn con với tiền hàng, phí, ưu đãi, hoàn, điều chỉnh và số dự kiến nhận. Chỉ thấy dữ liệu hãng mình, kể cả khi biết mã đơn hãng khác. |
| FR-C12 | Sàn xem hiệu quả | Tách giá trị hàng bán khỏi hoa hồng và lãi đóng góp. Tính phí thanh toán theo giao dịch, chi phí giao theo kiện, giữ chi phí không thu hồi. So sánh đơn một hãng và nhiều hãng. |

**Trả một phần số lượng:** đề xuất chia các khoản tiền nguyên đến từng đơn vị ngay khi chốt, phân đồng dư theo thứ tự cố định và lưu kết quả. Mỗi lần hoàn dùng các đơn vị chưa hoàn. Ví dụ, 3 sản phẩm giống nhau tổng giá 300.000 đồng, voucher 10.000 đồng chia 3.334, 3.333 và 3.333 đồng. Ba lần hoàn lần lượt 96.666, 96.667 và 96.667 đồng, tổng đúng 290.000 đồng. Không làm tròn lại độc lập mỗi lần.

**Tách trạng thái:** thanh toán, giao từng kiện, trả hàng, hoàn tiền và đối soát là các tiến trình riêng. Hoàn tiền thành công không chứng minh hàng trả đủ điều kiện nhập kho. Khi hoàn tiền lỗi, giữ hồ sơ mở để thử lại, không ghi nhận đã hoàn.

## 5. Mốc D – Khám phá và đo lường

| Mã | Chức năng | Kết quả có thể kiểm tra |
|---|---|---|
| FR-D01 | Gợi ý tương tự | Xếp theo thuộc tính như danh mục, màu và khoảng giá. Loại chính sản phẩm đang xem, sản phẩm ẩn, hết tồn hoặc hãng không được bán. |
| FR-D02 | Gợi ý dự phòng | Khi thiếu thuộc tính, bổ sung sản phẩm phổ biến đủ điều kiện, không lặp. Nếu không có ứng viên, ẩn khối gợi ý. |
| FR-D03 | Ghi nhận tương tác | Phân biệt lượt hiển thị và lượt chọn, lưu vị trí và nguồn gợi ý. Không chia cho 0 khi chưa có lượt hiển thị. Phân biệt dữ liệu mô phỏng và dữ liệu thực. |
| FR-D04 | Báo cáo nhu cầu | Hãng xem lượt xem, lựa chọn, hết cỡ và lý do trả theo SKU của mình. Sàn phân biệt mua lần đầu tại hãng trên DaBase với khách mới của toàn thương hiệu. |

Chưa yêu cầu mô hình học máy cá nhân hóa. Chỉ số trên dữ liệu giả lập dùng để kiểm tra logic, không chứng minh doanh thu tăng nhờ gợi ý.

## 6. Bộ ca nghiệm thu xuyên suốt

Dùng ba hãng giả lập: A và B hoạt động, C đã ký nhưng chưa đến hạn. Chuẩn bị 30 mẫu sản phẩm, có mẫu nhiều màu và cỡ. Các ca độc lập, đặt lại dữ liệu trước mỗi ca. Trừ khi nêu khác, không tính phí giao khách trả hoặc thuế trong ví dụ.

| Ca | Thao tác | Kết quả bắt buộc | Liên kết |
|---|---|---|---|
| AT01 | Sàn cố mở C; quản trị A gọi trực tiếp đơn B | C không được bán; A không đọc hay sửa được dữ liệu B | FR-A05, FR-A08, FR-C02 |
| AT02 | Hai khách cùng chốt SKU chỉ còn một chiếc | Tối đa một lần giữ thành công; tồn khả dụng không âm | FR-B09 |
| AT03 | Hợp đồng B hết hạn khi giỏ A+B đang chờ trả tiền | Không thu tiền chung, giải phóng phần giữ cả hai; khách tự xác nhận lại giỏ | FR-A09, FR-B13, FR-B14 |
| AT04 | Hai đơn tranh suất ưu đãi cuối, mỗi đơn 200.000 đồng, trần còn 1.000 đồng | Tối đa một đơn được giảm 1.000 đồng, phí 15.000 đồng; đơn còn lại phí 16.000 đồng nếu cả hai thành công | FR-B10 |
| AT05 | Gửi lại yêu cầu tạo đơn và thông báo thanh toán thành công | Một đơn tổng, một giao dịch chung; không trừ tồn hai lần | FR-B09, FR-B13 |
| AT06 | Mua A+B rồi hoàn toàn bộ B như bảng dưới | A không đổi, B về 0, khách nhận lại 760.000 đồng | FR-B11, FR-C08, FR-C09 |
| AT07 | Đã đối soát, sàn duyệt ngoại lệ hoàn; gửi lặp cùng sự kiện | Một lần hoàn, một điều chỉnh; kỳ cũ không bị sửa | FR-C08, FR-C09, FR-C10 |
| AT08 | Hàng trả không đạt kiểm tra nhưng sàn duyệt hoàn do lỗi hàng | Hoàn theo quyết định, không nhập lại tồn bán được | FR-C06, FR-C07, FR-C08 |
| AT09 | Toàn bộ ứng viên gợi ý hết hàng hoặc bị chặn | Không đưa sản phẩm bị loại trở lại ở danh sách dự phòng | FR-D01, FR-D02 |

### Chi tiết AT06 – Đơn hai hãng, mức phí tiêu chuẩn 8%

| Khoản tiền (VND) | A | B | Tổng trước hoàn | Tổng còn lại sau hoàn B |
|---|---:|---:|---:|---:|
| Giá sau giảm của hãng | 1.200.000 | 800.000 | 2.000.000 | 1.200.000 |
| Voucher sàn phân bổ | 60.000 | 40.000 | 100.000 | 60.000 |
| Tiền hàng khách thực trả | 1.140.000 | 760.000 | 1.900.000 | 1.140.000 |
| Hoa hồng | 96.000 | 64.000 | 160.000 | 96.000 |
| Phải trả hãng | 1.104.000 | 736.000 | 1.840.000 | 1.104.000 |

Kiểm tra sau hoàn: 1.140.000 đồng khách còn trả + 60.000 đồng sàn tài trợ = 1.104.000 đồng phải trả A + 96.000 đồng hoa hồng. Không coi phần chênh lệch là lợi nhuận ròng.

## 7. Giới hạn và quyết định cần chốt trước khi lập trình

- Đề xuất cho MVP: một lần thanh toán chung, một đơn con mỗi hãng, hỗ trợ nhiều kiện. Không tự thanh toán một phần giỏ khi điều kiện thay đổi.
- Cần cấu hình và kiểm thử riêng thời gian giữ hàng, thời hạn trả hàng, điều kiện hủy sau thanh toán, bên chịu phí giao và phí gửi trả. Chưa mặc định các mức này thành cam kết với khách.
- Chưa đưa vào luồng A–C: đánh giá, bộ sưu tập, nhập CSV, nhiều quản trị viên cùng hãng, đa tiền tệ thực, thanh toán thật và giao quốc tế.
- Khi nghiệm thu, lưu bằng chứng cho từng FR: dữ liệu đầu vào, thao tác, kết quả thực tế và trạng thái đạt/chưa đạt. Chín ca xuyên suốt không thay thế toàn bộ kiểm thử từng chức năng.
