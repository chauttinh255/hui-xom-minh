# Hụi Xóm Mình

App quản lý hụi cho xóm, chạy thẳng trên trình duyệt, không cần máy chủ.

- Chủ hụi tạo dây, ghi thăm, đánh dấu ai đã góp, xem lịch và mâm hụi.
- Mã QR VietQR cho từng kỳ góp, kèm số tiền và nội dung chuyển khoản.
- Mỗi hụi viên một **link riêng**: thấy mâm hụi, tên bà con, phần góp của mình. Không có số tài khoản của người khác (trừ người mình phải chuyển tiền) và không biết ai còn nợ.
- Có sao lưu / khôi phục sổ, mô phỏng lãi, kiểm tra trần lãi theo Nghị định 19/2019.

## Chạy và dựng lại

```bash
python3 build.py          # ghép src/ thành index.html (một file duy nhất)
npm install && npm test   # kiểm tra sổ cái và mã QR
pip install playwright && playwright install chromium
python3 tests/smoke.py https://chauttinh255.github.io/hui-xom-minh/
```

Sửa code trong `src/`, chạy `python3 build.py`, commit cả `index.html`. GitHub Pages phát hành từ nhánh `main`, thư mục gốc.

## Dữ liệu và riêng tư

- Sổ hụi lưu trong trình duyệt của chủ hụi (localStorage). Xóa dữ liệu trình duyệt là mất, hãy dùng **Sao lưu** sau mỗi kỳ.
- Link riêng chứa dữ liệu của người đó, nén trong phần sau dấu `#` nên không gửi lên máy chủ. Link không mật khẩu: ai cầm link là xem được phần đó. Gửi riêng từng người.
- Link là bản chụp tại lúc tạo. Sổ đổi thì gửi link mới.
- Thư mục `src/vendor/qrcode.js` là thư viện qrcode-generator (MIT, Kazuhiko Arase).

## Pháp lý (tham khảo)

Nghị định 19/2019/NĐ-CP: có văn bản thỏa thuận, sổ hụi, giấy biên nhận, lãi không quá 20%/năm. App chỉ hỗ trợ ghi chép và nhắc việc, không thu hay giữ tiền hộ.

## Đám mây (Supabase)

- Chủ hụi đăng nhập bằng email + mật khẩu (Supabase Auth). Sổ lưu trong bảng `hui_docs`, bật RLS: mỗi chủ hụi chỉ đọc/ghi sổ của mình.
- Link riêng của hụi viên dạng `#m=<token 12 ký tự>`. Token trỏ tới một "lát cắt" (`hui_shares`) chỉ gồm phần người đó được xem. Bảng này không đọc trực tiếp được; hụi viên chỉ gọi hàm `get_share(token)`.
- Sổ đổi thì lát cắt tự cập nhật. Chủ hụi bấm "Thu hồi" để khóa link ngay.
- Chưa đăng nhập vẫn dùng được như cũ (lưu trong trình duyệt). Đăng nhập lần đầu sẽ hỏi chuyển sổ trên máy lên đám mây.
- Schema: `supabase/schema.sql`. Khóa trong `src/sb.js` là khóa công khai (publishable), an toàn khi để trong mã nguồn; bảo mật nằm ở RLS.
- Kiểm thử luồng đám mây không cần tài khoản thật: `python3 tests/cloud_mock.py` (Supabase giả trong Playwright).
