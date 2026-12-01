# TP91tool

Website bán dự án web và công cụ, chia sẻ AI skill và plugin, nhận yêu cầu làm web. Dự án dùng Next.js 16, Tailwind v4, shadcn/ui, Appwrite Cloud và Vercel.

- **Kho Dự án & Tool** tại `/marketplace` có tìm kiếm, lọc và đặt mua.
- **Tiện ích Web 0đ** tại `/tools` xử lý ảnh ngay trong trình duyệt.
- **Kho Skill & Plugin** tại `/skills` cho xem nội dung, sao chép lệnh cài và đếm lượt tải.
- **Nhận làm Web** tại `/services` cho ước tính phạm vi và gửi yêu cầu.
- **Admin** tại `/admin` quản lý catalog, đơn mua, yêu cầu làm web và banner theo quyền được cấp.
- **Telegram** có thể gửi thông báo khi nhận đơn hoặc yêu cầu mới.

## Cài đặt Appwrite

1. Tạo project Appwrite Cloud. Thêm Web Platform cho `localhost` và tên miền Vercel chính thức để dùng liên kết xác minh và khôi phục tài khoản.
2. Dùng khóa thiết lập tạm có các scope `databases.read`, `databases.write`, `tables.read`, `tables.write`, `buckets.read`, `buckets.write`. Đặt các biến `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID` và khóa tạm vào môi trường của lệnh `node scripts/setup-appwrite.mjs`.
3. Tạo khóa runtime với `rows.read`, `rows.write`, `sessions.write`, `users.write` và `files.write`. Tạo `.env.local` theo `.env.example` và thêm biến tương ứng vào Vercel. Đặt `APP_URL` trên Vercel thành origin production.
4. Để cấp quyền Super Admin, tạo và xác minh email `hoangphuc9102004@gmail.com` trong Appwrite Auth, rồi thêm bản ghi `admin_accounts` có email trùng tài khoản, `user_id` bằng ID tài khoản Auth, `role` là `super_admin` và `is_active` là `true`. Quyền của Admin con được cập nhật từ trang quản trị.
5. Nếu di chuyển từ Supabase, chạy [truy vấn xuất dữ liệu](scripts/export-supabase.sql) trên nguồn hoặc bản khôi phục cục bộ và lưu kết quả JSON bên ngoài repository. Giải nén bản sao Storage, rồi chạy `node scripts/import-appwrite.mjs <export.json> <thư mục catalog-banners>` bằng khóa di chuyển tạm có thêm `users.read` và `files.read`. Xác minh số lượng bản ghi, ảnh và quyền đăng nhập trước khi chuyển production.

## Chạy local và kiểm tra

```bash
npm ci
npm run dev
npx vitest run
npm run lint
npm run build
```

Thông tin liên hệ và cấu hình ước tính nằm tại `src/lib/site-config.ts`.
