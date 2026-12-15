# DaBase – Quy ước phát triển và quản lý mã nguồn

Đề xuất cho giai đoạn một người phát triển. Đây là quy ước làm việc, không phải cấu hình tự động của GitHub. Việc lưu tài liệu này không tạo nhánh, tag hay bản phát hành.

## 1. Phạm vi và cách đặt tên

Dùng tiếng Anh cho định danh trong mã nguồn và tiếng Việt cho hướng dẫn sử dụng. Viết tên thể hiện đối tượng hoặc hành động cụ thể. Không đổi tên hàng loạt các tệp hiện có chỉ để áp dụng quy ước mới.

| Thành phần | Quy ước | Ví dụ |
|---|---|---|
| Python: module, hàm, biến | snake_case | health_check, contract_status |
| Python: lớp và model | PascalCase, danh từ số ít | BrandContract |
| React: component và tệp chứa component | PascalCase | BrandCard.tsx |
| TypeScript: hàm và biến | camelCase | getHealth, isLoading |
| TypeScript: hook | use + PascalCase | useBrandCatalog |
| TypeScript: kiểu và interface | PascalCase | HealthResponse |
| Hằng số cấu hình | UPPER_SNAKE_CASE | DB_HOST |
| URL API | chữ thường, phân cách bằng dấu gạch nối, có dấu / cuối | /api/v1/health/ |
| Khóa JSON từ Django | snake_case | brand_id |
| Tài liệu chính | tên tiếng Anh viết hoa, đuôi .md | SETUP.md |

Các tên liên quan đến thương hiệu chỉ là ví dụ, chưa phải schema hoặc API đã triển khai. Không đổi tên tệp cấu hình mà công cụ yêu cầu.

## 2. Nhánh Git

Giữ main ở trạng thái có thể chạy và kiểm tra được. Chưa cần nhánh develop thường trực.

- **Tài liệu nhỏ:** có thể commit trực tiếp trên main sau khi rà soát. Đợt tài liệu nền tảng hiện tại có thể dùng cách này.
- **Tính năng mới, sửa lỗi hoặc thay đổi cấu trúc:** tạo một nhánh ngắn hạn cho từng mục tiêu. Dùng tiền tố feature/, fix/, refactor/ hoặc docs/ và tên ngắn dạng kebab-case.
- **Thay đổi rủi ro cao:** với phân quyền, dữ liệu, thanh toán hoặc migrations, ghi rõ tác động, cách kiểm tra và phương án phục hồi trước khi hợp nhất.

Ví dụ bắt đầu một tính năng sau khi đã lưu xong công việc hiện tại. Chỉ tiếp tục nếu Git báo cây làm việc sạch và từng lệnh thành công:

~~~powershell
git status
git switch main
git pull --ff-only origin main
git switch -c feature/brand-catalog
~~~

Nếu nhánh đã tồn tại, không tạo lại. Khi hoàn tất, kiểm tra thay đổi, commit trên nhánh rồi đẩy nhánh lên kho riêng tư. Ví dụ:

~~~powershell
git push -u origin feature/brand-catalog
~~~

Mở pull request vào main, ghi mục tiêu, cách kiểm thử và phần chưa kiểm thử. Tự rà soát khác biệt trước khi hợp nhất. Sau khi hợp nhất trên GitHub, chuyển về main và cập nhật bằng git pull --ff-only origin main. Nếu Git báo lịch sử phân kỳ, dừng để so sánh hai phía; không ép đẩy lên main.

## 3. Commit

Mỗi commit giải quyết một mục tiêu. Dùng tiêu đề tiếng Anh, động từ nguyên mẫu và cấu trúc:

~~~text
type(scope): short description
~~~

Phạm vi trong ngoặc có thể bỏ qua để nhất quán với các commit đầu tiên.

| Loại | Dùng khi | Ví dụ |
|---|---|---|
| feat | Thêm chức năng | feat(core): expose health endpoint |
| fix | Sửa lỗi hành vi | fix(frontend): clear stale health status |
| docs | Chỉ sửa tài liệu | docs: document project structure and local development |
| test | Bổ sung kiểm thử | test(core): cover database connection failure |
| refactor | Tổ chức lại mã, không đổi hành vi | refactor(api): extract response validation |
| chore | Bảo trì công cụ, cấu hình, thư viện | chore(frontend): pin build dependencies |

Các ví dụ chỉ minh họa cách đặt tên. Không ghi mật khẩu, token, thông tin khách hàng hoặc nội dung .env vào thông điệp commit, ảnh chụp hay nhật ký.

## 4. Kiểm tra trước khi commit

Thực hiện từ thư mục gốc. Trước khi chọn tệp:

~~~powershell
git status --short --untracked-files=all
git diff --stat
~~~

Lệnh git diff --stat không liệt kê nội dung tệp mới chưa được Git theo dõi. Đọc các tệp mới và dùng git add với đường dẫn cụ thể. Sau khi chọn tệp:

~~~powershell
git diff --cached --name-status
git diff --cached --stat
git diff --cached --check
git diff --cached
~~~

Kiểm tra cả nội dung, không chỉ số lượng tệp. Nếu cần bỏ một tệp khỏi danh sách chuẩn bị commit mà vẫn giữ bản trên máy, dùng git restore --staged với đúng đường dẫn tệp. Không chia sẻ toàn bộ bản diff khi chưa che thông tin nhạy cảm.

| Thay đổi | Kiểm tra tối thiểu |
|---|---|
| Chỉ tài liệu | Xem Markdown Preview, đường dẫn tương đối, ví dụ lệnh và thông tin bí mật |
| Frontend | Chạy npm.cmd run lint và npm.cmd run build trong frontend; kiểm tra luồng vừa sửa trên trình duyệt |
| Backend | Chạy python manage.py check trong backend với đúng môi trường ảo và kiểm thử hành vi liên quan |
| Kết nối API | Đối chiếu phản hồi trực tiếp, phản hồi qua Vite và giao diện khi thành công hoặc gặp lỗi |
| Cơ sở dữ liệu | Rà soát migration, kiểm thử trên dữ liệu tách biệt và chuẩn bị phục hồi trước thay đổi có rủi ro |

Không coi build hoặc kiểm tra cấu hình là kiểm thử toàn bộ sản phẩm. Ở mốc 662888c, chưa áp dụng migrations đầu tiên; cần chốt mô hình tài khoản trước.

Sau khi push thành công, kiểm tra git status và git log -1 --oneline --decorate. Đối chiếu mã commit trên GitHub nếu cần xác nhận bản từ xa. Nếu push bị từ chối, đọc nguyên nhân trước khi thử lại.

## 5. Phiên bản và mốc phát hành

Dùng mã commit để nhận diện công việc hằng ngày. Chỉ đặt tag khi có mốc cần tái tạo và đã ghi nhận kết quả kiểm thử.

Đề xuất định dạng vMAJOR.MINOR.PATCH cho toàn dự án, độc lập với phiên bản gói trong frontend/package.json và tiền tố /api/v1/.

| Mốc minh họa | Ý nghĩa đề xuất |
|---|---|
| v0.1.0 | Mốc thử nghiệm đầu tiên được chọn để trình diễn nội bộ |
| v0.1.1 | Sửa lỗi tương thích với mốc thử nghiệm trước |
| v0.2.0 | Bổ sung một nhóm chức năng mới trong giai đoạn thử nghiệm |
| v1.0.0 | Bản ổn định đầu tiên sau khi chốt phạm vi và tiêu chí nghiệm thu |

Trước v1.0.0, ghi rõ mọi thay đổi không tương thích. Từ v1.0.0, tăng MAJOR khi phá vỡ tương thích, MINOR cho tính năng tương thích và PATCH cho sửa lỗi tương thích. Không di chuyển tag đã công bố sang commit khác.

Mỗi mốc cần ghi: mã commit, chức năng thực sự chạy được, cách kiểm tra, giới hạn đã biết và thay đổi cấu hình hoặc dữ liệu nếu có. Chưa chọn phiên bản phát hành cho đợt tài liệu này.

## 6. Tài liệu liên quan

- [Tổng quan DaBase](../README.md)
- [Cài đặt trên Windows](SETUP.md)
- [Xử lý sự cố](TROUBLESHOOTING.md)
- [Phạm vi kiểm thử](../tests/README.md)
