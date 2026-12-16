# DaBase | 04.08 – Đặc tả ca sử dụng MVP

**Trạng thái:** Đề xuất thiết kế, chưa triển khai hay nghiệm thu. Mỗi ca sử dụng mô tả một mục tiêu nghiệp vụ. Một mục tiêu có thể cần nhiều chức năng và một chức năng có thể phục vụ nhiều mục tiêu.

Căn cứ: [Phạm vi](MVP_SCOPE.md) · [Vai trò](ACTORS_AND_ROLES.md) · [Mô hình kinh doanh](BUSINESS_MODEL.md) · [Tiếp nhận hãng](BRAND_ONBOARDING.md) · [Chức năng](FUNCTIONAL_REQUIREMENTS.md) · [Phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md) · [Phân quyền](PERMISSION_MATRIX.md).

## 1. Tra cứu nhanh

| Mã | Mục tiêu | Yêu cầu liên quan |
|---|---|---|
| [UC-01](#uc-01) | Tạo tài khoản và bắt đầu phiên | FR-A01, FR-A02 |
| [UC-02](#uc-02) | Quản lý hồ sơ và địa chỉ nhận hàng | FR-A03 |
| [UC-03](#uc-03) | Xác minh hãng và ghi nhận hợp đồng | FR-A04, FR-A05 |
| [UC-04](#uc-04) | Cấp hoặc bàn giao quyền quản trị hãng | FR-A06, FR-A07, FR-A02 |
| [UC-05](#uc-05) | Chuẩn bị và mở gian hàng lần đầu | FR-A08, FR-B01, FR-B02, FR-B03 |
| [UC-06](#uc-06) | Gia hạn, đình chỉ hoặc kết thúc hợp tác | FR-A05, FR-A09, FR-A10 |
| [UC-07](#uc-07) | Cập nhật sản phẩm, giá và tồn theo SKU | FR-B01, FR-B02, FR-B03 |
| [UC-08](#uc-08) | Tìm sản phẩm đúng màu và cỡ | FR-B04, FR-B05 |
| [UC-09](#uc-09) | Chuẩn bị giỏ nhiều hãng | FR-B06, FR-A02 |
| [UC-10](#uc-10) | Xác nhận địa chỉ, phí giao và voucher | FR-B07, FR-B08, FR-B11 |
| [UC-11](#uc-11) | Tạo đơn tổng và giữ hàng cho tất cả hãng | FR-B08, FR-B09, FR-B10, FR-B11, FR-B12 |
| [UC-12](#uc-12) | Thanh toán chung và xác minh kết quả | FR-B13, FR-B14, FR-B08 |
| [UC-13](#uc-13) | Đóng gói, giao và theo dõi từng kiện | FR-C01, FR-C02, FR-C03 |
| [UC-14](#uc-14) | Hủy đơn hoặc phần chưa bàn giao | FR-C04, FR-B14, FR-C08 |
| [UC-15](#uc-15) | Trả một phần hàng đã giao | FR-C05, FR-C06 |
| [UC-16](#uc-16) | Giải quyết khiếu nại về nguồn gốc | FR-C07, FR-A09, FR-B03 |
| [UC-17](#uc-17) | Hoàn tiền và điều chỉnh nghĩa vụ của hãng | FR-C08, FR-C09, FR-C10 |
| [UC-18](#uc-18) | Chốt kỳ và kiểm tra số tiền từng bên | FR-C10, FR-C11, FR-C12 |
| [UC-19](#uc-19) | Khám phá sản phẩm tương tự | FR-D01, FR-D02 |
| [UC-20](#uc-20) | Đo tương tác và xem nhu cầu theo SKU | FR-D03, FR-D04 |

**Quy tắc chung:** backend kiểm tra quyền, phạm vi dữ liệu và trạng thái ngay trước khi ghi. Tác vụ tự động không phải tài khoản quản trị. Khi từ chối vì sai quyền, không thay đổi dữ liệu nghiệp vụ hoặc tiết lộ thông tin ngoài phạm vi. Tiền dùng VND nguyên. Thanh toán, giao nhận, hoàn và chuyển tiền bên ngoài chỉ mô phỏng.

## 2. Tài khoản và vòng đời gian hàng

<a id="uc-01"></a>

### UC-01 – Tạo tài khoản và bắt đầu phiên

**Tác nhân:** Khách truy cập.

**Liên kết:** FR-A01, FR-A02.

- **Điều kiện và điểm bắt đầu:** Chọn đăng ký hoặc đăng nhập tại cổng phù hợp.
- **Luồng chính:** Khách nhập thông tin đăng ký; hệ thống kiểm tra và tạo tài khoản mua sắm. Người dùng đăng nhập, hệ thống xác thực và trả đúng phạm vi phiên.
- **Luồng thay thế:** Đã có tài khoản thì bỏ qua đăng ký. Đăng xuất kết thúc phiên hiện tại.
- **Ngoại lệ:** Không cấp vai trò quản trị từ dữ liệu tự đăng ký. Không tạo phiên cho tài khoản bị khóa hoặc xác thực sai.
- **Kết quả:** Phiên hợp lệ có đúng quyền; sau đăng xuất, phiên cũ không thể tiếp tục thao tác.

<a id="uc-02"></a>

### UC-02 – Quản lý hồ sơ và địa chỉ nhận hàng

**Tác nhân:** Khách hàng.

**Liên kết:** FR-A03.

- **Điều kiện và điểm bắt đầu:** Đã đăng nhập và mở hồ sơ cá nhân.
- **Luồng chính:** Khách thêm hoặc sửa địa chỉ. Hệ thống kiểm tra chủ sở hữu, trường bắt buộc và lưu thay đổi.
- **Luồng thay thế:** Khách xóa địa chỉ không dùng hoặc đổi địa chỉ mặc định.
- **Ngoại lệ:** Từ chối thay đổi địa chỉ của tài khoản khác. Dữ liệu thiếu được trả lại để sửa.
- **Kết quả:** Danh sách mới dùng cho lần mua tiếp theo, không sửa thông tin đã chốt trên đơn cũ.

<a id="uc-03"></a>

### UC-03 – Xác minh hãng và ghi nhận hợp đồng

**Tác nhân:** Quản trị sàn.

**Liên kết:** FR-A04, FR-A05.

- **Điều kiện và điểm bắt đầu:** Có đầu mối chính thức của hãng; người xử lý được cấp quyền.
- **Luồng chính:** Sàn kiểm tra trùng, đối chiếu pháp nhân của chính hãng và thẩm quyền ký, ghi căn cứ xác minh. Sau khi hai bên ký trực tiếp, sàn nhập phiên bản, thị trường, nhóm hàng, thời hạn và chính sách phí.
- **Luồng thay thế:** Yêu cầu bổ sung nếu thiếu chứng cứ. Đã ký nhưng chưa tới ngày bắt đầu thì chờ hiệu lực.
- **Ngoại lệ:** Từ chối đại lý, nhà phân phối hoặc cá nhân bán lại. Không kích hoạt hai phiên bản trùng phạm vi và thời gian.
- **Kết quả:** Có kết quả xác minh và trạng thái hợp đồng riêng; chưa tự mở gian hàng.

<a id="uc-04"></a>

### UC-04 – Cấp hoặc bàn giao quyền quản trị hãng

**Tác nhân:** Quản trị sàn và người được mời.

**Liên kết:** FR-A06, FR-A07, FR-A02.

- **Điều kiện và điểm bắt đầu:** Hãng đã xác minh, hợp đồng có hiệu lực và chỉ định người phụ trách qua kênh chính thức.
- **Luồng chính:** Sàn xác minh chỉ định, gửi lời mời riêng. Người nhận chứng minh danh tính và thiết lập tài khoản quản trị. Hệ thống kiểm tra lại điều kiện và kích hoạt phân công.
- **Luồng thay thế:** Khi bàn giao, kết thúc phân công và phiên cũ cùng lúc kích hoạt quyền mới. Nếu người cũ nghỉ trước, thu hồi ngay và dừng bán nếu thiếu người phụ trách.
- **Ngoại lệ:** Từ chối lời mời sai người, đã dùng, hết hạn hoặc phân công trái giới hạn một hãng mỗi người.
- **Kết quả:** Mỗi hãng có tối đa một quản trị viên hoạt động; nhật ký cũ không đổi.

<a id="uc-05"></a>

### UC-05 – Chuẩn bị và mở gian hàng lần đầu

**Tác nhân:** Quản trị hãng và quản trị sàn.

**Liên kết:** FR-A08, FR-B01, FR-B02, FR-B03.

- **Điều kiện và điểm bắt đầu:** Đã có phân công hợp lệ; gian hàng chưa công khai.
- **Luồng chính:** Hãng nhập thông tin giao nhận, hỗ trợ, sản phẩm và SKU. Hãng xem trước rồi gửi duyệt. Sàn kiểm tra lại điều kiện, thử đặt và hoàn mô phỏng trong dữ liệu riêng, sau đó duyệt mở.
- **Luồng thay thế:** Nếu hồ sơ chưa đủ, trả về bản nháp kèm mục cần sửa.
- **Ngoại lệ:** Thiếu SKU đủ điều kiện, hợp đồng chưa hiệu lực hoặc có lệnh chặn thì không mở, kể cả sàn yêu cầu.
- **Kết quả:** Ghi đúng một mốc mở đầu tiên để tính ưu đãi. Giao dịch thử trước mở không tiêu hao suất.

<a id="uc-06"></a>

### UC-06 – Gia hạn, đình chỉ hoặc kết thúc hợp tác

**Tác nhân:** Quản trị sàn.

**Liên kết:** FR-A05, FR-A09, FR-A10.

- **Điều kiện và điểm bắt đầu:** Có hồ sơ gian hàng; phát sinh thay đổi hợp đồng, rủi ro hoặc yêu cầu ngừng bán.
- **Luồng chính:** Sàn xác định phạm vi và lý do. Hệ thống áp dụng quyết định, ghi thời điểm, người thực hiện và căn cứ. Sàn tra cứu lại lịch sử.
- **Luồng thay thế:** Nếu gia hạn nối tiếp hợp lệ, áp dụng phiên bản mới đúng mốc. Nếu đóng, lập danh sách nghĩa vụ cũ và giao người xử lý.
- **Ngoại lệ:** Hết hạn phải chặn ngay dù tác vụ nền chưa chạy. Gia hạn không xóa lệnh đình chỉ khác hoặc khôi phục phiên cũ.
- **Kết quả:** Quyền bán mới đúng phạm vi. Đơn đã trả tiền giữ điều khoản gốc; hậu mãi chỉ dành cho người còn được giao việc.

## 3. Danh mục, giỏ hàng và thanh toán

<a id="uc-07"></a>

### UC-07 – Cập nhật sản phẩm, giá và tồn theo SKU

**Tác nhân:** Quản trị hãng.

**Liên kết:** FR-B01, FR-B02, FR-B03.

- **Điều kiện và điểm bắt đầu:** Được quản lý danh mục của hãng mình; chọn mẫu cần tạo hoặc sửa.
- **Luồng chính:** Hãng khai báo thuộc tính, bảng cỡ, ảnh, biến thể, giá và tồn. Hệ thống kiểm tra quyền và tính hợp lệ trước khi lưu. Hãng chọn công khai nếu được phép.
- **Luồng thay thế:** Hãng có thể tự ẩn hoặc để nháp. Hết hàng chỉ dừng bán SKU tương ứng.
- **Ngoại lệ:** Từ chối SKU trùng trong hãng, giá không dương, tồn thấp hơn lượng giữ hoặc lô cập nhật chứa SKU hãng khác. Không gỡ lệnh chặn của sàn bằng cách đăng lại.
- **Kết quả:** Danh mục phản ánh thay đổi hợp lệ; không sửa giá đơn cũ hoặc chủ sở hữu.

<a id="uc-08"></a>

### UC-08 – Tìm sản phẩm đúng màu và cỡ

**Tác nhân:** Khách truy cập hoặc khách hàng.

**Liên kết:** FR-B04, FR-B05.

- **Điều kiện và điểm bắt đầu:** Mở danh mục công khai hoặc tìm theo từ khóa.
- **Luồng chính:** Khách lọc theo hãng, danh mục, giá, màu và cỡ. Hệ thống tìm trên cùng biến thể. Khách mở chi tiết, xem hãng bán, bảng cỡ và chọn SKU.
- **Luồng thay thế:** Không có kết quả thì cho bỏ bộ lọc. Hết cỡ thì cho chọn biến thể khác.
- **Ngoại lệ:** Nếu chỉ có áo đen M và áo trắng L, không báo có áo đen L. Sản phẩm bị chặn không xuất hiện kể cả mở từ liên kết cũ.
- **Kết quả:** Khách xác định được biến thể còn bán hoặc biết vì sao không thể mua.

<a id="uc-09"></a>

### UC-09 – Chuẩn bị giỏ nhiều hãng

**Tác nhân:** Khách truy cập hoặc khách hàng.

**Liên kết:** FR-B06, FR-A02.

- **Điều kiện và điểm bắt đầu:** Chọn thêm một SKU còn bán.
- **Luồng chính:** Khách thêm, sửa số lượng hoặc xóa dòng. Hệ thống nhóm theo hãng, tính tạm từng phần và toàn giỏ.
- **Luồng thay thế:** Khách chưa đăng nhập dùng giỏ tạm. Khi chuyển sang đặt hàng, yêu cầu đăng nhập và giữ lựa chọn để kiểm tra lại.
- **Ngoại lệ:** Nếu giá hoặc tồn thay đổi, chỉ rõ dòng cần xác nhận. Không tự thay bằng cỡ khác.
- **Kết quả:** Giỏ phản ánh lựa chọn, chưa giữ hàng hoặc tiêu hao ưu đãi.

<a id="uc-10"></a>

### UC-10 – Xác nhận địa chỉ, phí giao và voucher

**Tác nhân:** Khách hàng.

**Liên kết:** FR-B07, FR-B08, FR-B11.

- **Điều kiện và điểm bắt đầu:** Đã đăng nhập, giỏ của mình có ít nhất một dòng.
- **Luồng chính:** Khách chọn địa chỉ, nhập voucher nếu có. Hệ thống kiểm tra quyền bán, giá, tồn, nguồn tài trợ và điều kiện cộng dồn; hiển thị tiền từng hãng, phí từng kiện và tổng VND. Khách xác nhận.
- **Luồng thay thế:** Khách có thể bỏ mã không hợp lệ hoặc đổi địa chỉ rồi xem tổng mới.
- **Ngoại lệ:** Nếu địa chỉ không được hỗ trợ hoặc một hãng mất quyền bán, không thu tiền; nêu rõ phần phải sửa. Không âm thầm bỏ món.
- **Kết quả:** Có tổng tiền vừa được khách chấp thuận; chưa phải xác nhận đã thanh toán.

<a id="uc-11"></a>

### UC-11 – Tạo đơn tổng và giữ hàng cho tất cả hãng

**Tác nhân:** Khách hàng.

**Liên kết:** FR-B08, FR-B09, FR-B10, FR-B11, FR-B12.

- **Điều kiện và điểm bắt đầu:** Khách xác nhận báo giá của giỏ hợp lệ và gửi yêu cầu chốt.
- **Luồng chính:** Backend kiểm tra lại trong giao dịch, giữ tồn và ngân sách, tính phí từng hãng, chia voucher theo dòng. Tạo một đơn tổng, mỗi hãng một đơn con, lưu giá, điều khoản và phân bổ gốc.
- **Luồng thay thế:** Nếu trần ưu đãi phí chỉ còn một phần, giảm đúng phần còn lại. Gửi lại cùng khóa và nội dung thì trả kết quả cũ.
- **Ngoại lệ:** Nếu mất SKU cuối, giá thay đổi hoặc lỗi giữa lúc ghi, không giữ dở một phần giỏ. Cùng khóa nhưng khác nội dung phải báo xung đột.
- **Kết quả:** Toàn bộ đơn chờ thanh toán và có hạn giữ, hoặc không phát sinh lần giữ mới. Tổng các phần khớp đơn tổng.

<a id="uc-12"></a>

### UC-12 – Thanh toán chung và xác minh kết quả

**Tác nhân:** Khách hàng.

**Liên kết:** FR-B13, FR-B14, FR-B08.

- **Điều kiện và điểm bắt đầu:** Có đơn tổng của mình đang chờ, chưa vượt hạn giữ.
- **Luồng chính:** Khách chọn thanh toán mô phỏng. Hệ thống kiểm tra điều kiện lần cuối, xác nhận một giao dịch, chuyển lượng giữ thành đã bán và mở xử lý từng đơn con.
- **Luồng thay thế:** Nếu mất phản hồi, hiển thị đang xác minh và tra cứu giao dịch cũ. Chưa tạo giao dịch mới khi chưa rõ kết quả.
- **Ngoại lệ:** Khi thất bại xác định, hết hạn chưa thanh toán hoặc mất quyền bán trước xác nhận, nhả phần giữ một lần. Kết quả thành công đến muộn sau hết hạn chuyển sàn kiểm tra, không tự giao.
- **Kết quả:** Thành công chỉ ghi một lần. Nếu chưa rõ kết quả, không tuyên bố đã thu hoặc đã thất bại và không bàn giao hàng.

## 4. Giao hàng, hậu mãi và đối soát

<a id="uc-13"></a>

### UC-13 – Đóng gói, giao và theo dõi từng kiện

**Tác nhân:** Quản trị hãng và khách hàng.

**Liên kết:** FR-C01, FR-C02, FR-C03.

- **Điều kiện và điểm bắt đầu:** Đơn con đã thanh toán; người xử lý còn quyền trên phần việc đó.
- **Luồng chính:** Hãng xác nhận dòng của mình, chia kiện, ghi mã và bàn giao. Hệ thống mô phỏng kết quả từng kiện. Khách theo dõi đơn tổng và các phần.
- **Luồng thay thế:** Một hãng giao trước, hãng khác đang vận chuyển: hiển thị riêng, không báo hoàn tất cả đơn.
- **Ngoại lệ:** Từ chối đóng gói vượt lượng đã trả hoặc đã giao. Giao thất bại chuyển xử lý giao lại hoặc hoàn về.
- **Kết quả:** Có lịch sử và mốc giao của từng phần; hãng không thấy dữ liệu giao kiện của hãng khác.

<a id="uc-14"></a>

### UC-14 – Hủy đơn hoặc phần chưa bàn giao

**Tác nhân:** Khách hàng.

**Liên kết:** FR-C04, FR-B14, FR-C08.

- **Điều kiện và điểm bắt đầu:** Khách mở đơn của mình và chọn phần muốn hủy.
- **Luồng chính:** Nếu chưa thanh toán, hệ thống xác minh trạng thái rồi hủy lần chốt chung và giải phóng tồn, suất, ngân sách.
- **Luồng thay thế:** Sau thanh toán, theo đề xuất MVP chỉ xét phần chưa bàn giao. Hãng xác nhận thực trạng; nếu duyệt thì chuyển xử lý hoàn và khôi phục tồn bán được đúng một lần.
- **Ngoại lệ:** Nếu đã bàn giao, không hủy như hàng chưa gửi. Nếu thanh toán chưa rõ, xác minh trước khi xử lý; không đồng thời nhả giữ và ghi nhận bán.
- **Kết quả:** Không ảnh hưởng phần đã giao hợp lệ. Đơn đã trả tiền không được cấp lại suất ưu đãi do hoàn.

<a id="uc-15"></a>

### UC-15 – Trả một phần hàng đã giao

**Tác nhân:** Khách hàng và quản trị hãng.

**Liên kết:** FR-C05, FR-C06.

- **Điều kiện và điểm bắt đầu:** Khách có dòng đơn đã giao và yêu cầu trả một số lượng cụ thể.
- **Luồng chính:** Khách chọn dòng, số lượng, lý do. Hệ thống kiểm tra hạn và lượng còn được trả. Hãng nhận kiện, ghi số lượng thực nhận, kết quả kiểm tra và căn cứ.
- **Luồng thay thế:** Hàng đạt thì nhập lại tồn bán được đúng một lần. Hàng lỗi được tách riêng dù có thể đủ điều kiện hoàn tiền.
- **Ngoại lệ:** Chặn yêu cầu vượt lượng chưa trả hoặc trùng phần đang xử lý. Chuyển ngoại lệ quá hạn hoặc bất đồng cho sàn.
- **Kết quả:** Ghi riêng tình trạng hàng và quyết định hoàn. Việc nhận kiện chưa đồng nghĩa khách đã nhận tiền.

<a id="uc-16"></a>

### UC-16 – Giải quyết khiếu nại về nguồn gốc

**Tác nhân:** Khách hàng và quản trị sàn.

**Liên kết:** FR-C07, FR-A09, FR-B03.

- **Điều kiện và điểm bắt đầu:** Có đơn, SKU và phản ánh của khách liên quan.
- **Luồng chính:** Khách gửi bằng chứng. Sàn liên kết hồ sơ với dòng đơn và hãng, xem xét chặn SKU, nhận phản hồi của hãng rồi ghi kết luận có lý do.
- **Luồng thay thế:** Nếu quản trị hãng bị khóa, sàn tiếp quản hồ sơ thay vì mở lại quyền. Nếu có căn cứ, mở rộng phạm vi chặn.
- **Ngoại lệ:** Không cho hãng tự kết luận, khách xem hồ sơ người khác hoặc tự gỡ chặn khi vẫn còn lý do khác.
- **Kết quả:** Lưu quyết định và bằng chứng theo quyền; phần tranh chấp chưa đưa vào đối soát, phần độc lập vẫn xử lý.

<a id="uc-17"></a>

### UC-17 – Hoàn tiền và điều chỉnh nghĩa vụ của hãng

**Tác nhân:** Hệ thống theo quyết định hợp lệ; sàn xử lý ngoại lệ.

**Liên kết:** FR-C08, FR-C09, FR-C10.

- **Điều kiện và điểm bắt đầu:** Có yêu cầu hủy hoặc trả đã duyệt, giao dịch gốc và phần tiền chưa hoàn.
- **Luồng chính:** Tính tiền khách thực trả theo phân bổ gốc. Ghi kết quả hoàn mô phỏng và sự kiện điều chỉnh phí, khoản phải trả hãng có tham chiếu chung. Đánh dấu hoàn tất khi các phần đã khớp.
- **Luồng thay thế:** Nếu đã chuyển tiền hãng, ghi điều chỉnh cần thu hồi theo thỏa thuận; giữ nguyên kỳ cũ. Khi hoàn từng chiếc, dùng các phần tiền gốc chưa hoàn.
- **Ngoại lệ:** Nếu hoàn lỗi, giữ hồ sơ mở. Nếu tiền đã hoàn nhưng điều chỉnh chưa ghi, chỉ xử lý lại phần thiếu, không hoàn khách lần hai.
- **Kết quả:** Tổng hoàn không vượt số đã thu; dòng và hãng khác không đổi. Chi phí không thu hồi được giữ riêng.

<a id="uc-18"></a>

### UC-18 – Chốt kỳ và kiểm tra số tiền từng bên

**Tác nhân:** Quản trị sàn có quyền tài chính và quản trị hãng.

**Liên kết:** FR-C10, FR-C11, FR-C12.

- **Điều kiện và điểm bắt đầu:** Có các dòng đã giao cùng dữ liệu phí, hoàn, tranh chấp và hạn trả.
- **Luồng chính:** Sàn chọn kỳ. Hệ thống lọc phần đã hết hạn trả, không còn yêu cầu mở và chưa vào kỳ khác; tổng hợp theo hãng. Sàn xác nhận kỳ, hệ thống mô phỏng chuyển tiền. Hãng xem báo cáo của mình.
- **Luồng thay thế:** Sàn phân tích riêng giá trị hàng bán, hoa hồng, voucher, chi phí từng giao dịch và từng kiện để tính lãi đóng góp.
- **Ngoại lệ:** Khoản đang tranh chấp phải chờ. Chuyển tiền lỗi không đánh dấu đã trả; gửi lại không ghi trùng. Hãng không tự xác nhận kết quả.
- **Kết quả:** Truy vết được từ tổng kỳ về dòng gốc và điều chỉnh. Báo cáo hãng không lộ giao dịch hãng khác.

## 5. Khám phá và báo cáo nhu cầu

<a id="uc-19"></a>

### UC-19 – Khám phá sản phẩm tương tự

**Tác nhân:** Khách truy cập hoặc khách hàng.

**Liên kết:** FR-D01, FR-D02.

- **Điều kiện và điểm bắt đầu:** Mở trang chi tiết một sản phẩm công khai.
- **Luồng chính:** Hệ thống chọn sản phẩm theo thuộc tính, loại chính mẫu đang xem, hàng hết tồn, bị chặn hoặc hãng không còn quyền bán. Khách mở một gợi ý.
- **Luồng thay thế:** Nếu thiếu ứng viên, bổ sung hàng phổ biến theo cùng điều kiện, không trùng mẫu.
- **Ngoại lệ:** Không có kết quả hoặc dịch vụ gợi ý lỗi thì ẩn khối đó, không chặn giỏ và thanh toán.
- **Kết quả:** Khách tiếp tục mua được mà không phụ thuộc dịch vụ gợi ý.

<a id="uc-20"></a>

### UC-20 – Đo tương tác và xem nhu cầu theo SKU

**Tác nhân:** Quản trị hãng và quản trị sàn.

**Liên kết:** FR-D03, FR-D04.

- **Điều kiện và điểm bắt đầu:** Có sự kiện hiển thị hoặc lựa chọn, hoặc người dùng mở báo cáo kỳ chưa có dữ liệu.
- **Luồng chính:** Hệ thống ghi riêng lượt hiển thị và lượt chọn, vị trí, nguồn và cờ dữ liệu thử. Hãng xem thống kê SKU của mình; sàn xem tổng hợp theo quyền.
- **Luồng thay thế:** Nếu lượt hiển thị bằng 0, ghi chưa đủ dữ liệu thay vì chia cho 0.
- **Ngoại lệ:** Không đưa địa chỉ giao vào sự kiện, không trả dữ liệu hãng khác, không trộn dữ liệu thử với dữ liệu thực.
- **Kết quả:** Báo cáo phân biệt số lượt và tỷ lệ. Không suy diễn hiệu quả kinh doanh thật từ mô phỏng.

## 6. Kịch bản nghiệm thu xuyên suốt

Dùng khách K1, hai hãng giả lập A và B đang hoạt động, mỗi hãng có một SKU đủ tồn. Cả hai áp dụng phí tiêu chuẩn 8%. Bỏ qua thuế và phí giao khách trả trong phép thử. Dùng cơ sở dữ liệu thử riêng.

| Bước | Thao tác | Kết quả cần đối chiếu |
|---|---|---|
| 1 | UC-08 đến UC-10: chọn A 1.200.000 và B 800.000; dùng voucher sàn 100.000 | Voucher A 60.000, B 40.000; K1 xác nhận 1.900.000 |
| 2 | UC-11 và UC-12: chốt giỏ, thanh toán, giả lập mất phản hồi rồi tra cứu lại | Một đơn tổng, hai đơn con, một lần thu 1.900.000; không trừ tồn lần hai |
| 3 | UC-13: A giao trước, B giao sau | Khi mới nhận A, K1 chưa thấy toàn bộ đơn đã giao. Mỗi hãng chỉ thấy phần mình |
| 4 | UC-06 và UC-15: B hết hợp đồng sau giao; K1 yêu cầu trả B trong hạn | B không bán mới. Người được giao hậu mãi xử lý đơn cũ; chỉ nhập lại tồn khi hàng đạt kiểm tra |
| 5 | UC-17: duyệt hoàn B rồi gửi lặp cùng sự kiện | Hoàn đúng 760.000 một lần; đảo phí B 64.000 và khoản phải trả B 736.000. Không thay đổi A |
| 6 | UC-18: hết hạn trả A, không còn tranh chấp | Phải trả A 1.104.000, hoa hồng A 96.000, B bằng 0. Tổng 1.200.000 khớp tiền khách còn trả 1.140.000 cộng voucher A 60.000 |

**Chạy riêng một nhánh đối chứng:** nếu B hết hợp đồng trước khi xác nhận thanh toán, dừng ở UC-12, không thu tiền, giải phóng các khoản giữ đúng một lần. K1 phải xác nhận lại nếu chỉ mua A. Không dùng nhánh này để thay thế ca hoàn hàng sau giao.

## 7. Các quyết định còn mở

Thời gian giữ hàng, hạn trả, trách nhiệm phí giao và gửi trả, điều kiện tự duyệt hủy sau thanh toán và cách xử lý giỏ tạm trùng giỏ đã lưu chưa được ấn định. Khi chưa có quy tắc hợp lệ, không tự duyệt ngoại lệ tiền. Trước khi kiểm thử, ghi giá trị cấu hình và thời điểm mô phỏng trong từng ca.

Bước 04.09 sẽ chuyển các luồng trên thành quy trình và trạng thái. Cần tách trạng thái đơn, thanh toán, từng kiện, yêu cầu trả, hoàn tiền và đối soát. Không dùng một trạng thái chung để suy ra tất cả kết quả.
