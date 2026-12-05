// Theo dõi video kênh mình đã đăng theo kịch bản → dạng D1–D6 nào win.
// Dùng: npm run theo-doi              quét lại số liệu video đã đăng dưới 7 ngày rồi in bảng
//       npm run theo-doi -- --bang    chỉ in bảng dạng nào win
import { printTable, refresh } from '../theo-doi.js';

try {
  if (!process.argv.includes('--bang')) await refresh();
  printTable();
} catch (e) { console.error((e as Error).message); process.exit(1); }
