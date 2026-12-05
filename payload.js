// Gom toàn bộ dữ liệu dashboard thành 1 object.
// Dùng chung cho: build.js (nhúng vào dashboard/index.html) và serve.js (GET /api/data cho app React trong web/).
const fs = require('fs');
const path = require('path');
const { DATA, cfg, readJSON, tagVideos } = require('./lib');

function buildPayload(){
  const config = cfg();
  const theoDoi = require('./theo-doi');
  const own = theoDoi.load();   // video kênh mình: để riêng, không trộn vào video thị trường
  const videos = tagVideos(Object.values(readJSON(path.join(DATA, 'videos.json'), {})).filter(v => !own[v.id]), config)
    .map(({ snapshots, ...v }) => ({ ...v, growth: (snapshots || []).map(s => [s.at, s.views]) }));
  const products = readJSON(path.join(DATA, 'products.json'), []);
  const aDir = path.join(DATA, 'analysis');
  const analyses = {};
  if (fs.existsSync(aDir)) for (const f of fs.readdirSync(aDir).filter(f => f.endsWith('.json')).sort())
    analyses[f.replace('.json', '')] = readJSON(path.join(aDir, f), null);
  // Bản "làm lại y trang" video mẫu: data/lam-lai/<video_id>.json
  const lDir = path.join(DATA, 'lam-lai');
  const lamLai = {};
  if (fs.existsSync(lDir)) for (const f of fs.readdirSync(lDir).filter(f => f.endsWith('.json'))) {
    const x = readJSON(path.join(lDir, f), null);
    if (x?.video_id && Array.isArray(x.shots)) lamLai[x.video_id] = x;
  }
  return { builtAt: Date.now(), kenh: config.kenh, lines: config.tuyen_noi_dung, rule: config.luat_thang_thua, promptCfg: config.prompt_video || {}, dangCfg: config.dang_kich_ban || {}, kenhMinh: theoDoi.summary(config), videos, products, analyses, lamLai };
}

module.exports = { buildPayload };
