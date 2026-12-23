// Bộ dữ liệu mẫu shop-basic (tạo bằng chính app, xem KICH-BAN.md). Toàn bộ là dữ liệu giả.
import { fileURLToPath } from 'node:url';

export const FIXTURE_DIR = fileURLToPath(new URL('./db/', import.meta.url));
// id "Chi nhánh 1" do app sinh ra ở bước 1 (settings.json → branches.list[0].id)
export const CN1 = 'bmxspe22n';
