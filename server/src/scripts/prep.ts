// Gom sản phẩm từ kho video, chấm điểm, xuất bản tóm tắt cho bước phân tích AI.
// Dùng: npm run prep  → data/products.json + data/brief/<hôm-nay>.json
import path from 'node:path';
import { DATA, cfg, classifyLine, readJSON, tagVideos, today, writeJSON, type VideoRec } from '../lib.js';

const config = cfg();
const own = readJSON<Record<string, unknown>>(path.join(DATA, 'kenh-minh.json'), {});   // video kênh mình không tính vào điểm sản phẩm thị trường
const videos = tagVideos(Object.values(readJSON<Record<string, VideoRec>>(path.join(DATA, 'videos.json'), {})).filter(v => !own[v.id]), config);
const now = Date.now() / 1000;

interface Gom {
  id: string; title: string; shortTitle?: string; category?: string; categoryPath?: string; sellerId?: string;
  videos: string[]; creators: Set<string>; views: number; wins: number; booming: number; likes: number; saves: number; newest: number;
}
const prods: Record<string, Gom> = {};
for (const v of videos) {
  for (const p of v.products || []) {
    const P = (prods[p.id] ||= {
      id: p.id, title: p.title, shortTitle: p.shortTitle, category: p.category, categoryPath: p.categoryPath,
      sellerId: p.sellerId, videos: [], creators: new Set(), views: 0, wins: 0, booming: 0, likes: 0, saves: 0, newest: 0,
    });
    P.videos.push(v.id);
    P.creators.add(v.author);
    P.views += v.views;
    P.likes += v.likes;
    P.saves += v.saves;
    if (v.tag === 'THẮNG') P.wins++;
    if (v.tag === 'ĐANG NỔ') P.booming++;
    P.newest = Math.max(P.newest, v.createTime);
  }
}

const list = Object.values(prods).map(P => {
  const ageDays = (now - P.newest) / 86400;
  const raw = Math.log10(P.views + 1) * 12 + P.wins * 12 + P.booming * 8 + P.creators.size * 4 +
    Math.min((P.saves / Math.max(P.views, 1)) * 400, 10) + Math.max(0, 10 - ageDays);
  return { ...P, creators: [...P.creators], creatorCount: P.creators.size, line: classifyLine(P.title + ' ' + P.category, config), rawScore: raw, score: 0 };
});
const max = Math.max(1, ...list.map(p => p.rawScore));
for (const p of list) p.score = Math.round((p.rawScore / max) * 100);
list.sort((a, b) => b.score - a.score);
writeJSON(path.join(DATA, 'products.json'), list);

// Bản tóm tắt cho AI: top sản phẩm + video bằng chứng + video kéo view thắng (không gắn giỏ)
const byId = Object.fromEntries(videos.map(v => [v.id, v]));
const slim = (v: VideoRec) => ({
  id: v.id, author: v.author, tag: v.tag, ageH: v.ageH, views: v.views, likes: v.likes, saves: v.saves,
  shares: v.shares, comments: v.comments, er: v.er, duration: v.duration, isPhoto: v.isPhoto,
  music: v.music, line: v.line, desc: (v.desc || '').slice(0, 500),
});
const thang = (v: VideoRec) => v.tag === 'THẮNG' || v.tag === 'ĐANG NỔ';
const brief = {
  date: today(),
  ngay_con_lai_den_tet: Math.ceil((new Date(config.kenh.ngay_tet + 'T00:00:00+07:00').getTime() - Date.now()) / 86400000),
  tong_video: videos.length,
  san_pham: list.slice(0, 25).map(p => ({
    id: p.id, title: p.title, category: p.categoryPath, line: p.line, score: p.score,
    views: p.views, wins: p.wins, booming: p.booming, creators: p.creatorCount,
    videos: p.videos.map(id => byId[id]).sort((a, b) => b.views - a.views).slice(0, 4).map(slim),
  })),
  video_keo_view_thang: videos.filter(v => !(v.products || []).length && thang(v)).sort((a, b) => b.views - a.views).slice(0, 15).map(slim),
  // Mọi video thắng / đang nổ, đủ nội dung để AI xào lại
  video_thang_day_du: videos.filter(thang).sort((a, b) => b.views - a.views).map(v => ({
    ...slim(v), desc: v.desc, followers: v.authorFollowers, winBar: v.winBar,
    transcript: v.transcript ?? null, cover: `dashboard/img/v/${v.id}.jpg`,
    gio_hang: (v.products || []).map(p => ({ id: p.id, title: p.title })),
  })),
  // Danh mục sản phẩm để gợi ý (id dùng cho san_pham_goi_y)
  danh_muc_san_pham: list.slice(0, 80).map(p => ({ id: p.id, title: p.title.slice(0, 90), line: p.line, score: p.score, views: p.views, wins: p.wins + p.booming, creators: p.creatorCount })),
};
writeJSON(path.join(DATA, 'brief', today() + '.json'), brief);
console.log(`Sản phẩm: ${list.length} · top: ${list.slice(0, 5).map(p => p.title.slice(0, 40)).join(' | ')}`);
console.log(`Brief: data/brief/${today()}.json (${brief.san_pham.length} sp, ${brief.video_keo_view_thang.length} video kéo view)`);
