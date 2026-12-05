import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon';

type Toast = { id: number; text: string };
const Ctx = createContext<{ toast: (t: string) => void; copy: (t: string) => void }>({ toast: () => {}, copy: () => {} });

/** Khay thông báo góc phải dưới + copy vào bộ nhớ tạm */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setList(l => [...l, { id, text }]);
    setTimeout(() => setList(l => l.filter(t => t.id !== id)), 1600);
  }, []);
  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => toast('Đã copy vào bộ nhớ tạm'), () => toast('Không copy được — trình duyệt chặn'));
  }, [toast]);
  return (
    <Ctx.Provider value={{ toast, copy }}>
      {children}
      <div className="khay-toast">{list.map(t => <div key={t.id} className="toast"><Icon name="copy" />{t.text}</div>)}</div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
