// Loopback bridge for the desktop DM AI Studio session API.
'use strict';

const http = require('node:http');
const { createReadStream } = require('node:fs');
const { realpath, stat } = require('node:fs/promises');
const path = require('node:path');
const { homedir } = require('node:os');
const { pipeline } = require('node:stream/promises');
const { cfg } = require('./lib');

const port = 4528;
const dashboardPort = cfg().dashboard.cong || 4527;
// dashboard cũ (4527) + app React khi chạy `npm run dev` (5173)
const origins = new Set(['localhost', '127.0.0.1'].flatMap(host => [dashboardPort, 5173].map(p => `http://${host}:${p}`)));
const desktop = 'http://127.0.0.1:18610';
const taskPattern = /^\/api\/muse\/videos\/(TASK_[0-9a-f]{32})(\/download)?$/i;
const defaultOutputs = path.join(homedir(), 'Library', 'Application Support', 'DM AI Studio', 'outputs');

function reply(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function requestDesktop(route, authorization, options = {}) {
  return fetch(desktop + route, {
    ...options,
    headers: { Authorization: authorization, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    redirect: 'error',
    signal: AbortSignal.timeout(8000)
  });
}

async function readSubmission(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 60000) {
      const error = new Error('Prompt quá dài.');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  const fields = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!fields || typeof fields.prompt !== 'string' || !fields.prompt.trim()
      || !['16:9', '9:16', '1:1', '4:3'].includes(fields.aspect_ratio)
      || ![5, 6, 8, 10].includes(fields.duration) || typeof fields.native_audio !== 'boolean') {
    throw new SyntaxError('Thông số video không hợp lệ.');
  }
  return {
    prompt: fields.prompt.trim(),
    aspect_ratio: fields.aspect_ratio,
    duration: fields.duration,
    native_audio: fields.native_audio,
    ...(await referenceImages(fields))
  };
}

// Ảnh tham chiếu cho image-to-video: chỉ nhận mã, cầu nối tự tìm file trong thư mục dashboard của tool (không nhận đường dẫn tuỳ ý).
//   product_id → dashboard/img/p/<id>.jpg (ảnh sản phẩm thật)
//   tiep_noi   → { product_id, dang_id } → dashboard/vid/<id>/<D>-s1-last.jpg (khung cuối shot 1, để shot 2 nối liền)
// Gửi sang DM AI Studio dạng image_paths (khung nối tiếp đứng trước để làm khung đầu).
async function referenceImages(fields) {
  const root = path.join(__dirname, 'dashboard');
  const paths = [];
  const add = async (file) => {
    try { if ((await stat(file)).isFile()) paths.push(file); } catch { throw new SyntaxError('Thiếu ảnh tham chiếu: ' + path.relative(root, file)); }
  };
  const t = fields.tiep_noi;
  if (t !== undefined) {
    if (!t || !/^\d{10,25}$/.test(String(t.product_id)) || !/^D[1-9]$/.test(String(t.dang_id))) throw new SyntaxError('Thông số nối tiếp không hợp lệ.');
    await add(path.join(root, 'vid', String(t.product_id), `${t.dang_id}-s1-last.jpg`));
  }
  if (fields.product_id !== undefined) {
    if (!/^\d{10,25}$/.test(String(fields.product_id))) throw new SyntaxError('Mã sản phẩm không hợp lệ.');
    await add(path.join(root, 'img', 'p', `${fields.product_id}.jpg`));
  }
  return paths.length ? { image_paths: paths } : {};
}

async function outputFile(location) {
  if (typeof location !== 'string' || !path.isAbsolute(location)) return null;
  try {
    const [root, file] = await Promise.all([realpath(defaultOutputs), realpath(location)]);
    const relative = path.relative(root, file);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return null;
    if (!['.mp4', '.mov', '.webm'].includes(path.extname(file).toLowerCase())) return null;
    const info = await stat(file);
    return info.isFile() ? { file, size: info.size } : null;
  } catch {
    return null;
  }
}

function server() {
  return http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const origin = req.headers.origin || '';
    if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(req.headers.host)
        || (origin && !origins.has(origin))) return reply(res, 403, { error: 'Nguồn yêu cầu không hợp lệ.' });
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
    const pathname = req.url.split('?')[0];
    const authorization = req.headers.authorization || '';
    const task = pathname.match(taskPattern);
    try {
      if (pathname === '/api/muse/health' && req.method === 'GET') {
        const response = await requestDesktop('/health', '');
        const data = await response.json();
        if (!response.ok || data.engine !== 'muse-browser-real') return reply(res, 502, { error: 'API DM AI Studio chưa sẵn sàng.' });
        return reply(res, 200, { accounts_count: Number(data.accounts_count) || 0 });
      }
      if (!/^Bearer [A-Za-z0-9_-]{20,120}$/.test(authorization)) return reply(res, 401, { error: 'Cần API key của DM AI Studio.' });
      if (pathname === '/api/muse/connect' && req.method === 'GET') {
        const response = await requestDesktop('/v1/models', authorization);
        return reply(res, response.status, response.ok ? { connected: true } : { error: 'API key không hợp lệ hoặc đã hết phiên.' });
      }
      if (pathname === '/api/muse/videos' && req.method === 'POST') {
        if (!origin || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
          return reply(res, 415, { error: 'Yêu cầu phải gửi JSON từ Xưởng.' });
        }
        const body = await readSubmission(req);
        const health = await requestDesktop('/health', '');
        const local = await health.json();
        if (!health.ok || !local.accounts_count) return reply(res, 409, { error: 'Hãy đăng nhập và xác minh tài khoản Muse trong DM AI Studio.' });
        const response = await requestDesktop('/v1/videos', authorization, { method: 'POST', body: JSON.stringify(body) });
        return reply(res, response.status, await response.json());
      }
      if (task && req.method === 'GET') {
        const response = await requestDesktop('/v1/videos/' + task[1], authorization);
        const data = await response.json();
        if (!response.ok) return reply(res, response.status, { error: data.error || 'Không đọc được tác vụ.' });
        const output = data.status === 'completed' ? await outputFile(data.local_path) : null;
        if (task[2]) {
          if (!output) return reply(res, 404, { error: 'Video chưa có trong thư mục kết quả mặc định của DM AI Studio.' });
          const ext = path.extname(output.file).toLowerCase();
          res.writeHead(200, {
            'Content-Type': { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm' }[ext],
            'Content-Length': output.size,
            'Content-Disposition': `attachment; filename="${task[1]}${ext}"`
          });
          await pipeline(createReadStream(output.file), res);
          return;
        }
        return reply(res, 200, {
          status: data.status,
          progress: Math.max(0, Math.min(100, Number(data.progress) || 0)),
          downloadable: Boolean(output),
          error: data.status === 'Failed' || data.status === 'failed' ? 'Tác vụ gặp lỗi. Xem chi tiết trong hàng đợi DM AI Studio.' : ''
        });
      }
      return reply(res, 404, { error: 'Tuyến API không tồn tại.' });
    } catch (error) {
      if (res.headersSent) return res.destroy();
      if (error instanceof SyntaxError || error.status === 413) return reply(res, error.status || 422, { error: 'Thông số video không hợp lệ hoặc quá dài.' });
      return reply(res, 503, { error: 'Không kết nối được API DM AI Studio. Hãy mở ứng dụng và bật Local API.' });
    }
  });
}

function start() {
  const bridge = server();
  bridge.on('error', error => {
    if (error.code === 'EADDRINUSE') {
      console.warn(`Cổng Xưởng Muse ${port} đang được sử dụng.`);
      return;
    }
    console.error('Không khởi động được Xưởng Muse:', error.message);
    process.exitCode = 1;
  });
  return bridge.listen(port, '127.0.0.1', () => console.log(`Xưởng Muse: http://127.0.0.1:${port}`));
}

if (require.main === module) start();
module.exports = { server, start, referenceImages };
