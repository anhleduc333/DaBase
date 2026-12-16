# DaBase | 04.09 – Quy trình nghiệp vụ và vòng đời trạng thái

**Phạm vi:** Thiết kế đề xuất cho MVP, chưa triển khai hoặc kiểm thử. Thanh toán, vận chuyển và chuyển tiền bên ngoài được mô phỏng. Dữ liệu đơn, tồn, phí và lịch sử thay đổi phải nhất quán trong PostgreSQL.

Đối chiếu: [Phạm vi](MVP_SCOPE.md) · [Vai trò](ACTORS_AND_ROLES.md) · [Mô hình kinh doanh](BUSINESS_MODEL.md) · [Tiếp nhận hãng](BRAND_ONBOARDING.md) · [Chức năng](FUNCTIONAL_REQUIREMENTS.md) · [Phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md) · [Phân quyền](PERMISSION_MATRIX.md) · [Ca sử dụng](USE_CASES.md).

## 1. Cách đọc và nguyên tắc

Trạng thái trả lời câu hỏi “đối tượng đang ở đâu trong quy trình?”. Sự kiện trả lời “điều gì vừa xảy ra?”. Người dùng gửi yêu cầu, backend kiểm tra rồi quyết định trạng thái mới. Không cho giao diện ghi trực tiếp trạng thái đích.

| Quy trình | Đơn vị theo dõi | Liên kết |
|---|---|---|
| WF01 – Quyền bán | Hãng, hợp đồng, phân công, gian hàng, SKU | UC-03 đến UC-07 |
| WF02 – Chốt giỏ và giữ nguồn lực | Đơn tổng, từng khoản giữ | UC-08 đến UC-11 |
| WF03 – Thanh toán | Giao dịch chung | UC-12 |
| WF04 – Xử lý và hủy | Phần số lượng trong từng dòng đơn con | UC-13, UC-14 |
| WF05 – Vận chuyển | Kiện và số lượng phân vào kiện | UC-13 |
| WF06 – Trả hàng và tranh chấp | Hồ sơ, dòng, số lượng | UC-15, UC-16 |
| WF07 – Hoàn và điều chỉnh | Khoản hoàn, sự kiện điều chỉnh | UC-17 |
| WF08 – Đối soát | Khoản phải trả và kỳ theo hãng | UC-18 |

UC-01 và UC-02 cung cấp phiên, chủ sở hữu và địa chỉ. UC-19 và UC-20 dùng dữ liệu được phép xem; lỗi gợi ý không được chặn đặt hàng. Các quyền cụ thể theo 04.07, không cấp thêm quyền qua tài liệu này.

**Quy tắc chung:** dấu → chỉ chuyển đổi hợp lệ khi đạt điều kiện. Chuyển đổi không được mô tả thì từ chối hoặc chuyển xét ngoại lệ, không tự suy diễn. Mỗi thay đổi quan trọng ghi mã sự kiện, đối tượng, trạng thái trước/sau, người hoặc tác vụ, thời điểm, lý do và mã liên kết. Không ghi bí mật hoặc địa chỉ đầy đủ vào nhật ký.

## 2. WF01 – Quyền bán

Giữ nguyên các nhóm trạng thái ở 04.04. Không gộp việc xác minh hãng, hiệu lực hợp đồng, quyền của nhân viên và quyết định mở gian hàng thành một cờ.

| Từ → đến của gian hàng | Ai và điều kiện | Tác động |
|---|---|---|
| DRAFT → READY | Hãng được phân công gửi hồ sơ đủ thông tin và SKU hợp lệ | Chỉ xem trước |
| READY → DRAFT | Sàn yêu cầu bổ sung | Nêu mục cần sửa, chưa tính ưu đãi |
| READY → ACTIVE | Sàn duyệt khi hãng VERIFIED, đúng hợp đồng trực tiếp còn hiệu lực, có quản trị hợp lệ và SKU đủ điều kiện | Ghi mốc mở đầu tiên đúng một lần |
| ACTIVE → PAUSED | Sàn đình chỉ toàn gian hoặc mất điều kiện chung | Chặn bán mới, phân công xử lý đơn cũ |
| PAUSED → ACTIVE | Sàn duyệt lại sau khi hết tất cả lý do chặn và đủ điều kiện | Không đặt lại ưu đãi hoặc khôi phục phiên cũ |
| ACTIVE hoặc PAUSED → CLOSED | Sàn xác nhận chấm dứt | Giữ lịch sử, thu hồi lời mời, giao nghĩa vụ còn tồn |

Không đợi cập nhật PAUSED mới chặn bán. Kiểm tra tại máy chủ theo khoảng bắt đầu ≤ thời điểm xét < kết thúc. Chặn một SKU không tự đóng cả gian. Gia hạn nối tiếp đúng phạm vi không cần gián đoạn. CLOSED không mở lại trực tiếp; tái hợp tác cần xét duyệt mới, giữ định danh hãng.

## 3. WF02 – Chốt giỏ và giữ nguồn lực

Giỏ tạm không giữ tồn. Khi khách xác nhận, khóa hoặc cập nhật có điều kiện các bản ghi liên quan theo thứ tự ổn định. Kiểm tra lại giá, quyền bán, tồn và ngân sách. Tạo đơn tổng, đơn con, dòng hàng và toàn bộ khoản giữ trong cùng giao dịch dữ liệu. Nếu thiếu một món, hủy toàn bộ lần ghi, không tự bỏ món rồi thu tiền.

| Khoản giữ | Sự kiện | Tác động |
|---|---|---|
| Chưa có → HELD | Chốt thành công | Giữ SKU, suất ưu đãi phí và ngân sách cần thiết; lưu hạn giữ |
| HELD → CONSUMED | Thanh toán được xác nhận hợp lệ | Giảm tồn ghi nhận và lượng giữ đúng một lần; ghi nhận phần ưu đãi đã dùng |
| HELD → RELEASED | Hủy trước thu, thất bại xác định hoặc hết hạn khi chưa thu | Giảm lượng giữ, trả lại suất và ngân sách chưa dùng; không tăng tồn ghi nhận |

CONSUMED và RELEASED là hai kết quả loại trừ nhau. Ví dụ tồn ghi nhận 1, đang giữ 1 thì khả dụng 0. Khi bán, cả hai về 0; nếu nhả giữ, tồn ghi nhận vẫn là 1. Không cộng hàng vào kho lần nữa khi nhả giữ.

Phí thử nghiệm 8%, hoặc 6% khi còn đủ điều kiện theo 04.03. Giới hạn 60 ngày, 50 đơn con đã thanh toán và 3.000.000 đồng phí giảm mỗi hãng, dừng ở mốc đến trước. Phải xét cả lượng đang giữ khi có cạnh tranh. Không tái cấp suất đã dùng do hoàn. Lưu phân bổ gốc theo dòng và đơn vị, không tính lại tiền của giao dịch đã xác nhận.

## 4. WF03 – Thanh toán và kết quả chưa rõ

~~~mermaid
flowchart TD
    A["Chờ thanh toán"] --> B["Đang xử lý"]
    A --> C["Đã hủy hoặc hết hạn"]
    B --> D["Đã thu"]
    B --> E["Thất bại xác định"]
    B --> F["Chờ xác minh"]
    F --> D
    F --> E
    F --> G["Ngoại lệ cần đối chiếu"]
    G --> D
    G --> E
    G --> H["Cần hoàn khoản thu ngoại lệ"]
    H --> I["Đã hoàn khoản thu ngoại lệ"]
~~~

| Trạng thái giao dịch | Sự kiện và điều kiện | Kết quả |
|---|---|---|
| PENDING → PROCESSING | Chủ đơn xác nhận; còn hạn và đủ điều kiện | Ghi mã giao dịch chung. Không mở giao dịch thứ hai cho cùng lần chốt |
| PENDING → CANCELLED hoặc EXPIRED | Hủy, mất quyền bán hoặc hết hạn trước khi bắt đầu thu | Nhả giữ; không giao |
| PROCESSING → UNKNOWN | Backend chưa xác định kết quả | Tra cứu mã cũ, chặn giao và thu lại |
| PROCESSING hoặc UNKNOWN → SUCCEEDED | Xác nhận thành công hợp lệ khi còn quyền bán và khoản giữ hợp lệ | Ghi thu, tiêu thụ khoản giữ và mở xử lý đơn con trong cùng lần ghi |
| PROCESSING hoặc UNKNOWN → FAILED | Có kết quả chắc chắn không thu | Nhả giữ, không giao; nếu mua lại cần lần chốt mới |
| PROCESSING hoặc UNKNOWN → REVIEW | Hết hạn khi kết quả chưa rõ, hoặc bằng chứng thu mâu thuẫn điều kiện chốt | Tạm khóa xử lý; sàn đối chiếu, không tự giao hoặc thu thêm |
| REVIEW → FAILED | Xác minh chắc chắn không thu | Nhả giữ đúng một lần |
| REVIEW → SUCCEEDED | Xác minh giao dịch đã thu hợp lệ trong hạn, khoản giữ vẫn còn và chưa xử lý | Hoàn tất ghi nhận một lần theo thời điểm sự kiện gốc |
| REVIEW → REVERSAL_REQUIRED | Có thu nhưng không đủ điều kiện thực hiện đơn | Lưu khoản thu ngoại lệ, chặn giao, nhả phần còn giữ, chuyển WF07 hoàn toàn bộ về khách |
| REVERSAL_REQUIRED → REVERSED | Đã xác minh hoàn khoản thu ngoại lệ | Đóng ngoại lệ, không tạo doanh số hoặc khoản phải trả hãng |

**Phân biệt mất phản hồi với mất tiền:** nếu backend đã lưu SUCCEEDED nhưng trình duyệt mất mạng, không đổi giao dịch về UNKNOWN. Khách tra cứu lại mã cũ. Nếu chỉ biết đã quá hạn mà chưa biết đã thu hay chưa, không coi đó là bằng chứng thất bại. Đưa vào hàng chờ có người phụ trách; chưa tự nhả giữ cho tới khi đối chiếu. Cần chốt thời hạn xử lý hàng chờ trước triển khai.

Khi nhận thông báo thu muộn sau khi đã nhả giữ, giữ nguyên đơn đã đóng, lập hồ sơ REVIEW riêng gắn mã giao dịch gốc. Không khôi phục đơn hoặc bán lại tồn đã cấp cho khách khác. Hồ sơ riêng chỉ kết thúc bằng xác nhận không thu hoặc xử lý hoàn khoản thu ngoại lệ. Hoàn hàng thông thường không thay đổi trạng thái thu thành FAILED.

## 5. WF04 – Đơn con và yêu cầu hủy

Theo dõi số lượng trong dòng, không gán một trạng thái duy nhất cho cả dòng khi giao từng phần.

| Từ → đến | Điều kiện |
|---|---|
| WAITING_PAYMENT → READY | Hệ thống đã xác nhận thu hợp lệ |
| WAITING_PAYMENT → CANCELLED | Lần chốt bị hủy, hết hạn chưa thu hoặc kết thúc không giao |
| READY → PACKED | Hãng đóng đúng số lượng chưa phân kiện |
| READY hoặc PACKED → CANCEL_PENDING | Khách đề nghị hủy phần chưa bàn giao; lưu trạng thái trước, tạm chặn bàn giao phần đó |
| CANCEL_PENDING → CANCELLED | Được duyệt, loại khỏi kiện, phục hồi tồn nếu bán được và tạo nghĩa vụ hoàn tiền |
| CANCEL_PENDING → READY hoặc PACKED | Bị từ chối có lý do; khôi phục trạng thái phù hợp với kiện thực tế |
| PACKED → HANDED_OVER | Hãng bàn giao thành công, số lượng không đang chờ hủy; chuyển WF05 |

**Hủy và giao cùng lúc:** kiểm tra trạng thái cuối cùng trong cùng giao dịch cập nhật. Nếu bàn giao đã ghi trước, không hủy như hàng chưa gửi. Nếu yêu cầu hủy được ghi trước, chặn bàn giao phần đó cho đến quyết định. Không cho cả hai cùng thành công. Chưa có quy tắc duyệt thì giao sàn xử lý, không mặc định duyệt.

## 6. WF05 – Kiện hàng

1. Hãng tạo kiện CREATED từ các phần đã đóng của cùng một đơn con. Tổng số lượng phân vào các kiện đang xử lý không vượt lượng hợp lệ. Kiện rỗng sau khi hủy thì chuyển CANCELLED.
2. Khi bàn giao, đồng thời cập nhật phần hàng ở WF04 và kiện CREATED → IN_TRANSIT.
3. Tác vụ giao mô phỏng ghi IN_TRANSIT → DELIVERED hoặc DELIVERY_FAILED. Lưu mốc giao riêng cho các phần đã nhận để tính hạn trả.
4. DELIVERY_FAILED → IN_TRANSIT nếu giao lại, hoặc → RETURNING → RETURNED_TO_SENDER nếu hoàn về. Không ghi đã giao cho khách khi hàng hoàn về hãng. Kiểm tra hàng thực nhận và xử lý nghĩa vụ hoàn theo quyết định; không tự cộng tồn khi mới báo giao lỗi.

Đơn tổng là kết quả tổng hợp: chỉ báo đã giao toàn bộ phần không hủy khi có ít nhất một phần cần giao và tất cả phần đó đã giao. Nếu chỉ A đã giao, hiển thị A đã giao và trạng thái thực của B. Nếu mọi phần bị hủy, báo đã hủy kèm trạng thái hoàn tiền riêng.

## 7. WF06 – Trả hàng và tranh chấp

| Đối tượng | Luồng | Điều kiện |
|---|---|---|
| Yêu cầu trả | REQUESTED → AUTHORIZED hoặc REJECTED | Xác minh chủ đơn, thời hạn, lượng đã giao trừ lượng đã trả và đang xử lý; ghi lý do khi từ chối |
| Hàng trả | AUTHORIZED → RETURNING → RECEIVED → INSPECTED | Hãng ghi lượng thực nhận; phân loại từng phần đạt hoặc không đạt. Chỉ phần đạt mới nhập tồn bán được một lần |
| Quyết định | INSPECTED → APPROVED hoặc REJECTED | Ghi rõ lượng được duyệt và lý do; phần được duyệt chuyển WF07. Hàng lỗi có thể được hoàn nhưng không nhập lại tồn |
| Khiếu nại | OPEN → INVESTIGATING → RESOLVED → CLOSED | Sàn thẩm tra chứng cứ, ghi quyết định, đóng sau khi thực hiện xong nghĩa vụ được giao |

Tranh chấp là hồ sơ riêng có thể mở cả khi yêu cầu trả bị từ chối. Khi đang tranh chấp, chặn đối soát phần liên quan. Nếu sàn duyệt ngoại lệ, tạo quyết định có tham chiếu thay vì sửa lịch sử từ chối. Không dùng việc ngừng bán để từ chối tiếp nhận nghĩa vụ cũ.

## 8. WF07 – Hoàn tiền và điều chỉnh

- Tạo khoản hoàn PENDING theo phần đã duyệt, kiểm tra cả số đã hoàn và đang chờ để không vượt tiền đã thu. Khoản thu ngoại lệ ở WF03 không được tạo điều chỉnh hãng nếu chưa có khoản phải trả hãng.
- PENDING → PROCESSING → SUCCEEDED nếu mô phỏng xác nhận đã hoàn. Nếu lỗi xác định, chuyển FAILED rồi thử lại có kiểm soát trên cùng nghĩa vụ. Nếu chưa rõ, chuyển UNKNOWN và tra cứu trước khi thử lại. UNKNOWN chỉ sang SUCCEEDED hoặc FAILED khi có bằng chứng.
- Điều chỉnh hãng theo dõi riêng: PENDING → APPLIED. Nếu khách đã nhận tiền nhưng điều chỉnh chưa ghi, chỉ chạy lại phần điều chỉnh. Đơn vị hàng đã hoàn không được chọn lại cho lần hoàn khác.
- Sử dụng phân bổ gốc. Hoàn tiền khách theo số thực trả; đảo phí và khoản phải trả của đúng hãng. Lưu chi phí không thu hồi riêng. Không sửa kỳ đã chốt và không tính lại theo giá hiện tại.

## 9. WF08 – Đối soát

| Chuyển đổi | Điều kiện và tác động |
|---|---|
| PENDING → ELIGIBLE | Đã giao, hết hạn trả, không còn hồ sơ mở hoặc điều chỉnh chưa xử lý cho phần đó |
| ELIGIBLE → HELD | Phát sinh tranh chấp trước khi đưa vào kỳ; khi giải quyết xong xét lại điều kiện |
| HELD → ELIGIBLE hoặc VOID | Phần còn phải trả đủ điều kiện trở lại; phần không còn phải trả bị loại |
| PENDING hoặc ELIGIBLE → VOID | Phần đã hủy hoặc hoàn hết trước khi vào kỳ, có căn cứ điều chỉnh |
| ELIGIBLE → IN_BATCH | Khóa khoản theo hãng, gắn đúng một kỳ, kiểm tra lại trước xác nhận |
| IN_BATCH → PAID | Chỉ khi có kết quả chuyển tiền mô phỏng thành công; lỗi hoặc chưa rõ thì giữ trong kỳ và đối chiếu trước khi thử lại |

Nếu xuất hiện tranh chấp trong kỳ chưa chuyển, chặn chuyển phần đó; đề xuất MVP tạm dừng cả lệnh chuyển của hãng liên quan nếu không thể tách an toàn. Với kỳ đã chốt, ghi điều chỉnh riêng tham chiếu bản gốc; nếu hãng đã được trả thì theo dõi khoản cần thu hồi, không giả định đã thu lại.

## 10. Ca nghiệm thu kết hợp

| Mã | Tình huống | Kết quả bắt buộc |
|---|---|---|
| W01 | Hai khách tranh SKU cuối | Chỉ một lần giữ thành công, không âm tồn |
| W02 | Hãng B hết hiệu lực khi chưa bắt đầu thu giỏ A+B | Không tự thu phần A, nhả giữ cả hai, khách xác nhận giỏ mới |
| W03 | Backend đã ghi thu, khách mất phản hồi | Tra cứu lại trả cùng kết quả; không thu hoặc trừ tồn lần hai |
| W04 | Kết quả thu chưa rõ khi hết hạn | Chuyển REVIEW; không tự kết luận thất bại hoặc bàn giao |
| W05 | Xác nhận thu muộn sau khi nhả giữ | Không khôi phục đơn; đối chiếu và hoàn khoản thu ngoại lệ nếu có |
| W06 | Hủy và bàn giao cùng số lượng | Chỉ một yêu cầu được ghi trước; yêu cầu kia phải kiểm tra lại |
| W07 | A giao xong, B giao lỗi | Không báo toàn đơn đã giao, không khởi động hạn trả của B |
| W08 | Hàng lỗi được duyệt hoàn | Khách nhận đúng phần thực trả; không nhập hàng lỗi vào tồn bán được |
| W09 | Hoàn thành công, ghi điều chỉnh lỗi | Chỉ thử lại điều chỉnh, không hoàn khách lần hai |
| W10 | Hoàn sau khi đã trả hãng | Giữ nguyên kỳ gốc, một điều chỉnh có tham chiếu, không nhân đôi khi gửi lặp |

**Đối chiếu W08–W10 với AT06:** A 1.200.000, B 800.000, voucher sàn 100.000 chia 60.000 và 40.000, phí 8%, không tính vận chuyển và thuế. Hoàn hết B: khách nhận 760.000, đảo phí B 64.000 và khoản phải trả B 736.000. A vẫn nhận 1.104.000, phí A 96.000. Kiểm tra: 1.900.000 − 760.000 + 60.000 = 1.104.000 + 96.000.

**Cần chốt trước triển khai:** thời hạn giữ, thời hạn xử lý UNKNOWN và REVIEW, hạn trả, điều kiện duyệt hủy, phí giao và phí hoàn, quy tắc giải quyết tranh chấp trong kỳ. Tất cả ca trên chưa kiểm thử. Bước tiếp theo là phân bổ trách nhiệm các quy trình cho kiến trúc hệ thống.
