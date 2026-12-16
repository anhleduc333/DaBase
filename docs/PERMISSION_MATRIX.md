# DaBase | 04.07 – Ma trận phân quyền MVP

**Trạng thái:** Thiết kế đề xuất, chưa phải quyền đã cấu hình trong Django. Mỗi dòng tương ứng một mã trong [04.05 – Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md). Các thao tác thuộc cùng một dòng không mặc nhiên được cấp cùng nhau.

Căn cứ: [Phạm vi](MVP_SCOPE.md) · [Vai trò](ACTORS_AND_ROLES.md) · [Mô hình kinh doanh](BUSINESS_MODEL.md) · [Vòng đời gian hàng](BRAND_ONBOARDING.md) · [Yêu cầu phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md).

## 1. Cách đọc và ra quyết định

- **Khách:** người chưa đăng nhập. **Khách hàng:** tài khoản mua sắm. **Hãng:** quản trị viên được phân công cho một thương hiệu. **Sàn:** quản trị viên nội bộ được cấp đúng nghiệp vụ, không mặc định là siêu quản trị.
- **—** là không cấp. **Công khai** chỉ gồm thông tin được phép hiển thị trên trang mua sắm. **Của mình** là dữ liệu của chủ tài khoản. **Hãng mình** là dữ liệu thuộc phân công còn hiệu lực. **Theo vụ việc** là quyền giới hạn ở hồ sơ được giao, không cho xem toàn bộ lịch sử khách.
- **Hệ thống** là phần xử lý tự động của backend hoặc tác vụ mô phỏng, không phải tài khoản có thể đăng nhập. Người yêu cầu không được tự đặt kết quả. Ví dụ, khách được yêu cầu thanh toán nhưng không được tự ghi trạng thái đã thu tiền.
- Các cột chỉ nêu quyền tối đa. Mỗi lần xử lý phải kiểm tra đồng thời: danh tính hoặc quyền công khai, quyền thao tác, phạm vi bản ghi, trường được phép và trạng thái nghiệp vụ. Thiếu một điều kiện thì từ chối. Không suy quyền từ đường dẫn giao diện, mã hãng trong yêu cầu hoặc việc biết mã đối tượng.

**Ví dụ:** khách mua cả A và B. Hãng A được xem đơn con A và địa chỉ giao kiện A khi cần giao hàng. A không được xem đơn tổng, phần B hay sổ địa chỉ của khách. A vẫn xem được trang giới thiệu công khai của B như mọi khách khác.

## 2. Mốc A – Tài khoản và quyền bán

| Mã | Thao tác | Khách | Khách hàng | Hãng | Sàn | Hệ thống |
|---|---|---|---|---|---|---|
| FR-A01 | Đăng ký mua sắm | Tạo tài khoản khách hàng | — | — | — | Chỉ cấp quyền mua sắm |
| FR-A02 | Đăng nhập, đăng xuất | Gửi thông tin đăng nhập | Phiên của mình | Phiên của mình | Phiên của mình | Xác thực, tạo và thu hồi phiên |
| FR-A03 | Hồ sơ và địa chỉ mua sắm | — | Xem, thêm, sửa, xóa địa chỉ của mình; sửa hồ sơ | — | — | Giữ nguyên địa chỉ đã chốt trên đơn |
| FR-A04 | Hồ sơ xác minh hãng | — | — | — | Lập, thẩm tra, yêu cầu bổ sung, quyết định | Lưu căn cứ và kết quả |
| FR-A05 | Hợp đồng, phí và phạm vi | — | — | Xem điều khoản hãng mình | Ghi nhận bản ký và phiên bản mới | Kiểm tra thời hạn và phạm vi trùng |
| FR-A06 | Mời quản trị hãng | Chỉ nhận lời mời đích danh hợp lệ | — | — | Xác minh người được chỉ định, gửi hoặc thu hồi lời mời | Kiểm tra một lần, đúng người và còn hạn |
| FR-A07 | Bàn giao quyền | — | — | Không tự chuyển quyền | Xác nhận và thực hiện bàn giao | Thu hồi phiên cũ và chuyển quyền cùng giao dịch |
| FR-A08 | Chuẩn bị và mở gian hàng | — | — | Soạn, xem trước, gửi duyệt hãng mình | Duyệt mở khi đủ điều kiện | Kiểm tra điều kiện, ghi lần mở đầu tiên |
| FR-A09 | Dừng, mở lại, đóng gian hàng | — | — | Xem lý do liên quan hãng mình | Quyết định có lý do | Chặn khi hết hạn, giữ các lý do chưa giải quyết |
| FR-A10 | Nhật ký quyết định | — | — | — | Tra cứu theo quyền, không sửa hoặc xóa | Ghi sự kiện và đối tượng |

Khi nhận lời mời, người chưa đăng nhập phải chứng minh đúng danh tính được mời. Không biến tài khoản mua hàng thành tài khoản quản trị. Việc hãng chỉ định nhân sự trong MVP diễn ra qua kênh đã xác minh, không cấp quyền tự tạo nhân viên trên website.

## 3. Mốc B – Danh mục, giỏ và thanh toán

| Mã | Thao tác | Khách | Khách hàng | Hãng | Sàn | Hệ thống |
|---|---|---|---|---|---|---|
| FR-B01 | Soạn và sửa sản phẩm | — | — | Hãng mình khi được phép | — | Gắn đúng hãng, không cho đổi chủ |
| FR-B02 | Sửa giá, SKU và tồn | — | — | Hãng mình khi được phép | — | Kiểm tra biến thể và lượng đang giữ |
| FR-B03 | Công khai hoặc ẩn sản phẩm | — | — | Đăng hoặc tự ẩn hàng của hãng mình | Chặn hoặc gỡ chặn có lý do | Không cho hãng gỡ lệnh chặn của sàn |
| FR-B04 | Duyệt, tìm, lọc | Công khai | Công khai | Công khai | Công khai | Lọc trước khi đếm và phân trang |
| FR-B05 | Xem chi tiết và chọn SKU | Công khai | Công khai | Công khai | Công khai | Không lộ dữ liệu tồn nội bộ của hãng khác |
| FR-B06 | Thêm, sửa, xóa dòng giỏ | Giỏ tạm của phiên | Giỏ của mình | — | — | Không giữ tồn khi thêm giỏ |
| FR-B07 | Chọn địa chỉ và xem tổng phí | — | Giỏ và địa chỉ của mình | — | — | Tính phí theo kiện |
| FR-B08 | Xác nhận lại giỏ | — | Chấp nhận thay đổi của giỏ mình | — | — | Kiểm tra quyền bán, giá, tồn và ưu đãi |
| FR-B09 | Chốt đơn, giữ tồn, tách đơn | — | Gửi yêu cầu cho giỏ mình | — | — | Tạo đơn tổng và đơn con, giữ đủ hoặc không giữ |
| FR-B10 | Tính hoa hồng và ưu đãi hãng | — | — | Xem phí của hãng mình | Xem theo quyền tài chính | Tính theo phiên bản đã duyệt, giữ hạn mức |
| FR-B11 | Voucher sàn | — | Chọn mã đủ điều kiện | Xem phần liên quan đơn con | Cấu hình chương trình và ngân sách theo quyền | Kiểm tra điều kiện và phân bổ |
| FR-B12 | Dữ liệu đã chốt | — | Xem phần mua của mình | Xem phần của hãng mình | Tra cứu theo nhiệm vụ | Ghi giá và phí gốc, không sửa hồi tố |
| FR-B13 | Thanh toán mô phỏng | — | Khởi tạo cho đơn của mình, xem kết quả | Xem trạng thái phục vụ giao hàng | Tra cứu theo vụ việc | Xác nhận kết quả, ghi nhận một lần |
| FR-B14 | Lỗi hoặc hết hạn thanh toán | — | Xem tình trạng đơn của mình | — | Xem ngoại lệ được giao | Giải phóng phần giữ, chặn ghi nhận muộn |

**Phân biệt ba quyền:** hãng quyết định giá bán; sàn ghi nhận chính sách phí theo hợp đồng; hệ thống tính số tiền áp dụng. Không bên nào được sửa trực tiếp tổng tiền của đơn đã thanh toán.

## 4. Mốc C – Giao hàng, trả hàng và tài chính

| Mã | Thao tác | Khách | Khách hàng | Hãng | Sàn | Hệ thống |
|---|---|---|---|---|---|---|
| FR-C01 | Tra cứu đơn và kiện | — | Đơn của mình, gồm các đơn con | Chỉ đơn con của hãng mình | Theo vụ việc | Tổng hợp trạng thái từ từng kiện |
| FR-C02 | Xác nhận, đóng gói, bàn giao | — | — | Đơn con được giao | Điều phối ngoại lệ, không giả danh hãng | Kiểm tra đã thanh toán và số lượng |
| FR-C03 | Kết quả giao hàng | — | Xem kiện của mình | Xem kiện hãng mình | Tra cứu, xử lý ngoại lệ | Ghi kết quả giao mô phỏng từng kiện |
| FR-C04 | Hủy đơn | — | Yêu cầu hủy phần đủ điều kiện | Phản hồi tình trạng bàn giao | Xử lý ngoại lệ có lý do | Kiểm tra trạng thái, nhả giữ hoặc xử lý hoàn |
| FR-C05 | Yêu cầu trả hàng | — | Gửi và theo dõi dòng của mình | Xem, phản hồi phần hãng mình | Xem xét ngoại lệ | Giới hạn theo lượng đã giao và hạn trả |
| FR-C06 | Kiểm tra hàng trả | — | Xem kết quả liên quan | Ghi nhận kết quả kiểm tra của hãng mình | Xem căn cứ theo vụ việc | Chỉ nhập lại hàng đạt, đúng một lần |
| FR-C07 | Khiếu nại và nguồn gốc | — | Gửi bằng chứng và xem kết luận của mình | Phản hồi hồ sơ hãng mình, không tự kết luận | Điều tra, chặn bán, kết luận có lý do | Liên kết SKU, hãng, đơn và hồ sơ |
| FR-C08 | Hoàn tiền mô phỏng | — | Xem khoản hoàn của mình | Xem phần liên quan, không tự hoàn | Duyệt ngoại lệ theo quyền | Tính và ghi kết quả hoàn theo tiền đã thu |
| FR-C09 | Điều chỉnh phí và số phải trả | — | — | Xem điều chỉnh hãng mình | Xem và xử lý ngoại lệ theo quyền | Ghi điều chỉnh mới tham chiếu bản gốc |
| FR-C10 | Lập kỳ đối soát | — | — | Xem kỳ của hãng mình | Lập và xác nhận kỳ theo quyền | Kiểm tra trùng, loại khoản đang tranh chấp, mô phỏng chuyển tiền |
| FR-C11 | Báo cáo hãng | — | — | Xem dữ liệu hãng mình | Xem theo nhiệm vụ tài chính | Tổng hợp đúng phạm vi |
| FR-C12 | Hiệu quả toàn sàn | — | — | — | Xem theo quyền phân tích | Tách doanh số, hoa hồng và chi phí |

**Đề xuất cho bản mô phỏng:** trường hợp đủ điều kiện thông thường được xử lý theo quy tắc đã cấu hình; nếu quy tắc chưa được chốt hoặc có tranh chấp thì giữ trạng thái chờ, chuyển sàn xét duyệt và ghi lý do. Không mặc định hoàn chỉ vì khách gửi yêu cầu hay hãng đã nhận kiện. Trước khi dùng tiền thật, cần tách người đề xuất và người duyệt điều chỉnh tài chính.

## 5. Mốc D – Gợi ý và dữ liệu

| Mã | Thao tác | Khách | Khách hàng | Hãng | Sàn | Hệ thống |
|---|---|---|---|---|---|---|
| FR-D01 | Sản phẩm tương tự | Công khai | Công khai | Công khai | Công khai | Chỉ chọn hàng đủ điều kiện bán |
| FR-D02 | Gợi ý dự phòng | Công khai | Công khai | Công khai | Công khai | Lọc lại quyền bán, bỏ trùng |
| FR-D03 | Hiển thị và chọn gợi ý | Tương tác phiên mình | Tương tác của mình | — | Xem số liệu tổng hợp theo quyền | Ghi sự kiện tối thiểu, tách dữ liệu thử |
| FR-D04 | Báo cáo nhu cầu | — | — | Xem tổng hợp SKU hãng mình | Phân tích theo quyền | Loại thông tin giao nhận và định danh không cần thiết |

## 6. Điều kiện làm thay đổi quyền

| Điều kiện | Bán mới | Nghĩa vụ cũ |
|---|---|---|
| Chưa ký hoặc chưa đến ngày hiệu lực lần đầu | Không mời quản trị, không mở bán | Không phát sinh đơn từ hồ sơ này |
| Đã có hiệu lực, chưa duyệt mở | Hãng có quyền chuẩn bị dữ liệu, chưa nhận đơn | Không phát sinh đơn mới |
| Một SKU bị chặn | Chỉ chặn đúng phạm vi; không bỏ chặn qua sửa sản phẩm | Xem xét các đơn liên quan, giữ nguyên lịch sử |
| Hết hiệu lực toàn bộ hoặc gian hàng tạm dừng | Chặn cả giỏ cũ và lần thanh toán đang chờ | Chỉ giao, trả, khiếu nại và đối soát theo phần việc còn được giao |
| Tài khoản bị khóa hoặc phân công đã thu hồi | Từ chối tài khoản đó; dừng nhận đơn nếu thiếu quản trị viên | Người cũ không còn quyền, sàn tiếp quản hồ sơ cần xử lý |
| Gia hạn khi còn lệnh đình chỉ | Không tự mở lại | Giữ nguyên chính sách và lịch sử đơn cũ |

Không diễn giải quyền hậu mãi thành quyền truy cập vĩnh viễn. Cần có phân công còn hiệu lực cho nghĩa vụ cụ thể; nếu không có thì chuyển sàn. Khi nhiều điều kiện cùng tồn tại, áp dụng tất cả giới hạn liên quan.

## 7. Quy tắc triển khai và dữ liệu

1. Tách quyền theo động từ: xem không bao gồm sửa, đề nghị không bao gồm phê duyệt, phê duyệt không bao gồm tự ghi kết quả thanh toán. Không cấp toàn bộ cột Sàn cho mọi nhân viên.
2. Xác định người dùng và hãng từ phiên cùng phân công trên máy chủ. Kiểm tra phạm vi trước khi đếm, phân trang, xuất báo cáo hoặc xử lý hàng loạt. Một yêu cầu ghi chứa bản ghi ngoài phạm vi phải bị từ chối toàn bộ.
3. Giới hạn trường dữ liệu ở máy chủ. Khách không thấy hợp đồng hoặc phí nội bộ. Hãng không được xem tổng giao dịch nhiều hãng, thông tin thanh toán riêng, đơn hãng khác hoặc hồ sơ mua sắm của khách.
4. Kiểm tra lại quyền ngay trước khi ghi thay đổi nhạy cảm. Nếu phiên hoặc hợp đồng mất hiệu lực giữa lúc xem và lúc lưu, từ chối thao tác không còn hợp lệ.
5. Ghi nhật ký đối với cấp quyền, bàn giao, mở hoặc chặn bán, đổi chính sách, duyệt ngoại lệ và đối soát. Ghi người thực hiện, thời điểm, đối tượng, hành động, kết quả, lý do. Không ghi mật khẩu, mã mời, thông tin phiên hoặc địa chỉ đầy đủ.

## 8. Bộ ca nghiệm thu quyền

Dùng hai khách K1, K2; hãng A, B đang hoạt động; C chưa đủ điều kiện; hai quản trị hãng, một người thay thế và một quản trị sàn. Thay đổi từng điều kiện trong dữ liệu thử riêng. Với mỗi lần từ chối, xác minh cả phản hồi và dữ liệu lưu: không lộ trường ngoài phạm vi, không đổi trạng thái nghiệp vụ.

| Mã | Tình huống | Kết quả cần đạt |
|---|---|---|
| PM01 | Khách đăng ký mua sắm kèm yêu cầu quyền quản trị | Không cấp quyền quản trị |
| PM02 | K1 xem đơn của mình rồi yêu cầu trả một dòng của K2 | Xem đơn K1 được; từ chối trả dòng K2 |
| PM03 | K1 mua A và B trong một lần thanh toán | K1 thấy đơn tổng; mỗi hãng chỉ thấy phần của mình và thông tin đủ giao kiện |
| PM04 | A xem trang công khai B rồi mở bản nháp B | Xem công khai được, không xem được bản nháp |
| PM05 | A gửi một lần sửa tồn gồm SKU của A và B | Từ chối toàn bộ, tồn hai hãng không đổi |
| PM06 | Sàn yêu cầu mở C khi chưa ký, sau đó thử khi đã ký nhưng chưa đến hạn | Cả hai lần đều bị từ chối |
| PM07 | Người cũ đã mở màn hình sửa giá trước khi bàn giao | Sau bàn giao không lưu được; người mới thao tác đúng hãng |
| PM08 | Sàn chặn SKU; hãng sửa mô tả và yêu cầu đăng lại | Lệnh chặn vẫn có hiệu lực; sàn không được tự sửa giá |
| PM09 | B hết hợp đồng sau khi đã giao hàng | Đơn mới bị chặn; K1 được đề nghị trả hàng cũ, người được giao xử lý đúng phần B |
| PM10 | Quản trị B bị khóa khi đang xử lý hàng trả | Phiên cũ mất quyền; sàn tiếp nhận vụ việc, không mở lại quyền bán |
| PM11 | Hãng thử sửa phí hoặc đánh dấu đã chuyển tiền | Từ chối cả hai; vẫn xem được báo cáo của hãng |
| PM12 | Quản trị sàn chỉ được giao xử lý khiếu nại xem báo cáo tài chính toàn sàn | Từ chối; vẫn được xem hồ sơ khiếu nại được giao |
| PM13 | A lọc danh sách đơn theo B và xem số lượng, báo cáo | Không có số liệu hay bản ghi của B trong kết quả |
| PM14 | Hãng xác nhận nhận kiện trả nhưng chưa kiểm tra chất lượng | Chưa tự động hoàn tiền, chưa cộng tồn bán được |

Các ca trên liên quan trực tiếp đến NFR-S01, NFR-S02, NFR-S04, NFR-I05 và NFR-O02. Khi triển khai, ghi kết quả thực tế và mã phiên bản đã thử. Trước khi có bằng chứng, trạng thái của tất cả ca là **Chưa kiểm thử**.
