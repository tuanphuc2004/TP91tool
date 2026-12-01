# Làm lại trải nghiệm TP91tool

Ngày 01/12/2026

## Khảo sát

- Nhận diện hiện tại dùng logo TP91.tool, Plus Jakarta Sans cho tiếng Việt, nền sáng và xanh cobalt. Giữ nhận diện này cho các màn hình công khai.
- Trang chủ lặp lối vào kho ở đầu trang, dành gần trọn màn hình cho phần giới thiệu và lặp thông tin liên hệ trước footer. Thẻ Skill nổi bật dùng lại ảnh hero nên khó phân biệt từng khu vực.
- Các luồng chính đi qua `/marketplace`, `/tools`, `/skills` và `/services#request-form`. Giữ đường dẫn hiện có và cơ chế hiển thị Admin theo quyền.

## Thứ tự thực hiện

1. **Trang chủ và điều hướng.** Rút gọn phần giới thiệu, nhóm lối vào theo nhu cầu, đưa sản phẩm lên gần đầu trang, tổ chức lại danh sách Skill và phần ước tính. Kiểm tra menu mobile, bàn phím và các liên kết.
2. **Khám phá và chọn sản phẩm.** Tinh giản thẻ, làm rõ giá và nút mua hoặc tải. Đồng bộ thanh tìm kiếm, bộ lọc và trạng thái rỗng giữa kho sản phẩm và kho Skill.
3. **Hoàn thành tác vụ.** Sắp lại trang chi tiết, form dịch vụ, tiện ích ảnh và đăng nhập. Kiểm tra hành trình từ danh sách đến thao tác chính ở từng trang.

## Tiêu chí kiểm tra

- Bố cục rõ ở 320 px, 390 px và desktop. Văn bản tiếng Việt và nút không bị cắt.
- Có chỉ báo vị trí trong menu. Điều hướng và thao tác chính dùng được bằng bàn phím.
- Các đường dẫn đến kho, tiện ích, Skill và form dịch vụ mở đúng. Kiểm tra lint, test và build trước khi phát hành.

## Tiến độ

- Trang chủ và điều hướng đã hoàn thành ở đợt đầu.
- Hai kho dùng chung bộ lọc có tìm tiếng Việt không dấu, đếm kết quả và xóa bộ lọc. Thẻ và trang chi tiết làm rõ giá cùng nút mua hoặc tải.
- Bộ ước tính chuyển cấu hình vào form và đưa người dùng đến điểm bắt đầu. Tiện ích ảnh hiển thị vùng chọn tệp trước phần cấu hình. Điều khiển đăng nhập đã được chỉnh cho màn hình nhỏ.
