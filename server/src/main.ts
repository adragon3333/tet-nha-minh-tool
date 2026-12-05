// Chạy: cd server; npm run dev   (hoặc npm run build; npm start)
//   http://localhost:4527   app React (web/dist) + API — extension Chrome gửi dữ liệu về đây như cũ
//   http://127.0.0.1:4528   cầu nối DM AI Studio cho Xưởng
// Chỉ nghe trên máy này (127.0.0.1).
import { buildApp } from './app.js';
import { cfg } from './lib.js';
import { MUSE_PORT, museServer } from './muse.js';

const port = Number(process.env.PORT) || cfg().dashboard.cong || 4527;
// Trang được gọi cầu nối: máy chủ này + app React khi chạy `npm run dev` ở web/ (5173)
const origins = new Set(['localhost', '127.0.0.1'].flatMap(h => [port, 5173].map(p => `http://${h}:${p}`)));

const app = await buildApp();
await app.listen({ port, host: '127.0.0.1' });
console.log(`Tết Nhà Mình: http://localhost:${port}`);

const muse = museServer(origins);
try {
  await muse.listen({ port: MUSE_PORT, host: '127.0.0.1' });
  console.log(`Xưởng Muse: http://127.0.0.1:${MUSE_PORT}`);
} catch (e) {
  console.warn((e as NodeJS.ErrnoException).code === 'EADDRINUSE' ? `Cổng Xưởng Muse ${MUSE_PORT} đang được sử dụng.` : `Không khởi động được Xưởng Muse: ${(e as Error).message}`);
}
