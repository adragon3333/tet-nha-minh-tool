// Xưởng video: sản phẩm win → 6 kịch bản D1–D6 → mỗi kịch bản 2 shot × 10s → ghép thành 1 video 20s.
// Trạng thái: data/xuong.json. File video: dashboard/vid/<product_id>/<D>-s1.mp4, <D>-s2.mp4, <D>.mp4 (bản ghép).
// Dashboard (tab Xưởng) gửi prompt sang công cụ tạo video, tải file shot về đây; đủ 2 shot thì tự ghép bằng ffmpeg.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { DATA, readJSON, writeJSON } = require('./lib');

const FILE = path.join(DATA, 'xuong.json');
const VID = path.join(__dirname, 'dashboard', 'vid');
const TRANG_THAI = ['cho', 'hang', 'gui', 'dang', 'tai', 'xong', 'loi'];
const MAX_CLIP = 400e6;

const load = () => readJSON(FILE, {});
const save = db => writeJSON(FILE, db);
const pidOk = p => /^\d{10,25}$/.test(String(p || ''));
const dangOk = d => /^D[1-9]$/.test(String(d || ''));
const shotOk = s => s === 1 || s === 2;

function video(db, pid, d) {
  const sp = db[pid];
  if (!sp) throw new Error('Sản phẩm chưa có trong Xưởng');
  if (!dangOk(d)) throw new Error('Sai dạng video');
  sp.videos ||= {};
  return (sp.videos[d] ||= { shots: [{ status: 'cho' }, { status: 'cho' }] });
}

function them({ product_id, day }) {
  if (!pidOk(product_id)) throw new Error('Thiếu sản phẩm');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) throw new Error('Thiếu ngày phân tích');
  const db = load();
  db[product_id] ||= { product_id: String(product_id), day, addedAt: Date.now(), videos: {} };
  db[product_id].day = day;
  save(db);
  return db[product_id];
}

function bo({ product_id }) {
  const db = load();
  if (!db[product_id]) throw new Error('Sản phẩm không có trong Xưởng');
  delete db[product_id]; save(db);   // file video đã tạo vẫn giữ trong dashboard/vid
  return { product_id, removed: true };
}

// Cập nhật 1 shot (trạng thái, mã tác vụ, tiến độ, lỗi, prompt đã sửa)
function shot({ product_id, dang_id, shot: s, patch = {} }) {
  if (!shotOk(s)) throw new Error('Sai số shot');
  const db = load();
  const sh = video(db, product_id, dang_id).shots[s - 1];
  if (patch.status !== undefined) { if (!TRANG_THAI.includes(patch.status)) throw new Error('Sai trạng thái'); sh.status = patch.status; }
  if (patch.task !== undefined) { if (patch.task && !/^TASK_[0-9a-f]{32}$/i.test(patch.task)) throw new Error('Sai mã tác vụ'); sh.task = patch.task || undefined; }
  if (patch.progress !== undefined) sh.progress = Math.max(0, Math.min(100, Number(patch.progress) || 0));
  if (patch.error !== undefined) sh.error = String(patch.error || '').slice(0, 300) || undefined;
  if (patch.prompt !== undefined) sh.prompt = String(patch.prompt || '').slice(0, 6000) || undefined;
  if (patch.status === 'cho') { delete sh.task; delete sh.progress; delete sh.error; }
  sh.at = Date.now();
  save(db);
  return sh;
}

const magicOk = b => b.length > 12 && (b.toString('latin1', 4, 8) === 'ftyp' || b.readUInt32BE(0) === 0x1a45dfa3);

// Nhận file shot (body = bytes video). Đủ 2 shot → ghép.
function clip(req, q) {
  const pid = q.get('pid'), d = q.get('d'), s = Number(q.get('s'));
  if (!pidOk(pid) || !dangOk(d) || !shotOk(s)) return Promise.reject(new Error('Thiếu thông tin shot'));
  video(load(), pid, d);   // kiểm tra sản phẩm có trong Xưởng
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_CLIP) { reject(new Error('File quá lớn (tối đa 400MB)')); req.destroy(); } else chunks.push(c); });
    req.on('error', reject);
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      if (!magicOk(buf)) return reject(new Error('File không phải video mp4 / mov / webm'));
      const dir = path.join(VID, pid);
      fs.mkdirSync(dir, { recursive: true });
      const name = `${d}-s${s}.mp4`;
      fs.writeFileSync(path.join(dir, name), buf);
      if (s === 1) lastFrame(path.join(dir, name), path.join(dir, `${d}-s1-last.jpg`));   // khung cuối → khung đầu của shot 2
      const db = load();
      const v = video(db, pid, d);
      Object.assign(v.shots[s - 1], { status: 'xong', file: `vid/${pid}/${name}`, progress: 100, error: undefined, at: Date.now() });
      delete v.final;
      save(db);
      resolve({ pid, d, s });
    });
  });
}

// Lấy khung hình cuối của shot 1 làm khung đầu cho shot 2 (nối liền mạch khi công cụ nhận ảnh)
function lastFrame(src, out) {
  try { require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-sseof', '-0.2', '-i', src, '-frames:v', '1', '-q:v', '2', '-update', '1', out], { timeout: 30000 }); }
  catch { try { fs.unlinkSync(out); } catch {} }
}

function fpsOf(file) {
  try {
    const r = require('child_process').execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', file], { encoding: 'utf8', timeout: 15000 }).trim();
    const [a, b] = r.split('/').map(Number), v = b ? a / b : a;
    return v >= 15 && v <= 60 ? r : '30';
  } catch { return '30'; }
}

function ghep(pid, d) {
  const db = load();
  const v = video(db, pid, d);
  if (!v.shots.every(x => x.file)) return Promise.resolve(v);
  const dir = path.join(VID, pid);
  const out = path.join(dir, `${d}.mp4`);
  // Giữ đúng fps gốc của shot 1 (Muse ra 24fps): ép sang 30fps sẽ lặp khung → giật
  const fps = fpsOf(path.join(dir, `${d}-s1.mp4`));
  const fit = i => `[${i}:v]scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps},format=yuv420p[v${i}]`;
  const args = ['-y', '-loglevel', 'error', '-i', path.join(dir, `${d}-s1.mp4`), '-i', path.join(dir, `${d}-s2.mp4`),
    '-filter_complex', `${fit(0)};${fit(1)};[v0][v1]concat=n=2:v=1:a=0[v]`, '-map', '[v]', '-an',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', out];
  return new Promise(resolve => execFile('ffmpeg', args, { timeout: 180000 }, err => {
    const db2 = load();
    const v2 = video(db2, pid, d);
    if (err) v2.ghepLoi = /ENOENT/.test(err.message) ? 'Máy chưa có ffmpeg (brew install ffmpeg)' : 'Ghép lỗi: ' + String(err.message).slice(0, 200);
    else { v2.final = `vid/${pid}/${d}.mp4`; v2.finalAt = Date.now(); delete v2.ghepLoi; }
    save(db2);
    resolve(v2);
  }));
}

module.exports = { FILE, VID, load, them, bo, shot, clip, ghep };
