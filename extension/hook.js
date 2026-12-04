// Chạy trong trang TikTok (world MAIN): đọc các phản hồi API mà trang tự tải khi bạn lướt / tìm kiếm,
// lọc ra dữ liệu video (itemStruct) và chuyển cho relay.js. Không gửi thêm yêu cầu nào tới TikTok.
(() => {
  if (window.__tnmHook) return;
  window.__tnmHook = true;
  const API = /\/api\/(search\/(item|general|video)\/full|challenge\/item_list|post\/item_list|recommend\/item_list|related\/item_list|explore\/item_list|item\/detail|repost\/item_list)/;

  // Giữ phần cần thiết của itemStruct cho nhẹ
  const slim = it => ({
    id: it.id, desc: it.desc, createTime: it.createTime,
    author: it.author && { uniqueId: it.author.uniqueId, nickname: it.author.nickname },
    authorStats: it.authorStats && { followerCount: it.authorStats.followerCount },
    stats: it.stats, statsV2: it.statsV2,
    video: it.video && {
      duration: it.video.duration, cover: it.video.cover, originCover: it.video.originCover,
      playAddr: it.video.playAddr, downloadAddr: it.video.downloadAddr,
      subtitleInfos: it.video.subtitleInfos, claInfo: it.video.claInfo
    },
    claInfo: it.claInfo,
    music: it.music && { title: it.music.title, authorName: it.music.authorName, original: it.music.original },
    imagePost: it.imagePost && { title: it.imagePost.title, images: (it.imagePost.images || []).map(i => ({ imageURL: i.imageURL })) },
    anchors: it.anchors, textExtra: (it.textExtra || []).map(t => ({ hashtagName: t.hashtagName }))
  });
  const looksLikeItem = o => o && typeof o === 'object' && typeof o.id === 'string' && /^\d{15,}$/.test(o.id) && o.author && (o.stats || o.statsV2);
  function collect(obj, out, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 6) return;
    if (looksLikeItem(obj)) { out.push(slim(obj)); return; }
    for (const k in obj) collect(obj[k], out, depth + 1);
  }
  const emit = (items, api) => { if (items.length) window.postMessage({ __tnm: 'items', items, api, page: location.href }, location.origin); };
  const handle = (url, text) => {
    if (!API.test(url)) return;
    try { const out = []; collect(JSON.parse(text), out); emit(out, url.split('?')[0]); } catch {}
  };

  const of = window.fetch;
  window.fetch = async function (...args) {
    const res = await of.apply(this, args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
      if (API.test(url)) res.clone().text().then(t => handle(url, t)).catch(() => {});
    } catch {}
    return res;
  };
  const oOpen = XMLHttpRequest.prototype.open, oSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, url, ...r) { this.__tnmUrl = String(url); return oOpen.call(this, m, url, ...r); };
  XMLHttpRequest.prototype.send = function (...a) {
    if (API.test(this.__tnmUrl || '')) this.addEventListener('load', () => {
      try { handle(this.__tnmUrl, this.responseType === '' || this.responseType === 'text' ? this.responseText : JSON.stringify(this.response)); } catch {}
    });
    return oSend.apply(this, a);
  };

  // Dữ liệu dựng sẵn trong trang (trang video / hồ sơ khi tải lần đầu)
  const readSSR = () => {
    const el = document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');
    if (!el) return;
    try { const out = []; collect(JSON.parse(el.textContent).__DEFAULT_SCOPE__, out); emit(out, 'ssr'); } catch {}
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', readSSR) : readSSR();
})();
