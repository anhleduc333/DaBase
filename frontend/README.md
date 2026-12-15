# DaBase – Frontend

Ứng dụng React và TypeScript dùng Vite, Tailwind CSS và PostCSS. Hiện giao diện chỉ hiển thị trạng thái kết nối, chưa phải trang mua sắm.

## Chạy trên máy đã cài thư viện

Trong thư mục frontend, chạy:

```powershell
npm.cmd run dev
```

Mở [giao diện](http://localhost:5173/). Trong môi trường phát triển, Vite chuyển tiếp yêu cầu /api/ tới Django tại http://127.0.0.1:8000. Kiểm tra [API qua proxy](http://localhost:5173/api/v1/health/).

## Cấu trúc

| Tệp | Vai trò |
|---|---|
| src/main.tsx | Khởi tạo React |
| src/App.tsx | Hiển thị trạng thái và xử lý nút kiểm tra lại |
| src/api/client.ts | Gửi yêu cầu và xử lý lỗi HTTP |
| src/api/health.ts | Kiểm tra cấu trúc phản hồi của API |
| src/index.css | Kiểu hiển thị toàn cục |
| vite.config.ts | Vite và proxy phát triển |
| postcss.config.mjs | Tích hợp Tailwind CSS |

## Kiểm tra

Mở Terminal khác trong frontend:

```powershell
npm.cmd run build
npm.cmd run lint
npm.cmd audit
```

## Tương thích và bảo mật

Dự án đã kiểm thử Vite 7 với Rollup WASM trên Windows do Application Control chặn Rollup native. Giữ package-lock.json và kiểm thử lại khi đổi cấu hình.

Không đưa khóa bí mật vào mã giao diện. Khi không nhận được phản hồi API, không suy diễn rằng PostgreSQL đã ngừng hoạt động.

## Kế hoạch

Tách giao diện khỏi logic API, xây dựng thành phần tái sử dụng, hỗ trợ nhiều kích thước màn hình, ngôn ngữ và tiền tệ.
