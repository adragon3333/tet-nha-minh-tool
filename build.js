// Dựng dashboard tĩnh: dashboard/index.html (nhúng sẵn dữ liệu, mở thẳng bằng trình duyệt cũng được).
// App React mới (web/) không cần bước này: lấy dữ liệu trực tiếp qua GET /api/data.
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./lib');
const { buildPayload } = require('./payload');

const payload = buildPayload();
const html = fs.readFileSync(path.join(ROOT, 'dashboard', 'template.html'), 'utf8')
  .replace('/*__DATA__*/null', JSON.stringify(payload).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(ROOT, 'dashboard', 'index.html'), html, 'utf8');
console.log(`Dashboard: ${payload.videos.length} video, ${payload.products.length} sản phẩm, ${Object.keys(payload.analyses).length} ngày phân tích → dashboard/index.html`);
