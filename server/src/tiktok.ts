// Phân tích dữ liệu video TikTok (itemStruct) — dùng cho /api/ingest từ extension và ghi video kênh mình.
import fs from 'node:fs';
import path from 'node:path';
import { IMG, classifyLine, today, type CartProduct, type Config, type VideoRec } from './lib.js';

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

/* eslint-disable @typescript-eslint/no-explicit-any -- itemStruct của TikTok không có schema chính thức */
type Item = any;

export const bigIdsToStrings = (s: string) => s.replace(/"(product_id|seller_id|id)":(\d{15,})/g, '"$1":"$2"');

export function parseProducts(anchors: Item[] | undefined): CartProduct[] {
  const out: CartProduct[] = [];
  for (const a of anchors || []) {
    let arr: Item;
    try { arr = JSON.parse(bigIdsToStrings(a.extra || '[]')); } catch { continue; }
    if (!Array.isArray(arr)) continue;
    for (const el of arr) {
      let p: Item;
      try { p = JSON.parse(bigIdsToStrings(el.extra || '{}')); } catch { continue; }
      if (!p.product_id) continue;
      const cats: string[] = (p.categories || []).map((c: Item) => c.category_name);
      out.push({
        id: String(p.product_id),
        title: p.title || el.keyword || '',
        shortTitle: el.keyword || p.elastic_title || '',
        image: p.cover_url || (p.img_url || [])[0] || '',
        category: cats[cats.length - 1] || '',
        categoryPath: cats.join(' › '),
        sellerId: String(p.seller_id || ''),
        price: p.price || 0,
        source: p.source || 'TikTok Shop',
      });
    }
  }
  return out;
}

export async function download(url: string | undefined, file: string) {
  if (!url || fs.existsSync(file)) return false;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://www.tiktok.com/' } });
    if (!r.ok) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    return true;
  } catch { return false; }
}

// WebVTT → "[0:03] câu thoại" mỗi dòng, gộp dòng trùng liên tiếp
export function vttToText(vtt: string) {
  const out: string[] = [];
  let ts = '';
  for (const line of vtt.split(/\r?\n/)) {
    const m = line.match(/^(\d{2}):(\d{2}):(\d{2})\.\d{3}\s+-->/) || line.match(/^(\d{2}):(\d{2})\.\d{3}\s+-->/);
    if (m) { const s = m.length === 4 ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2]; ts = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; continue; }
    const t = line.replace(/<[^>]+>/g, '').trim();
    if (!t || t === 'WEBVTT' || /^\d+$/.test(t) || /^(Kind|Language):/i.test(t)) continue;
    if (out.length && out[out.length - 1].endsWith(t)) continue;
    out.push(`[${ts}] ${t}`);
  }
  return out.join('\n');
}

function captionUrl(it: Item): string {
  const caps: { lang?: string; url?: string }[] = [
    ...(it.video?.claInfo?.captionInfos || it.claInfo?.captionInfos || []).map((c: Item) => ({ lang: c.language, url: c.url })),
    ...(it.video?.subtitleInfos || []).map((s: Item) => ({ lang: s.LanguageCodeName, url: s.Url })),
  ];
  return (caps.find(c => /vi/i.test(c.lang || '')) || caps[0])?.url || '';
}

export async function fetchTranscript(url: string) {
  if (!url) return '';
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://www.tiktok.com/' } });
    return r.ok ? vttToText(await r.text()) : '';
  } catch { return ''; }
}

/** Video vừa quét (chưa gộp vào kho): có thêm link ảnh bìa / slide / phụ đề để tải */
export interface ScannedVideo extends VideoRec { products: CartProduct[]; cover: string; slideImages: string[]; captionUrl: string }

// itemStruct → bản ghi video (chưa có transcript)
export function itemToVideo(it: Item): ScannedVideo {
  const st = it.stats || {}, st2 = it.statsV2 || {};
  const num = (a: unknown, b: unknown) => Number(a ?? b ?? 0);
  const imgs: string[] = (it.imagePost?.images || []).map((i: Item) => i.imageURL?.urlList?.[0]).filter(Boolean);
  return {
    id: String(it.id),
    url: `https://www.tiktok.com/@${it.author?.uniqueId}/video/${it.id}`,
    author: it.author?.uniqueId,
    authorName: it.author?.nickname,
    authorFollowers: it.authorStats?.followerCount || 0,
    desc: it.desc || '',
    hashtags: (it.textExtra || []).map((t: Item) => t.hashtagName).filter(Boolean),
    createTime: Number(it.createTime),
    duration: it.video?.duration || 0,
    music: it.music ? `${it.music.title} — ${it.music.authorName}` : '',
    originalSound: !!it.music?.original,
    isPhoto: !!it.imagePost,
    cover: it.video?.cover || it.video?.originCover || imgs[0] || '',
    slideImages: imgs,
    views: num(st.playCount, st2.playCount),
    likes: num(st.diggCount, st2.diggCount),
    comments: num(st.commentCount, st2.commentCount),
    shares: num(st.shareCount, st2.shareCount),
    saves: num(st.collectCount, st2.collectCount),
    products: parseProducts(it.anchors),
    captionUrl: captionUrl(it),
    slideTitles: it.imagePost?.title ? [it.imagePost.title] : [],
  };
}

// Gộp bản quét mới vào kho, tải ảnh bìa/sản phẩm/slide. Trả về bản ghi đã gộp.
export async function mergeVideo(db: Record<string, VideoRec>, v: ScannedVideo, src: string, config: Config, { transcript }: { transcript?: string } = {}) {
  const old: Partial<VideoRec> = db[v.id] || {};
  const snap = { at: Date.now(), views: v.views, likes: v.likes, saves: v.saves, shares: v.shares, comments: v.comments };
  const { cover, captionUrl: _cu, slideImages, ...rest } = v;
  const merged: VideoRec = {
    ...old, ...rest,
    sources: [...new Set([...(old.sources || []), ...String(src || '').split(',')].filter(Boolean))],
    firstSeen: old.firstSeen || today(),
    snapshots: [...(old.snapshots || []), snap].slice(-30),
    line: classifyLine(v.desc + ' ' + v.products.map(p => p.title).join(' '), config),
  };
  if (transcript !== undefined) merged.transcript = transcript;
  else if (old.transcript !== undefined) merged.transcript = old.transcript;
  await download(cover, path.join(IMG, 'v', v.id + '.jpg'));
  for (const p of v.products) await download(p.image, path.join(IMG, 'p', p.id + '.jpg'));
  // Bài ảnh (slide): chính các ảnh là nội dung → lưu như khung hình
  if (slideImages?.length && !old.frames) {
    let n = 0;
    for (const [i, u] of slideImages.slice(0, 12).entries()) if (await download(u, path.join(IMG, 'f', v.id, i + '.jpg'))) n++;
    if (n) merged.frames = n;
  }
  merged.products = v.products.map(({ image: _i, ...r }) => r);
  db[v.id] = merged;
  return merged;
}
