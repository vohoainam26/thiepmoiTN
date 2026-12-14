# Kết nối Google Sheets

Backend đã nằm trong `google-apps-script/Code.gs`. Thiệp sẽ lưu:

- `Invites`: danh sách khách mời và thông tin từng thiệp.
- `Responses`: tên người phản hồi, mã thiệp, tham dự/vắng mặt, emoji, lời chúc và thời gian gửi.
- `Invites` có thêm mã file và tên nhạc nền nếu Admin chọn nhạc. File nhạc nằm trong Google Drive của tài khoản triển khai Apps Script; khách nghe thông qua Web App khi mở thiệp.

## Triển khai với Google Sheet của dự án

`Code.gs` đọc ID Google Sheet từ Script Property `SPREADSHEET_ID` và dùng `SpreadsheetApp.openById(...)`, để Web App luôn ghi đúng tệp mà không công bố ID trong mã nguồn.

1. Mở Google Sheet cần lưu thiệp bằng tài khoản có quyền chỉnh sửa và sao chép ID nằm giữa `/d/` và `/edit` trong URL.
2. Vào `Extensions` → `Apps Script`.
3. Xóa nội dung mặc định trong trình soạn thảo, rồi dán toàn bộ nội dung file `google-apps-script/Code.gs`.
4. Bấm **Save**.
5. Vào **Project Settings** → **Script Properties**, thêm `SPREADSHEET_ID` với giá trị ID vừa sao chép.
6. Chọn **Deploy** → **New deployment**.
7. Chọn loại **Web app**.
8. Chọn:
   - **Execute as:** Me
   - **Who has access:** Anyone
9. Bấm **Deploy**, cấp quyền Google nếu được hỏi, rồi sao chép URL kết thúc bằng `/exec`.
10. Mở URL `/exec` trên trình duyệt: phải trả về JSON `ok: true` và `features: ["music"]`. Nếu báo thiếu `SPREADSHEET_ID` hoặc không mở được Sheet, sửa Script Property/quyền trước khi tiếp tục.
11. Mở `app-config.js`, dán URL vào `apiUrl`:

```js
window.APP_CONFIG = Object.freeze({
  apiUrl: "https://script.google.com/macros/s/MA_DEPLOYMENT_ID/exec",
});
```

12. Đưa lại toàn bộ thư mục website lên hosting và tạo link thiệp mới từ trang admin trên tên miền thật. Link tạo từ `localhost` chỉ mở được trên máy đó.

Các tab `Invites` và `Responses` sẽ tự động được tạo sau lần gửi đầu tiên. Không cần tự tạo tiêu đề cột.

Nếu sửa `Code.gs` sau khi đã triển khai, vào **Deploy** → **Manage deployments** → biểu tượng bút chì → chọn **New version** rồi cập nhật deployment. Chức năng nhạc cần phiên bản `Code.gs` mới và quyền truy cập Google Drive; Apps Script sẽ yêu cầu cấp quyền bổ sung khi triển khai.

Nhạc hỗ trợ MP3, M4A, OGG hoặc WAV tối đa 5 MB. Khi tạo thiệp có nhạc, trang Admin gửi file tới Apps Script để lưu vào Drive rồi ghi mã file vào `Invites`. Nếu chưa cấu hình Web App, Admin sẽ báo lỗi và không tạo link thiệp có nhạc, vì file trên máy Admin không thể tự phát trên thiết bị của khách.
