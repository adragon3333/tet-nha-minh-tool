// Gom toàn bộ dữ liệu dashboard thành 1 object cho GET /api/data (app React trong web/).
import fs from 'node:fs';
import path from 'node:path';
import { DATA, cfg, readJSON, tagVideos, type VideoRec } from './lib.js';
import * as theoDoi from './theo-doi.js';
import * as yeuCau from './yeu-cau.js';

const jsonFiles = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : []);

export function buildPayload() {
  const config = cfg();
  const own = theoDoi.load();   // video kênh mình: để riêng, không trộn vào video thị trường
  const videos = tagVideos(Object.values(readJSON<Record<string, VideoRec>>(path.join(DATA, 'videos.json'), {})).filter(v => !own[v.id]), config)
    .map(({ snapshots, ...v }) => ({ ...v, growth: (snapshots || []).map(s => [s.at, s.views]) }));
  const products = readJSON<unknown[]>(path.join(DATA, 'products.json'), []);
  const aDir = path.join(DATA, 'analysis');
  const analyses: Record<string, unknown> = {};
  for (const f of jsonFiles(aDir)) analyses[f.replace('.json', '')] = readJSON(path.join(aDir, f), null);
  // Bản "làm lại y trang" video mẫu: data/lam-lai/<video_id>.json
  const lDir = path.join(DATA, 'lam-lai');
  const lamLai: Record<string, unknown> = {};
  for (const f of jsonFiles(lDir)) {
    const x = readJSON<{ video_id?: string; shots?: unknown } | null>(path.join(lDir, f), null);
    if (x?.video_id && Array.isArray(x.shots)) lamLai[x.video_id] = x;
  }
  return {
    builtAt: Date.now(), kenh: config.kenh, lines: config.tuyen_noi_dung, rule: config.luat_thang_thua,
    promptCfg: config.prompt_video || {}, dangCfg: config.dang_kich_ban || {}, kenhMinh: theoDoi.summary(config),
    videos, products, analyses, lamLai,
    yeuCau: yeuCau.load().filter(y => !y.huy), promptSp: yeuCau.ketQua(),
  };
}
