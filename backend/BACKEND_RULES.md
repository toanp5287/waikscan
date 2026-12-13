# BACKEND RULES - KIẾN TRÚC PHÂN LỚP API

## 1. Luồng xử lý 1 chiều

Mọi request đi qua đúng 4 tầng, không được nhảy cóc:
`Routes` ➔ `Middlewares (Auth / Upload / Validate)` ➔ `Controllers` ➔ `Services` ➔ `Prisma / External APIs`

- **`routes/`**: Chỉ khai báo đường dẫn URL, gắn middleware và trỏ vào hàm controller.
- **`middlewares/`**:
  - `auth.middleware.ts`: Xác thực JWT từ header `Authorization: Bearer <token>`, gắn `req.userId`.
  - `upload.middleware.ts`: Dùng `multer.memoryStorage()`, chỉ chấp nhận MIME `image/jpeg`, `image/png`, `image/webp`, giới hạn `5MB`.
- **`controllers/`**: Nhận `req`, dùng `zod` kiểm tra dữ liệu, gọi `services/`, và trả response theo đúng chuẩn `{ success, message, data }`. Không chứa logic gọi Google API hay SQL/Prisma phức tạp.
- **`services/`**: Chứa toàn bộ logic nghiệp vụ độc lập, có thể gọi chéo lẫn nhau:
  - `gemini.service.ts`: Nhận `Buffer` ảnh + `mimeType`, ép Gemini trả về JSON Schema cố định (`calories`, `durationMinutes`, `distanceKm`, `confidence`).
  - `drive.service.ts`: Tìm hoặc tự tạo thư mục con theo email/ID user bên trong `GOOGLE_DRIVE_ROOT_FOLDER_ID`, upload buffer ảnh lên Drive, mở quyền xem công khai qua link và trả về `fileId` + `thumbnailUrl`.
  - `scan.service.ts`: Điều phối chạy song song `Promise.all([geminiService.analyze(...), driveService.upload(...)])` để giảm một nửa thời gian chờ, sau đó lưu vào PostgreSQL qua Prisma.

## 2. Quy tắc xử lý lỗi & Hiệu năng

- **Xử lý song song:** Không chạy tuần tự `await gemini()` rồi mới `await uploadDrive()`. Luôn dùng `Promise.all` cho hai tác vụ độc lập này.
- **Bắt lỗi tập trung:** Mọi hàm `async` trong controller đều đẩy lỗi về `next(error)` để `error.middleware.ts` xử lý thống nhất, tránh crash server khi Gemini hoặc Google Drive gặp sự cố mạng.
- **Không lộ chi tiết lỗi hệ thống:** Lỗi từ Prisma hoặc Google SDK phải được log ở server (`console.error`) và trả về thông báo tiếng Việt thân thiện cho client.
