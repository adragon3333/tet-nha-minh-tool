// Dựng dashboard tĩnh cũ: dashboard/index.html (nhúng sẵn dữ liệu, mở thẳng bằng trình duyệt cũng được).
// App React (web/) không cần bước này: lấy dữ liệu trực tiếp qua GET /api/data.
import fs from 'node:fs';
import path from 'node:path';
import { DASH } from './lib.js';
import { buildPayload } from './payload.js';

export function buildDashboard() {
  const tpl = path.join(DASH, 'template.html');
  if (!fs.existsSync(tpl)) return null;
  const payload = buildPayload();
  const html = fs.readFileSync(tpl, 'utf8').replace('/*__DATA__*/null', () => JSON.stringify(payload).replace(/</g, '\\u003c'));
  fs.writeFileSync(path.join(DASH, 'index.html'), html, 'utf8');
  return { videos: payload.videos.length, products: payload.products.length, days: Object.keys(payload.analyses).length };
}
