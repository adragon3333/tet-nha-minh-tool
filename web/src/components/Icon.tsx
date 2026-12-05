import { P, type IconName } from '../lib/icons';

export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return <svg className={`ic ${className}`} viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: P[name] }} />;
}
