# WALKSCAN - QUY ĐỊNH PHÁT TRIỂN DỰ ÁN (PROJECT RULES)

## 1. Kiến trúc & Công nghệ cố định

Không tự ý cài thêm hoặc thay thế các thư viện cốt lõi đã chốt:

- **Backend (`walkscan/backend`):** Node.js, Express, TypeScript, Prisma ORM (PostgreSQL - Neon), Multer (`memoryStorage`), `@google/genai` (`gemini-2.5-flash`), `googleapis` (Google OAuth2 + Google Drive API), `jsonwebtoken`, `zod`.
- **Frontend (`walkscan/frontend`):** React, Vite, TypeScript, Tailwind CSS v4, `@tanstack/react-query`, `axios`, `react-router-dom`, `lucide-react`, `vite-plugin-pwa`.

## 2. Nguyên tắc bất biến (Core Rules)

1. **Tách biệt tuyệt đối Logic và Giao diện (Separation of Concerns):**
   - Frontend: Cấm viết logic gọi API, nén ảnh, xử lý dữ liệu phức tạp hay regex bên trong file component render JSX. Toàn bộ logic phải nằm trong `hooks/`, `api/`, `utils/`.
   - Backend: Cấm viết logic gọi Gemini AI, Google Drive hoặc truy vấn Prisma trực tiếp trong `routes/` hay `controllers/`. Toàn bộ nghiệp vụ phải nằm trong `services/`.
2. **Cô lập phạm vi thay đổi:**
   - Khi chỉnh sửa UI/CSS, **tuyệt đối không** sửa đổi logic gọi API, custom hooks hay cấu trúc state.
   - Khi sửa Backend, giữ nguyên định dạng JSON trả về để không làm vỡ Frontend.
3. **TypeScript nghiêm ngặt:**
   - Cấm dùng `any` (trừ trường hợp bắt buộc ở middleware lỗi toàn cục và phải ép kiểu ngay).
   - Mọi dữ liệu đầu vào/đầu ra API đều phải có `interface` hoặc `type` rõ ràng.
4. **Bảo mật & Xử lý file:**
   - Tuyệt đối không hardcode API Key, Secret, Folder ID vào source code; đọc qua biến môi trường.
   - Ảnh upload từ client chỉ lưu tạm trên RAM (`multer.memoryStorage()`), đẩy thẳng lên Google Drive rồi giải phóng, **không** ghi file ảnh vào ổ cứng server.

## 3. Chuẩn giao tiếp API (API Contract)

Mọi endpoint từ Backend trả về Frontend phải tuân theo cấu trúc thống nhất:

```json
{
  "success": true,
  "message": "Mô tả ngắn gọn kết quả",
  "data": {}
}
```

Khi có lỗi (`4xx`, `5xx`), trả về HTTP status code tương ứng kèm:

```json
{
  "success": false,
  "message": "Thông báo lỗi rõ ràng bằng tiếng Việt để hiển thị cho người dùng"
}
```
