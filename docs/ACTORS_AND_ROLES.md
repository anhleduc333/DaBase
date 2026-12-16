# DaBase | 04.02 – Người dùng, vai trò và phạm vi truy cập

**Trạng thái:** Đặc tả đề xuất cho [MVP](MVP_SCOPE.md). Chưa thay đổi mã nguồn, dữ liệu hoặc quyền truy cập. Đây là cơ sở cho ma trận quyền chi tiết ở 04.07 và mô hình dữ liệu ở 04.12.

## 1. Phân biệt người đăng nhập và bên kinh doanh

- **Tài khoản** xác định cá nhân đang thao tác. Mỗi người dùng thông tin đăng nhập riêng.
- **Thương hiệu** là bên kinh doanh. Sản phẩm, đơn hàng con và báo cáo thuộc thương hiệu, không thuộc nhân viên quản trị.
- **Hợp đồng** giữa DaBase và chính thương hiệu xác định phạm vi, thời hạn và điều kiện kinh doanh. Tạo tài khoản không thay thế ký hợp đồng. Cá nhân bán lại, đại lý và nhà phân phối không đủ điều kiện.
- **Phân công quản trị** liên kết tài khoản với thương hiệu và vai trò trong một khoảng thời gian. Khi thay người, kết thúc phân công cũ thay vì đổi tên tài khoản hoặc chuyển mật khẩu.
- **Quyền thực hiện** phụ thuộc vào tài khoản, phân công, đối tượng cụ thể và trạng thái nghiệp vụ. Vào được một trang không đồng nghĩa có quyền gọi mọi API trên trang đó.

Ví dụ: nhân viên được hãng A giao quản trị có thể cập nhật tồn kho của A trong thời gian được phép. Khi đổi sang nhân viên mới, sản phẩm của A không đổi chủ và thao tác cũ vẫn ghi đúng người thực hiện.

## 2. Bốn nhóm tương tác và ba cổng

| Nhóm | Cấp quyền | Phạm vi |
|---|---|---|
| Khách truy cập (Guest) | Không cần tài khoản | Dữ liệu đã công khai ở Storefront |
| Khách hàng (Customer) | Tự đăng ký tài khoản mua sắm | Hồ sơ, địa chỉ, giỏ hàng và đơn của chính mình |
| Quản trị thương hiệu (Brand Admin) | Hãng chỉ định, DaBase xác minh và mời đích danh | Dữ liệu thuộc hãng được phân công trong Brand Center |
| Quản trị DaBase (Platform Admin) | Cấp nội bộ, không có đăng ký công khai | Các chức năng vận hành được cấp trong Administration |

Guest là trạng thái chưa đăng nhập, không tạo tài khoản dùng chung. Ba đường dẫn React dự kiến là /, /brand/ và /admin/. Tách giao diện quản trị vận hành khỏi trang quản trị kỹ thuật Django. Không dùng tài khoản siêu quản trị cho nghiệp vụ hằng ngày.

**Đề xuất giới hạn MVP:** dùng chung cơ chế đăng nhập nhưng tách tài khoản nghiệp vụ quản trị khỏi tài khoản mua sắm. Mỗi hãng có tối đa một quản trị viên chính đang hoạt động; giai đoạn chờ kích hoạt hoặc bàn giao có thể chưa có ai. Mỗi quản trị viên hãng chỉ phụ trách một hãng trong MVP. Không dùng một trường vai trò duy nhất trên tài khoản để suy ra quyền sở hữu dữ liệu.

## 3. Bảng quyền tối thiểu

Dấu — nghĩa là không cấp mặc định. Quản trị viên vẫn có thể xem các trang công khai như mọi khách truy cập.

| Thao tác | Khách | Khách hàng | Quản trị hãng | Quản trị DaBase |
|---|---|---|---|---|
| Xem sản phẩm công khai | Có | Có | Có | Có |
| Đặt hàng, yêu cầu trả hàng | — | Đơn của mình | — | — |
| Tạo hồ sơ hãng và xác nhận hiệu lực hợp đồng | — | — | — | Có, cần căn cứ và nhật ký |
| Kích hoạt hoặc đình chỉ quyền bán | — | — | — | Có, không bỏ qua điều kiện hợp đồng |
| Sửa giá, SKU và tồn kho | — | — | Hãng mình, khi được phép | Không sửa thay hãng; có thể tạm ẩn sản phẩm |
| Xem và xử lý đơn | — | Chỉ xem đơn mình | Chỉ phần của hãng | Tra cứu phục vụ vận hành, giải quyết tranh chấp |
| Thay đổi tỷ lệ hoa hồng | — | — | Chỉ xem điều khoản của hãng | Theo hợp đồng, lưu phiên bản mới |
| Xem đối soát | — | — | Chỉ hãng mình | Toàn sàn trong phạm vi được cấp |
| Đề xuất và quyết định hoàn tiền | — | Gửi yêu cầu | Phản hồi, xác nhận hàng trả | Giải quyết ngoại lệ, ghi lý do |

MVP yêu cầu đăng nhập khi đặt hàng. Khách có thể giữ giỏ tạm nhưng giỏ không giữ chỗ trong kho. Giá, quyền bán và tồn phải kiểm tra lại khi chốt đơn.

## 4. Cấp quyền, bàn giao và ngừng bán

1. DaBase ghi nhận hồ sơ thương hiệu, kiểm tra tư cách và thẩm quyền ký. Hồ sơ thử nghiệm không phải bằng chứng hợp tác thật.
2. Khi hợp đồng đã ký trực tiếp và có hiệu lực, hãng chỉ định người quản trị. DaBase kiểm tra đề nghị rồi gửi lời mời riêng có hạn dùng, chỉ dùng một lần. Không cấp quyền qua dữ liệu vai trò do người đăng ký tự gửi.
3. Người được mời thiết lập mật khẩu riêng. DaBase kích hoạt gian hàng khi đủ điều kiện. Để nhận đơn mới, hãng phải có hợp đồng còn hiệu lực đúng phạm vi, gian hàng đang hoạt động, sản phẩm được công khai và SKU đủ tồn.
4. Khi đổi người, xác minh người thay thế. Trong cùng một lần chuyển giao, kết thúc quyền cũ, thu hồi phiên quản trị liên quan và kích hoạt quyền mới. Người cũ không thể dùng phiên đang mở để tiếp tục thao tác. Nhật ký và đơn cũ được giữ nguyên.
5. Nếu không còn ai xử lý đơn, tạm ngừng nhận đơn mới và đưa đơn tồn vào danh sách để DaBase theo dõi. Không tự giao quyền cho một tài khoản bất kỳ.

| Tình huống | Đơn mới | Nghĩa vụ cũ |
|---|---|---|
| Chưa ký hoặc chưa đến ngày hiệu lực | Chặn | Không phát sinh đơn mới |
| Đủ điều kiện kinh doanh | Cho phép nếu SKU hợp lệ | Xử lý bình thường |
| Hợp đồng hết hiệu lực hoặc ngừng hợp tác | Ẩn bán và chặn cả giỏ đã lưu | Chỉ cho xử lý phần còn được phép, hoàn tiền và đối soát |
| Tài khoản có dấu hiệu bị chiếm quyền | Khóa tài khoản và tạm dừng bán nếu không có người phụ trách | DaBase tiếp nhận ngoại lệ, không cho tài khoản bị khóa tiếp tục truy cập |

Phân biệt **ngừng bán** với **khóa tài khoản**. Không khóa toàn bộ nghĩa vụ hậu mãi chỉ vì hợp đồng hết hạn. Không mở lại quyền cho người cũ chỉ vì hãng ký hợp đồng mới.

## 5. Dữ liệu tối thiểu và kiểm soát tài chính

- Cùng một đơn tổng có thể chứa nhiều đơn con. Mỗi hãng chỉ thấy hàng, số tiền và thông tin giao nhận thực sự cần cho phần việc của mình. Không cung cấp giỏ đầy đủ, địa chỉ khác đã lưu, lịch sử mua sắm hay doanh thu hãng khác.
- Backend xác định phạm vi từ phiên và phân công đã xác minh, không tin mã hãng do giao diện tự gửi. Kiểm tra cho cả danh sách, chi tiết, tìm kiếm, thao tác hàng loạt và tệp xuất báo cáo.
- Hãng không thể tự sửa phí, tự xác nhận hợp đồng hay đánh dấu đã nhận tiền thay cho quy trình đối soát. Chính sách mới không thay đổi số tiền của đơn đã chốt.
- Dịch vụ AI, thanh toán và vận chuyển không phải vai trò người dùng. MVP dùng tác vụ nội bộ hoặc mô phỏng; không cấp cho chúng quyền quản trị toàn sàn.
- Lưu người thực hiện, thời điểm, hãng liên quan, hành động, đối tượng, kết quả và lý do cho thao tác nhạy cảm. Không lưu mật khẩu, mã mời, token hay địa chỉ đầy đủ trong nhật ký.
- Trước khi xử lý tiền thật, cần bổ sung xác thực mạnh cho quản trị viên và phân tách người đề xuất với người duyệt điều chỉnh tài chính. MVP một người vận hành chỉ mô phỏng dòng tiền.

## 6. Dữ liệu và kiểm thử đề xuất

Bộ kiểm thử tối thiểu: hai khách hàng, hai hãng đang bán, một hãng chưa ký, hai quản trị viên hãng, một người thay thế và một quản trị viên DaBase. Khách chưa đăng nhập không cần bản ghi. Để thử hết hạn, thay đổi thời hạn trong dữ liệu thử nghiệm riêng.

| Mã | Tình huống | Kết quả bắt buộc |
|---|---|---|
| R01 | Khách tự đăng ký và yêu cầu vai trò quản trị | Không nhận quyền quản trị |
| R02 | Khách A truy cập đơn của khách B | Không đọc hoặc sửa được |
| R03 | Hãng A yêu cầu sản phẩm, đơn hoặc báo cáo của hãng B | Không trả dữ liệu B, không có thay đổi |
| R04 | Một lần đặt mua từ A và B | Khách thấy đơn tổng; A và B chỉ thấy phần tương ứng |
| R05 | Hãng chưa ký được yêu cầu kích hoạt | Từ chối kể cả khi yêu cầu do quản trị sàn gửi |
| R06 | Hợp đồng hết hạn sau lúc thêm hàng vào giỏ | Chặn chốt món không còn hợp lệ; không thu tiền món đó |
| R07 | Bàn giao quản trị khi người cũ đang đăng nhập | Người cũ mất quyền ngay; người mới thấy đúng dữ liệu; nhật ký cũ không đổi |
| R08 | Chỉ trả món của B sau khi B đã ngừng bán | Xử lý nghĩa vụ cũ của B, không sửa tiền hoặc tồn của A |
| R09 | Đổi chính sách hoa hồng sau khi đặt | Đơn cũ giữ đúng chính sách tại thời điểm chốt |

Các ca trên là tiêu chí nghiệm thu, chưa phải kết quả kiểm thử. Bước này không yêu cầu tạo tài khoản, cài thư viện hoặc chạy migrations.
