# DaBase | 04.04 – Tiếp nhận thương hiệu, quản lý hợp đồng và vòng đời gian hàng

Đọc cùng [phạm vi MVP](MVP_SCOPE.md), [vai trò](ACTORS_AND_ROLES.md) và [mô hình kinh doanh](BUSINESS_MODEL.md). Đây là đặc tả nghiệp vụ đề xuất để xây dựng và kiểm thử, không phải hợp đồng pháp lý hay xác nhận hợp tác với bất kỳ hãng nào.

## 1. Điều kiện tham gia

DaBase chỉ mở gian hàng cho **chính thương hiệu ký trực tiếp với DaBase thông qua pháp nhân của hãng**. Không tiếp nhận cá nhân bán lại, đại lý, nhà phân phối hoặc bên chỉ có giấy phép bán hàng. Không có chức năng tự đăng ký làm người bán. Một yêu cầu liên hệ, nếu có, chỉ tạo đầu mối để DaBase xem xét.

Phân biệt ba đối tượng: pháp nhân ký hợp đồng, thương hiệu được phép kinh doanh và người được hãng giao quản trị. Một pháp nhân có nhiều nhãn hiệu không mặc nhiên được mở mọi nhãn hiệu. MVP quản lý một gian hàng cho mỗi thương hiệu; phạm vi hợp đồng phải chỉ rõ thương hiệu đó.

## 2. Quy trình mở gian hàng

| Bước | Bên thực hiện | Việc cần làm | Kết quả để đi tiếp |
|---|---|---|---|
| 1. Lập hồ sơ | Quản trị sàn | Tra cứu hồ sơ trùng theo pháp nhân, tên hãng và tên miền; xác định đầu mối chính thức | Có mã hồ sơ, chưa có quyền bán |
| 2. Xác minh | Quản trị sàn | Đối chiếu danh tính pháp nhân, quan hệ với nhãn hiệu và thẩm quyền người ký qua nguồn độc lập với người gửi | Đạt, yêu cầu bổ sung hoặc từ chối có lý do |
| 3. Ghi nhận hợp đồng | Quản trị sàn | Kiểm tra bản ký trực tiếp của hai bên, phạm vi, ngày hiệu lực và phiên bản phí | Có căn cứ đã ký; chờ ngày bắt đầu nếu cần |
| 4. Cấp quyền | Hãng chỉ định, sàn kiểm tra | Khi hợp đồng có hiệu lực, xác nhận người phụ trách qua kênh chính thức và gửi lời mời cá nhân | Người được mời xác nhận và thiết lập tài khoản riêng |
| 5. Chuẩn bị | Quản trị hãng | Hoàn thiện thông tin gian hàng, nơi gửi và nhận trả hàng, đầu mối hỗ trợ, sản phẩm và tồn kho | Có thể xem trước, chưa bán công khai |
| 6. Mở bán | Quản trị sàn | Kiểm tra lại điều kiện, thử quy trình đặt và hoàn bằng dữ liệu mô phỏng, ghi nhận quyết định | Gian hàng hoạt động, ghi thời điểm mở lần đầu |
| 7. Theo dõi | Sàn và hãng | Theo dõi hạn hợp đồng, đơn tồn, khiếu nại, bàn giao và đối soát | Tiếp tục, gia hạn, tạm dừng hoặc đóng |

Nếu chưa đủ bằng chứng thì yêu cầu bổ sung và ghi rõ mục còn thiếu. Nếu bên đề nghị chỉ là nhà phân phối thì từ chối, kể cả khi có hóa đơn hàng chính hãng. Không cho phép quản trị sàn bỏ qua điều kiện này bằng thao tác thủ công.

## 3. Bốn nhóm trạng thái độc lập

| Đối tượng | Trạng thái đề xuất | Ý nghĩa |
|---|---|---|
| Hồ sơ hãng | DRAFT, IN_REVIEW, NEEDS_INFO, VERIFIED, REJECTED, SUSPENDED | Chứng minh hãng đủ điều kiện tham gia; không tự tạo quyền bán |
| Phiên bản hợp đồng | DRAFT, SIGNED_PENDING, EFFECTIVE, SUSPENDED, EXPIRED, TERMINATED | Xác định điều khoản áp dụng cho một phạm vi tại một thời điểm |
| Quyền quản trị hãng | INVITED, ACTIVE, SUSPENDED, REVOKED, EXPIRED | Xác định ai được thao tác; không dùng trạng thái tài khoản để thay thế |
| Gian hàng | DRAFT, READY, ACTIVE, PAUSED, CLOSED | Thể hiện quyết định vận hành; ACTIVE không đủ để nhận đơn nếu điều kiện khác không đạt |

- Hồ sơ cần bổ sung quay lại IN_REVIEW sau khi cập nhật. Khi thay đổi pháp nhân hoặc phát hiện rủi ro về danh tính, tạm dừng xác minh đã cấp và kiểm tra lại trước khi bán.
- Hợp đồng đã ký nhưng chưa đến hạn là SIGNED_PENDING. Chỉ bản đã xác nhận đủ chữ ký, đúng kỳ và không bị đình chỉ hay chấm dứt mới có hiệu lực. Không sửa bản đã ký để gia hạn.
- Lời mời chỉ dùng một lần, đúng người nhận, có hạn dùng đề xuất 48 giờ. Gửi lại làm mất hiệu lực lời mời cũ. Khi chấp nhận phải kiểm tra lại điều kiện và thẩm quyền.
- Gian hàng từ DRAFT sang READY khi đủ thông tin và có ít nhất một SKU hợp lệ để mở bán. Sau khi mở, hết tồn chỉ làm SKU ngừng nhận đơn, không tự đóng gian hàng.
- PAUSED có thể mở lại sau khi giải quyết tất cả lý do chặn và được sàn duyệt. CLOSED kết thúc đợt hợp tác; tái hợp tác cần xét duyệt lại, giữ lịch sử và mã hãng.

## 4. Quyết định bán tại thời điểm giao dịch

Backend sử dụng thời gian máy chủ. Lưu thời điểm theo UTC, hiển thị theo múi giờ đã quy định cho thị trường. Thời điểm bắt đầu được tính, thời điểm kết thúc không được tính. Ví dụ: hợp đồng có hiệu lực hết ngày 31/12 theo giờ Việt Nam thì mốc chặn là 00:00 ngày 01/01 kế tiếp theo giờ Việt Nam.

Một món chỉ được chốt khi đồng thời thỏa mãn:

1. Hãng đã xác minh và không có quyết định chặn áp dụng cho món đó.
2. Có đúng một phiên bản hợp đồng trực tiếp đang hiệu lực, bao phủ hãng, thị trường và nhóm hàng.
3. Gian hàng ACTIVE và có một quản trị viên hãng còn quyền, tài khoản không bị khóa.
4. Sản phẩm đã công khai, SKU thuộc đúng hãng, số lượng hợp lệ và tồn khả dụng đủ.

Kiểm tra khi hiển thị danh mục, khi chốt giỏ và trước khi xác nhận thanh toán mô phỏng. Không dựa riêng vào bộ nhớ đệm, giao diện hay tác vụ cập nhật trạng thái định kỳ. Kiểm tra lại và giữ tồn trong giao dịch có kiểm soát truy cập đồng thời. Nếu dữ liệu hợp đồng thiếu hoặc chồng lấn, chặn phần bị ảnh hưởng và báo quản trị sàn.

**Giỏ nhiều hãng:** nếu một món không còn hợp lệ trước khi chốt, chỉ rõ món đó và cho khách chọn lại. Không tự bỏ món rồi thu tiền số còn lại. Nếu điều kiện thay đổi trong lúc chờ thanh toán chung, hủy lần thanh toán mô phỏng chưa hoàn tất, giải phóng các khoản giữ của lần đó và yêu cầu khách xác nhận tổng mới. Không hủy ngược đơn đã thanh toán chỉ vì hợp đồng vừa hết hạn.

## 5. Gia hạn, phí và thay đổi người phụ trách

- Lưu mã hợp đồng, phiên bản, pháp nhân, hãng, thị trường, nhóm hàng, mốc thời gian, căn cứ ký, chính sách phí và người xác nhận. Không cho hai phiên bản cùng bao phủ một phạm vi tại cùng thời điểm.
- Đề xuất nhắc gia hạn trước 30, 7 và 1 ngày; mỗi mốc chỉ gửi một lần cho từng phiên bản. Không tự gia hạn nếu hãng chưa ký.
- Nếu bản mới bắt đầu đúng lúc bản trước kết thúc và các điều kiện khác vẫn đạt, không cần gián đoạn. Nếu có khoảng trống, chặn bán ngay, ghi nhận tạm dừng và yêu cầu duyệt mở lại. Gia hạn không gỡ các lệnh đình chỉ khác.
- Tính thời gian ưu đãi từ lần mở bán đầu tiên, không phải ngày ký. Không đặt lại số suất, hạn mức hay đồng hồ ưu đãi khi đổi quản trị viên, tạm dừng hoặc gia hạn. Chốt phiên bản phí theo [04.03](BUSINESS_MODEL.md); nếu điều khoản thay đổi khi khách chưa thanh toán, tính lại và yêu cầu xác nhận trước khi tiếp tục.
- Mỗi hãng tối đa một quản trị viên hoạt động và mỗi quản trị viên hãng chỉ phụ trách một hãng trong MVP. Khi bàn giao, xác minh người mới; thu hồi quyền và phiên cũ, kích hoạt quyền mới trong cùng giao dịch. Nếu người cũ nghỉ trước khi có người thay, thu hồi ngay, tạm dừng bán và chuyển việc tồn cho sàn.

## 6. Khi phải ngừng bán

| Tình huống | Xử lý bán mới | Xử lý đơn đã thanh toán |
|---|---|---|
| Nghi vấn nguồn gốc một SKU | Ẩn và chặn SKU liên quan; mở rộng nếu có căn cứ | Truy vết các dòng hàng liên quan, tạm giữ xử lý phần có rủi ro để xác minh |
| Hết hạn hợp đồng toàn gian hàng | Ẩn hàng khỏi kênh bán, chặn cả giỏ cũ | Tiếp tục giao, trả hàng, hoàn tiền và đối soát theo quyền còn lại |
| Tài khoản quản trị bị khóa | Thu hồi phiên, chặn thao tác và tạm ngừng bán nếu thiếu người phụ trách | Sàn tiếp nhận việc tồn, không cấp lại quyền cho tài khoản bị khóa |
| Chấm dứt hợp tác | Chặn bán ngay tại mốc chấm dứt, thu hồi lời mời chưa dùng | Lập danh sách nghĩa vụ chưa xong, chỉ định người xử lý và theo dõi đến khi hoàn tất |

Mỗi quyết định chặn có phạm vi, lý do, người quyết định và thời điểm riêng. Gỡ một lý do không gỡ các lý do khác. Giữ lịch sử mua hàng của khách kể cả khi trang bán bị ẩn. Chế độ hậu mãi chỉ cho phép xử lý đơn cũ được phân công, không cho thêm sản phẩm hay nhận đơn mới. Nếu hãng không còn người đủ quyền, sàn tiếp quản thay vì dùng tài khoản của hãng.

## 7. Nhật ký và dữ liệu thử nghiệm

Ghi đối tượng, hành động, trạng thái trước và sau, người thực hiện hoặc tác vụ hệ thống, thời gian, mã lý do và tham chiếu bằng chứng. Không ghi mật khẩu, mã mời nguyên văn, giấy tờ cá nhân hay bản hợp đồng vào nhật ký hoặc Git. Dùng dữ liệu giả lập, không dùng chữ ký thật. Không hiển thị thông tin mô phỏng như một quan hệ thương mại có thật.

Đề xuất hai hãng A, B đang hoạt động để thử giỏ nhiều hãng và một hãng C đã ký nhưng chưa đến ngày hiệu lực. Có thể chuyển C sang hoạt động để thử mở bán sau khi hoàn tất các bước còn lại.

## 8. Tiêu chí nghiệm thu

| Mã | Tình huống thử | Kết quả mong đợi |
|---|---|---|
| BO01 | Đại lý có giấy phép bán hàng xin mở gian hàng | Từ chối, không tạo quyền quản trị |
| BO02 | Sàn yêu cầu mở hãng C trước ngày hiệu lực | Từ chối cả cấp quyền lẫn mở bán |
| BO03 | Hãng đã ký nhưng chưa chuẩn bị xong gian hàng | Chỉ xem trước, chưa bắt đầu ưu đãi |
| BO04 | Lời mời hết hạn hoặc đã dùng được gửi lại | Không tạo thêm quyền |
| BO05 | Phiên cũ gửi yêu cầu ngay sau bàn giao | Từ chối; người mới chỉ quản trị đúng hãng |
| BO06 | Chốt giỏ A và B đúng mốc hết hạn của B khi tác vụ nền chưa chạy | Chặn B, không tự thu riêng tiền A |
| BO07 | Bản gia hạn nối tiếp đổi mức phí | Đơn mới dùng bản mới, hoàn đơn cũ dùng dữ liệu đã chốt |
| BO08 | Gia hạn khi hãng đang bị đình chỉ vì nguồn gốc hàng | Vẫn chặn bán; không cấp lại ưu đãi |
| BO09 | Khách trả hàng sau khi gian hàng đóng | Tra cứu được đơn, xử lý đúng dòng hàng và không hoàn hai lần |
| BO10 | Hai yêu cầu mở lần đầu gửi đồng thời | Chỉ một lần chuyển trạng thái và một mốc bắt đầu ưu đãi |
| BO11 | Hãng bị tạm dừng trong lúc chờ thanh toán chung | Không ghi nhận thanh toán thành công; giải phóng tồn, suất và ngân sách giữ tạm đúng một lần |

Các tiêu chí trên là yêu cầu cho bước triển khai và kiểm thử, chưa phải kết quả kiểm thử đã chạy.
