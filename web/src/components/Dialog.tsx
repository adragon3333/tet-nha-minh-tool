import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Hộp thoại dùng khung hộp lớn MYTOOL (giống hộp chi tiết video), nội dung trải hết chiều ngang */
export function Dialog({ title, onClose, children, width }: { title: ReactNode; onClose: () => void; children: ReactNode; width?: number }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="hop-lon-lop mo-vao hien" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="hop-lon" style={width ? { width: `min(${width}px,100%)` } : undefined}>
        <div className="hop-lon-dau"><div className="hop-lon-tieu">{title}</div><button className="dong-x" onClick={onClose} title="Đóng (Esc)"><Icon name="x" /></button></div>
        <div className="hop-lon-than" style={{ display: 'block' }}>{children}</div>
      </div>
    </div>
  );
}
