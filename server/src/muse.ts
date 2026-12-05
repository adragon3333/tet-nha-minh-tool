// Cầu nối loopback (cổng 4528) tới API phiên của app DM AI Studio trên máy (127.0.0.1:18610).
// Trình duyệt không gọi thẳng được app (CORS) nên Xưởng gọi qua đây. API key do trang gửi kèm mỗi lần, cầu nối không lưu.
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import Fastify, { type FastifyError } from 'fastify';
import { DASH } from './lib.js';

export const MUSE_PORT = 4528;
const DESKTOP = 'http://127.0.0.1:18610';
const TASK = /^(TASK_[0-9a-f]{32})$/i;
const AUTH = /^Bearer [A-Za-z0-9_-]{20,120}$/;
// Thư mục kết quả mặc định của DM AI Studio (macOS / Windows) — chỉ cho tải video nằm trong đây
const OUTPUTS = [
  path.join(homedir(), 'Library', 'Application Support', 'DM AI Studio', 'outputs'),
  ...(process.env.APPDATA ? [path.join(process.env.APPDATA, 'DM AI Studio', 'outputs')] : []),
];
const VIDEO_TYPES: Record<string, string> = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm' };

class BridgeError extends Error { constructor(msg: string, public statusCode: number) { super(msg); } }

const desktop = (route: string, authorization: string, init: { method?: string; body?: string } = {}) => fetch(DESKTOP + route, {
  ...init,
  headers: { Authorization: authorization, ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
  redirect: 'error',
  signal: AbortSignal.timeout(8000),
});

interface Submission { prompt?: unknown; aspect_ratio?: unknown; duration?: unknown; native_audio?: unknown; product_id?: unknown; tiep_noi?: { product_id?: unknown; dang_id?: unknown } | null }

function checkSubmission(f: Submission) {
  if (!f || typeof f.prompt !== 'string' || !f.prompt.trim()
    || !['16:9', '9:16', '1:1', '4:3'].includes(f.aspect_ratio as string)
    || ![5, 6, 8, 10].includes(f.duration as number) || typeof f.native_audio !== 'boolean') {
    throw new BridgeError('Thông số video không hợp lệ.', 422);
  }
}

// Ảnh tham chiếu cho image-to-video: chỉ nhận mã, cầu nối tự tìm file trong thư mục dashboard của tool (không nhận đường dẫn tuỳ ý).
//   product_id → dashboard/img/p/<id>.jpg (ảnh sản phẩm thật)
//   tiep_noi   → { product_id, dang_id } → dashboard/vid/<id>/<D>-s1-last.jpg (khung cuối shot 1, để shot 2 nối liền)
// Gửi sang DM AI Studio dạng image_paths (khung nối tiếp đứng trước để làm khung đầu).
export async function referenceImages(f: Submission) {
  const paths: string[] = [];
  const add = async (file: string) => {
    try { if ((await stat(file)).isFile()) { paths.push(file); return; } } catch { /* thiếu file */ }
    throw new BridgeError('Thiếu ảnh tham chiếu: ' + path.relative(DASH, file), 422);
  };
  const t = f.tiep_noi;
  if (t !== undefined) {
    if (!t || !/^\d{10,25}$/.test(String(t.product_id)) || !/^D[1-9]$/.test(String(t.dang_id))) throw new BridgeError('Thông số nối tiếp không hợp lệ.', 422);
    await add(path.join(DASH, 'vid', String(t.product_id), `${t.dang_id}-s1-last.jpg`));
  }
  if (f.product_id !== undefined) {
    if (!/^\d{10,25}$/.test(String(f.product_id))) throw new BridgeError('Mã sản phẩm không hợp lệ.', 422);
    await add(path.join(DASH, 'img', 'p', `${f.product_id}.jpg`));
  }
  return paths.length ? { image_paths: paths } : {};
}

async function outputFile(location: unknown) {
  if (typeof location !== 'string' || !path.isAbsolute(location)) return null;
  try {
    const file = await realpath(location);
    if (!VIDEO_TYPES[path.extname(file).toLowerCase()]) return null;
    for (const r of OUTPUTS) {
      const root = await realpath(r).catch(() => null);
      if (!root) continue;
      const rel = path.relative(root, file);
      if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) continue;
      const info = await stat(file);
      return info.isFile() ? { file, size: info.size } : null;
    }
  } catch { /* không đọc được */ }
  return null;
}

/** origins: trang được phép gọi (dashboard + app React khi dev) */
export function museServer(origins: Set<string>) {
  const app = Fastify({ bodyLimit: 60000 });
  // Khai báo trước các route để route nào cũng dùng
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: 'Tuyến API không tồn tại.' }));
  app.setErrorHandler((err: FastifyError | BridgeError, _req, reply) => {
    if (err instanceof BridgeError) return reply.code(err.statusCode).send({ error: err.message });
    const fe = err as FastifyError;
    if (fe.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE') return reply.code(415).send({ error: 'Yêu cầu phải gửi JSON từ Xưởng.' });
    if (fe.statusCode === 413 || fe.statusCode === 400) return reply.code(fe.statusCode === 413 ? 413 : 422).send({ error: 'Thông số video không hợp lệ hoặc quá dài.' });
    return reply.code(503).send({ error: 'Không kết nối được API DM AI Studio. Hãy mở ứng dụng và bật Local API.' });
  });

  app.addHook('onRequest', async (req, reply) => {
    reply.header('Cache-Control', 'no-store').header('X-Content-Type-Options', 'nosniff');
    const origin = req.headers.origin || '';
    // Chặn DNS rebinding: chỉ nhận Host loopback đúng cổng; chỉ nhận trang của tool
    if (![`localhost:${MUSE_PORT}`, `127.0.0.1:${MUSE_PORT}`].includes(req.headers.host || '') || (origin && !origins.has(origin)))
      return reply.code(403).send({ error: 'Nguồn yêu cầu không hợp lệ.' });
    if (origin) reply.header('Access-Control-Allow-Origin', origin).header('Vary', 'Origin')
      .header('Access-Control-Allow-Headers', 'Authorization, Content-Type').header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') return reply.code(204).send();
  });
  const auth = (a?: string) => { if (!AUTH.test(a || '')) throw new BridgeError('Cần API key của DM AI Studio.', 401); return a!; };

  app.get('/api/muse/health', async (_req, reply) => {
    const r = await desktop('/health', '');
    const d = await r.json() as { engine?: string; accounts_count?: number };
    if (!r.ok || d.engine !== 'muse-browser-real') return reply.code(502).send({ error: 'API DM AI Studio chưa sẵn sàng.' });
    return { accounts_count: Number(d.accounts_count) || 0 };
  });

  app.get('/api/muse/connect', async (req, reply) => {
    const r = await desktop('/v1/models', auth(req.headers.authorization));
    return reply.code(r.status).send(r.ok ? { connected: true } : { error: 'API key không hợp lệ hoặc đã hết phiên.' });
  });

  app.post<{ Body: Submission }>('/api/muse/videos', async (req, reply) => {
    const a = auth(req.headers.authorization);
    if (!req.headers.origin || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) throw new BridgeError('Yêu cầu phải gửi JSON từ Xưởng.', 415);
    const f = req.body;
    checkSubmission(f);
    const body = { prompt: (f.prompt as string).trim(), aspect_ratio: f.aspect_ratio, duration: f.duration, native_audio: f.native_audio, ...(await referenceImages(f)) };
    const h = await desktop('/health', '');
    const local = await h.json() as { accounts_count?: number };
    if (!h.ok || !local.accounts_count) return reply.code(409).send({ error: 'Hãy đăng nhập và xác minh tài khoản Muse trong DM AI Studio.' });
    const r = await desktop('/v1/videos', a, { method: 'POST', body: JSON.stringify(body) });
    return reply.code(r.status).send(await r.json());
  });

  const task = async (id: string, a: string) => {
    if (!TASK.test(id)) throw new BridgeError('Tuyến API không tồn tại.', 404);
    const r = await desktop('/v1/videos/' + id, a);
    const d = await r.json() as { status?: string; progress?: number; local_path?: string; error?: string };
    if (!r.ok) throw new BridgeError(d.error || 'Không đọc được tác vụ.', r.status);
    return { d, output: d.status === 'completed' ? await outputFile(d.local_path) : null };
  };

  app.get<{ Params: { id: string } }>('/api/muse/videos/:id', async req => {
    const { d, output } = await task(req.params.id, auth(req.headers.authorization));
    return {
      status: d.status,
      progress: Math.max(0, Math.min(100, Number(d.progress) || 0)),
      downloadable: Boolean(output),
      error: d.status === 'Failed' || d.status === 'failed' ? 'Tác vụ gặp lỗi. Xem chi tiết trong hàng đợi DM AI Studio.' : '',
    };
  });

  app.get<{ Params: { id: string } }>('/api/muse/videos/:id/download', async (req, reply) => {
    const { output } = await task(req.params.id, auth(req.headers.authorization));
    if (!output) return reply.code(404).send({ error: 'Video chưa có trong thư mục kết quả mặc định của DM AI Studio.' });
    const ext = path.extname(output.file).toLowerCase();
    return reply.type(VIDEO_TYPES[ext]).header('Content-Length', output.size)
      .header('Content-Disposition', `attachment; filename="${req.params.id}${ext}"`).send(createReadStream(output.file));
  });

  return app;
}
