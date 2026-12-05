import { Link, useLocation } from 'react-router';
import { useData } from '../lib/api';
import { imgP } from '../lib/format';
import { allPrompts, fullPrompt, hasPrompts, kbText, shotLabel, shots, tagsTxt } from '../lib/prompt';
import { useToast } from '../lib/toast';
import type { Script } from '../lib/types';
import { Icon } from './Icon';

/** Chọn bản xào: mỗi bản là 1 link (…/ban-2), tải lại vẫn giữ bản đang xem */
export function VariantPicker({ list, idx, hrefOf }: { list: Script[]; idx: number; hrefOf: (j: number) => string }) {
  const { state } = useLocation();
  return (
    <div className="bt-luoi">
      {list.map((k, j) => (
        <Link key={j} className={`the-nho bt ${j === idx ? 'on' : ''}`} to={hrefOf(j)} state={state} replace>
          <div className="so-bt">BẢN {j + 1}{k.goc_nhin ? ' · ' + k.goc_nhin.toUpperCase() : ''}</div>
          <b>{k.ten}</b>
          <div className="h">{k.hook}</div>
        </Link>
      ))}
    </div>
  );
}

/** 1 kịch bản: hook, phân cảnh, prompt video từng cảnh, voice ElevenLabs, caption, nút copy */
export function ScriptView({ kb }: { kb?: Script }) {
  const { data, idx } = useData();
  const { copy } = useToast();
  if (!kb) return <div className="trong">Chưa có kịch bản.</div>;
  const pc = data?.promptCfg || {};
  const sp = kb.san_pham_id ? idx?.pById[kb.san_pham_id] : undefined;
  const coPrompt = hasPrompts(kb);
  return (
    <>
      <div className="kb-tieu">{kb.ten}</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
        {kb.dang && <span className="chip tim">{kb.dang}</span>}
        {kb.thoi_luong && <span className="chip"><Icon name="clock" /> {kb.thoi_luong}</span>}
        {kb.goc_nhin && <span className="chip xanh">{kb.goc_nhin}</span>}
        {sp && <span className="chip vang"><Icon name="cart" /> {sp.title.slice(0, 48)}</span>}
      </div>
      <div className="hook"><span className="nhan-h">HOOK 3S</span><span>{kb.hook}</span></div>
      <table className="bang">
        <thead><tr><th>Giây</th><th>Hình ảnh / cảnh quay</th><th>Lời thoại</th><th>Chữ trên màn hình</th></tr></thead>
        <tbody>{(kb.canh || []).map((c, i) => (
          <tr key={i}><td className="giay">{c.giay}{c.phan && <span className="phan">{c.phan}</span>}</td><td>{c.hinh}</td><td>{c.loi}</td><td className="chu-mh">{c.chu}</td></tr>
        ))}</tbody>
      </table>

      {coPrompt && (
        <div className="o-chu" style={{ whiteSpace: 'normal' }}>
          <h5><Icon name="film" /> Prompt tạo video AI · từng cảnh (clip 5–8s, 9:16, không chữ, không lời)</h5>
          {pc.cong_cu && <div className="mo nho" style={{ marginBottom: 8 }}>{pc.cong_cu}</div>}
          {(kb.canh || []).flatMap((c, i) => shots(c).map((p, j, a) => (
            <div key={`${i}-${j}`} className="the-nho" style={{ marginTop: 8, padding: '10px 12px' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                <span className="chip tranh hud">CẢNH {shotLabel(i, j, a.length)} · {c.giay}</span>
                {c.ref && kb.san_pham_id
                  ? <a className="chip vang" href={imgP(kb.san_pham_id)} download={`san-pham-${kb.san_pham_id}.jpg`} title="Tải ảnh sản phẩm thật làm khung đầu"><Icon name="cart" /> Image-to-video: dùng ảnh SP thật ↓</a>
                  : c.ref ? <span className="chip vang"><Icon name="cart" /> Dùng ảnh sản phẩm thật</span> : <span className="chip">Text-to-video</span>}
                <button className="nut" style={{ marginLeft: 'auto' }} onClick={() => copy(fullPrompt(pc, p, c.ref))}><Icon name="copy" /> Copy prompt</button>
              </div>
              <div className="terminal" style={{ maxHeight: 'none' }}>{p}</div>
            </div>
          )))}
          <div className="mo nho" style={{ marginTop: 8 }}>Khi copy, prompt tự ghép thêm phần <b>Style</b> (quay như thật bằng điện thoại) và <b>Avoid</b> (tránh chữ, tay méo, da nhựa, nhép môi…).</div>
        </div>
      )}

      {kb.voice && (
        <div className="o-chu" style={{ whiteSpace: 'normal' }}>
          <h5><Icon name="mic" /> Voice · ElevenLabs (làm riêng, không dùng tiếng của video AI)</h5>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
            <span className="chip tim">{kb.voice.giong}</span>{kb.voice.tag && <span className="chip hud">{kb.voice.tag}</span>}
          </div>
          {kb.voice.kich_ban && <>
            <div className="terminal" style={{ maxHeight: 'none' }}>{kb.voice.kich_ban}</div>
            <div className="hang-nut" style={{ marginTop: 8 }}><button className="nut on" onClick={() => copy(kb.voice!.kich_ban!)}><Icon name="copy" /> Copy lời voice</button></div>
          </>}
          {kb.voice.ghi_chu && <div className="ly-do"><Icon name="brain" /><span>{kb.voice.ghi_chu}</span></div>}
          {pc.voice && kb.voice.kich_ban && <div className="mo nho" style={{ marginTop: 8 }}>{pc.voice}</div>}
        </div>
      )}

      <div className="o-chu"><h5><Icon name="msg" /> Caption</h5>{kb.caption}{'\n\n'}<span style={{ color: 'var(--xanh)' }}>{tagsTxt(kb)}</span></div>
      {kb.cta && <div className="o-chu"><h5><Icon name="target" /> CTA / bình luận ghim</h5>{kb.cta}</div>}
      {kb.prompt_ai && !coPrompt && <div className="o-chu"><h5><Icon name="spark" /> Prompt AI (ảnh / video)</h5><div className="terminal" style={{ marginTop: 4 }}>{kb.prompt_ai}</div></div>}
      {kb.giong_doc && <div className="o-chu"><h5><Icon name="mic" /> Giọng đọc &amp; nhạc</h5>{kb.giong_doc}</div>}
      <div className="hang-nut">
        <button className="nut on" onClick={() => copy(kbText(pc, kb))}><Icon name="copy" /> Copy kịch bản</button>
        <button className="nut" onClick={() => copy((kb.caption || '') + '\n' + tagsTxt(kb))}><Icon name="copy" /> Copy caption</button>
        {coPrompt ? <button className="nut" onClick={() => copy(allPrompts(pc, kb))}><Icon name="film" /> Copy tất cả prompt cảnh</button>
          : kb.prompt_ai ? <button className="nut" onClick={() => copy(kb.prompt_ai!)}><Icon name="copy" /> Copy prompt AI</button> : null}
      </div>
    </>
  );
}
