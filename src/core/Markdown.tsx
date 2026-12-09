/* Markdown para mostrar (src/core/markdown.ts): quem usa diz se um link existe e o que o clique faz. */
import { blocksOf, inlineOf } from './markdown';

interface Props {
  body: string;
  /** O link aponta para algo que existe? (Os que não existem aparecem marcados.) */
  exists: (title: string) => boolean;
  onLink: (title: string) => void;
  className?: string;
  linkClass?: string;
}

function Inline({ text, exists, onLink, linkClass }: { text: string; exists: Props['exists']; onLink: Props['onLink']; linkClass: string }) {
  return (
    <>
      {inlineOf(text).map((p, i) => {
        if (p.t === 'link') return <button key={i} type="button" className={`${linkClass}${exists(p.target) ? '' : ' missing'}`} title={p.target} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onLink(p.target); }}>{p.text}</button>;
        if (p.t === 'strong') return <strong key={i}>{p.text}</strong>;
        if (p.t === 'em') return <em key={i}>{p.text}</em>;
        if (p.t === 'code') return <code key={i}>{p.text}</code>;
        return <span key={i}>{p.text}</span>;
      })}
    </>
  );
}

export function Markdown({ body, exists, onLink, className = 'md', linkClass = 'pn-link' }: Props) {
  const I = (text: string) => <Inline text={text} exists={exists} onLink={onLink} linkClass={linkClass} />;
  return (
    <div className={className}>
      {blocksOf(body).map((b, i) => {
        if (b.k === 'hr') return <hr key={i} />;
        if (b.k === 'code') return <pre key={i}><code>{b.text}</code></pre>;
        if (b.k === 'tasks') return <ul key={i} className="md-tasks">{b.items.map((it, j) => <li key={j} className={it.done ? 'done' : undefined}><span className="md-check" aria-label={it.done ? 'feita' : 'a fazer'}>{it.done ? '☑' : '☐'}</span> {I(it.text)}</li>)}</ul>;
        if (b.k === 'ul' || b.k === 'ol') { const L = b.k; return <L key={i}>{b.items.map((it, j) => <li key={j}>{I(it)}</li>)}</L>; }
        if (b.k === 'quote') return <blockquote key={i}>{I(b.text)}</blockquote>;
        const T = b.k as 'h1' | 'h2' | 'h3' | 'p';
        return <T key={i}>{I((b as { text: string }).text)}</T>;
      })}
    </div>
  );
}
