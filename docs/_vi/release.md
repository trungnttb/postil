# Cách phát hành

[English](../release.md)

Bản đầu tiên phải tải lên bằng tay, vì API của store không tạo được mục mới. Từ bản sau, chỉ cần push tag là tự đẩy lên.

## Bản đầu tiên

1. Chuyển repo sang public. Form của store cần link tới chính sách quyền riêng tư nằm trong repo.
2. Chạy `npm run package`. File ZIP nằm trong `release/`.
3. Đăng ký ở [trang dành cho nhà phát triển](https://chrome.google.com/webstore/devconsole): đồng ý điều khoản, trả phí một lần, xác minh email liên hệ, bật xác minh hai bước, và khai bạn có phải là người kinh doanh (trader) hay không. Email của tài khoản không đổi được về sau.
4. Bấm **New item** và tải file ZIP lên.
5. **Store listing:** dán mô tả của từng ngôn ngữ từ `store/listing`. Tên và mô tả ngắn được lấy từ file ZIP. Category chọn Developer Tools. Tải ảnh từ `store/images`: năm ảnh chụp màn hình, `promo-small.png` và `promo-marquee.png`. Bản tiếng Việt có ảnh riêng, các ngôn ngữ khác dùng ảnh tiếng Anh. Mô tả phải viết thành câu: dòng chỉ liệt kê tên sản phẩm, ví dụ tên mọi loại sơ đồ được hỗ trợ, sẽ bị từ chối vì nhồi từ khoá.
6. **Privacy:** trả lời bằng nội dung trong `store/form.md`. Link chính sách quyền riêng tư: `https://github.com/trungnttb/postil/blob/main/docs/privacy.md`
7. **Distribution:** chọn public và mọi khu vực. **Test instructions:** dán phần ghi chú cho người duyệt trong `store/form.md`.
8. Gửi duyệt. Phần lớn được duyệt trong vài ngày, có khi vài tuần. Tài khoản mới và quyền truy cập nhiều trang làm việc duyệt lâu hơn.

## Microsoft Edge

Edge dùng đúng file ZIP đó. Đăng ký miễn phí. Các bản sau cũng phải tải lên bằng tay.

1. Đăng ký ở [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge) bằng tài khoản Microsoft cá nhân. Quốc gia và loại tài khoản (cá nhân hay công ty) không đổi được về sau.
2. Bấm **Create new extension** và tải file ZIP lên.
3. **Availability:** chọn public và mọi thị trường.
4. **Properties:** category chọn Developer tools. Website: `https://github.com/trungnttb/postil`. Support contact: `https://github.com/trungnttb/postil/issues`
5. **Privacy:** dán nội dung trong `store/form.md`, link chính sách quyền riêng tư giống ở trên.
6. **Store listings:** dán mô tả của từng ngôn ngữ từ `store/listing`, tải `logo-300.png`, hai ảnh quảng cáo và các ảnh chụp màn hình từ `store/images`. Nút **Duplicate** dưới mỗi ảnh chép ảnh đó sang các ngôn ngữ khác. Search terms không bắt buộc.
7. Bấm **Publish**, dán phần ghi chú cho người duyệt vào **Notes for certification**, rồi bấm **Publish** lần nữa. Microsoft duyệt trong tối đa bảy ngày làm việc.

Edge không duyệt tên hoặc mô tả có chữ Chrome, nên các bản mô tả chỉ viết "trình duyệt".

## Tự động đẩy lên store, cài đặt một lần

Workflow không cần lưu key của Google. Mỗi lần chạy, GitHub gửi cho Google thông tin xác nhận workflow thuộc repo nào; Google kiểm tra rồi cấp một token, hết hạn sau nhiều nhất một giờ.

Trên [Google Cloud](https://console.cloud.google.com), tạo một project rồi chạy các lệnh sau trong Cloud Shell. Thay `PROJECT_ID` ở lệnh đầu.

```bash
gcloud config set project PROJECT_ID
```

```bash
gcloud services enable chromewebstore.googleapis.com iam.googleapis.com cloudresourcemanager.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
```

```bash
gcloud iam service-accounts create postil-store
```

```bash
gcloud iam workload-identity-pools create github --location=global
```

```bash
gcloud iam workload-identity-pools providers create-oidc postil --location=global --workload-identity-pool=github --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping=google.subject=assertion.sub,attribute.repository=assertion.repository --attribute-condition="assertion.repository=='trungnttb/postil' && assertion.environment=='chrome-web-store'"
```

```bash
gcloud iam service-accounts add-iam-policy-binding "postil-store@$(gcloud config get project).iam.gserviceaccount.com" --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/$(gcloud projects describe "$(gcloud config get project)" --format='value(projectNumber)')/locations/global/workloadIdentityPools/github/attribute.repository/trungnttb/postil"
```

Sau đó:

1. Trong trang dành cho nhà phát triển, mở **Account** và thêm email của service account.
2. Trên GitHub, mở **Settings → Environments** và tạo `chrome-web-store`. Chỉ cho phép tag dạng `v*`. Nếu muốn mỗi lần đăng đều chờ bạn đồng ý thì thêm chính bạn vào mục required reviewers.
3. Trên GitHub, mở **Settings → Secrets and variables → Actions → Variables** và thêm:

| Biến | Giá trị |
|---|---|
| `CWS_ITEM_ID` | ID của extension, gồm 32 chữ cái |
| `CWS_PUBLISHER_ID` | Trang dành cho nhà phát triển → Publisher → Settings |
| `GCP_SERVICE_ACCOUNT` | `postil-store@PROJECT_ID.iam.gserviceaccount.com` |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/postil` |

Không giá trị nào ở trên là bí mật. Khi chưa có `CWS_ITEM_ID`, bước đẩy lên store được bỏ qua và push tag chỉ tạo bản phát hành trên GitHub.

## Các bản sau

1. Tăng số phiên bản: `npm version minor` (hoặc `patch`). Lệnh này tự commit và tạo tag.
2. Push cả hai: `git push --follow-tags`.

Workflow chạy toàn bộ test, tạo bản phát hành trên GitHub kèm file ZIP, tải đúng file đó lên store và gửi duyệt. Google duyệt xong thì bản mới đến tay người dùng.

Nếu bản mới xin thêm quyền, sửa `store/form.md` và tab Privacy trên trang dành cho nhà phát triển trước khi push tag. Nếu quyền mới thuộc loại Chrome phải hỏi người dùng, Chrome tắt extension trên máy họ cho tới khi họ bấm đồng ý.
