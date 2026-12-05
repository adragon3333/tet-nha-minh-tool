import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Máy chủ Node (serve.js, cổng 4527) giữ dữ liệu, ảnh, video và API.
// Khi chạy `npm run dev` (cổng 5173), mọi /api, /img, /vid được chuyển tiếp sang đó.
const API = 'http://127.0.0.1:4527';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // có dấu / ở cuối: '/vid' trơn sẽ khớp nhầm cả trang /video/<id>
    proxy: { '/api/': API, '/img/': API, '/vid/': API },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
