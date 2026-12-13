# FRONTEND RULES - KIẾN TRÚC TÁCH BIỆT LOGIC VÀ GIAO DIỆN

## 1. Cấu trúc thư mục chuẩn (Bắt buộc tuân thủ)

```text
frontend/src/
├── api/                  # Lớp giao tiếp HTTP (chỉ gọi Axios, không chứa state React)
│   ├── axiosClient.ts    # Cấu hình baseURL, interceptor gắn Bearer token & xử lý lỗi 401
│   ├── auth.api.ts       # Các hàm gọi API xác thực (/auth/me, ...)
│   └── scan.api.ts       # Các hàm gọi API quét ảnh & lịch sử (/scans)
├── hooks/                # Lớp nghiệp vụ & State (Custom Hooks - tái sử dụng nhiều nơi)
│   ├── useAuth.ts        # Lấy thông tin user, kiểm tra trạng thái đăng nhập, logout
│   ├── useCameraInput.ts # Xử lý chọn file/mở camera, tạo preview URL, dọn dẹp bộ nhớ
│   ├── useScanUpload.ts  # Quản lý luồng nén ảnh -> gọi API quét -> cập nhật cache lịch sử
│   └── useScanHistory.ts # Lấy danh sách lịch sử, tính tổng calo, xóa bản ghi (TanStack Query)
├── utils/                # Các hàm thuần túy (Pure Functions - không phụ thuộc React)
│   ├── imageCompress.ts  # Nén ảnh bằng Canvas xuống dưới 1MB trước khi gửi lên server
│   ├── formatters.ts     # Format số calo (kcal), thời gian (phút/giây), quãng đường (km), ngày tháng
│   └── storage.ts        # Đọc/ghi/xóa token an toàn với localStorage
├── constants/            # Hằng số cấu hình dùng chung
│   └── config.ts         # Giới hạn dung lượng ảnh, key localStorage, route paths
├── context/              # Global State tối thiểu (chỉ dùng cho Auth)
│   └── AuthContext.tsx
├── types/                # Định nghĩa TypeScript interfaces
│   └── index.ts          # User, ScanRecord, ApiResponse, ScanResult
├── components/           # UI Components tái sử dụng (CHỈ RENDER GIAO DIỆN)
│   ├── common/           # Button, Spinner, EmptyState, ConfirmModal
│   ├── layout/           # Header, BottomNav, ProtectedRoute
│   └── scan/             # CameraBox, ScanResultCard, HistoryItem
└── pages/                # Các trang chính (Lắp ghép Hooks + Components)
    ├── LoginPage.tsx
    ├── AuthCallbackPage.tsx
    ├── ScanPage.tsx
    └── HistoryPage.tsx
```

---

## 2. Luật vàng: Cấm lẫn Logic vào hàm Render UI

### Các hành vi BỊ CẤM trong `components/` và `pages/`:

1. **Không** gọi trực tiếp `axios`, `fetch` hoặc `useQuery` / `useMutation` trong file `.tsx` giao diện — phải bọc vào một Custom Hook trong `hooks/`.
2. **Không** viết logic biến đổi dữ liệu phức tạp (nén ảnh, tính tổng mảng `.reduce()`, format ngày giờ, validate file) trong component — phải tách sang `utils/`.
3. **Không** viết hàm xử lý sự kiện dài quá 10 dòng trực tiếp trong JSX.
4. **Giới hạn độ dài file UI:** Một file component không vượt quá **150 dòng**. Nếu dài hơn, bắt buộc tách thành các component con trong `components/`.

### Ví dụ chuẩn: Sai vs Đúng

**❌ CÁCH VIẾT SAI (Lẫn logic nén ảnh, gọi API và state vào thẳng Component):**

```tsx
// ScanPage.tsx - KHÓ BẢO TRÌ, KHÔNG TÁI SỬ DỤNG ĐƯỢC
export function ScanPage() {
  const [loading, setLoading] = useState(false);
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Lẫn logic Canvas nén ảnh ngay trong giao diện...
    // Lẫn axios.post('/scans') ngay trong giao diện...
  };
  return <input type="file" onChange={handleFile} />;
}
```

**✅ CÁCH VIẾT ĐÚNG (Tách 3 lớp: Utils -> Hook -> UI Component):**

```tsx
// 1. utils/imageCompress.ts (Tái sử dụng ở mọi nơi cần xử lý ảnh)
export async function compressImage(
  file: File,
  maxWidth = 1280,
): Promise<File> {
  /* ... */
}

// 2. hooks/useScanUpload.ts (Tái sử dụng logic upload ở cả ScanPage lẫn Modal quét nhanh)
export function useScanUpload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rawFile: File) => {
      const compressed = await compressImage(rawFile);
      return scanApi.uploadAndScan(compressed);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["scans"] }),
  });
}

// 3. pages/ScanPage.tsx (Sạch 100%, chỉ nhận state & gắn sự kiện)
export function ScanPage() {
  const { mutate: scanImage, isPending, data: result, error } = useScanUpload();

  return (
    <div className="space-y-4">
      <CameraBox isLoading="{isPending}" onSelectFile="{scanImage}" />
      {result && <ScanResultCard data="{result}" />}
    </div>
  );
}
```

---

## 3. Quy chuẩn Thiết kế UI/UX (Mobile-First PWA)

- **Phong cách chủ đạo:** Dark-mode Glassmorphism (`bg-slate-950` nền chính, thẻ nổi dùng `bg-slate-900/70 backdrop-blur-md border border-white/10 rounded-2xl`).
- **Tối giản chữ, ưu tiên Icon & Số liệu:** Giao diện thiết kế cho màn hình điện thoại khi đang tập luyện; dùng icon `lucide-react` đi kèm con số lớn (`text-3xl font-bold`), tránh viết các đoạn văn hướng dẫn dài dòng.
- **Vùng bấm ngón tay cái (Thumb-friendly):** Các nút hành động chính (Chụp ảnh / Tải ảnh) và thanh điều hướng (`BottomNav`) đặt ở nửa dưới màn hình, chiều cao tối thiểu `48px` (`h-12`).
