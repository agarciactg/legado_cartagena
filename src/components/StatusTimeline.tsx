import { Icon } from './Icon';

export type TimelineState = 'done' | 'cur' | 'todo' | 'bad';
export interface TimelineItem {
  title: string;
  text?: string;
  state: TimelineState;
}

const srText: Record<TimelineState, string> = { done: 'completado', cur: 'en curso', todo: 'pendiente', bad: 'con observaciones' };

export function StatusTimeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="timeline" aria-label="Línea de tiempo de la solicitud">
      {items.map((it) => (
        <li key={it.title} className={`is-${it.state}`} aria-current={it.state === 'cur' ? 'step' : undefined}>
          <span className="tl-dot" aria-hidden="true">
            {it.state === 'done' && <Icon name="check" strokeWidth={3} />}
            {it.state === 'cur' && <i />}
            {it.state === 'bad' && <Icon name="x" strokeWidth={3} />}
          </span>
          <div>
            <p className="tl-title">
              {it.title} <span className="sr-only">({srText[it.state]})</span>
            </p>
            {it.text && <p className="tl-sub">{it.text}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
