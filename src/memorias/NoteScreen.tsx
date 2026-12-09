/*
 * Memórias (1.1-c): a nota aberta. Escrever (o Markdown como está no arquivo) ou Ver (formatado), com Ctrl+E para
 * alternar; ao digitar [[ aparecem as notas para ligar; no painel da direita, quem cita esta nota e os links dela
 * (link para nota que não existe cria a nota ao clicar). O nome da nota é o nome do arquivo: mudar o nome atualiza os
 * links das outras notas.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as RKE } from 'react';
import { ArrowLeftRight, CornerDownLeft, Eye, FileText, Link2, PenLine, Plus, X } from 'lucide-react';
import { api, errorText } from '../api';
import { setPrefs, toast, useApp } from '../store';
import { Markdown } from '../core/Markdown';
import { PanelToggle, usePanelShortcut } from '../core/PanelToggle';
import { refreshObjects } from '../core/objects';
import { backlinksOf, findNote, linkQuery, suggest, targetsIn } from './links';
import { flushNote, openNote, renameOpen, setBody, setMode, setTags, useNote } from './state';
import './memorias.css';

/** Posição do cursor dentro da caixa de texto (para a lista de sugestões aparecer embaixo dele). */
function caretXY(ta: HTMLTextAreaElement, pos: number) {
  const s = getComputedStyle(ta); const div = document.createElement('div');
  for (const p of ['boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderLeftWidth', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize'] as const) div.style[p] = s[p];
  Object.assign(div.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', top: '0', left: '-9999px' });
  div.textContent = ta.value.slice(0, pos);
  const mark = document.createElement('span'); mark.textContent = '​'; div.appendChild(mark);
  document.body.appendChild(div);
  const r = { top: mark.offsetTop - ta.scrollTop + ta.offsetTop, left: mark.offsetLeft - ta.scrollLeft + ta.offsetLeft, line: parseFloat(s.lineHeight) || 22 };
  div.remove();
  return r;
}

/** Abre a nota pelo título; se não existe, cria com esse nome. */
async function goToTitle(title: string) {
  const all = useNote.getState().all;
  const hit = findNote(all, title);
  if (hit) { await openNote(hit.id); return; }
  try {
    const n = await api.notesCreate(title);
    toast(`“${n.title}” ainda não existia: criei a nota.`, 'info');
    void refreshObjects();
    await openNote(n.id);
  } catch (e) { toast(`Não foi possível criar “${title}”: ${errorText(e)}`, 'error'); }
}

function TagsEditor() {
  const tags = useNote((s) => s.tags);
  const [v, setV] = useState('');
  const add = () => {
    const t = v.trim().replace(/^#/, '').replace(/\s+/g, '-').slice(0, 60);
    setV('');
    if (t && !tags.some((x) => x.toLowerCase() === t.toLowerCase())) setTags([...tags, t]);
  };
  return (
    <div className="note-tags-edit" role="group" aria-label="Etiquetas">
      {tags.map((t) => (
        <span key={t} className="note-tag">#{t}<button type="button" aria-label={`Tirar a etiqueta ${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}><X size={11} /></button></span>
      ))}
      <input
        value={v} placeholder={tags.length ? 'mais uma' : 'Etiquetas: digite e Enter'} aria-label="Nova etiqueta" onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
          else if (e.key === 'Backspace' && !v && tags.length) setTags(tags.slice(0, -1));
        }}
        onBlur={add}
      />
    </div>
  );
}

function Title() {
  const note = useNote((s) => s.note)!;
  const [v, setV] = useState(note.title);
  useEffect(() => setV(note.title), [note.id, note.title]);
  const commit = async () => { if (v.trim() !== note.title && !(await renameOpen(v))) setV(useNote.getState().note?.title ?? v); };
  return (
    <input
      className="note-title" value={v} aria-label="Nome da nota" spellCheck={false} onChange={(e) => setV(e.target.value)}
      onBlur={() => { void commit(); }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } if (e.key === 'Escape') { setV(note.title); requestAnimationFrame(() => (e.target as HTMLInputElement).blur()); } }}
    />
  );
}

function Editor() {
  const note = useNote((s) => s.note)!;
  const body = useNote((s) => s.body);
  const all = useNote((s) => s.all);
  const ta = useRef<HTMLTextAreaElement>(null);
  const [sug, setSug] = useState<{ start: number; query: string; top: number; left: number; pick: number } | null>(null);
  const list = useMemo(() => (sug ? suggest(all, sug.query, note.id) : []), [sug, all, note.id]);
  /** Onde pôr o cursor depois de trocar o texto (ao escolher uma sugestão): aplicado logo após o React escrever no campo. */
  const nextCaret = useRef<number | null>(null);

  useEffect(() => { const t = ta.current; if (t && !body) t.focus(); }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const check = () => {
    const t = ta.current; if (!t || t.selectionStart !== t.selectionEnd) { setSug(null); return; }
    const q = linkQuery(t.value, t.selectionStart);
    if (!q) { setSug(null); return; }
    const p = caretXY(t, q.start);
    setSug((s) => ({ ...q, top: p.top + p.line, left: Math.min(p.left, t.clientWidth - 260), pick: s && s.start === q.start ? s.pick : 0 }));
  };
  const choose = (title: string) => {
    const t = ta.current; if (!t || !sug) return;
    const caret = t.selectionStart;
    const after = t.value.slice(caret);
    const close = after.startsWith(']]') ? 2 : 0;
    const text = `${t.value.slice(0, sug.start)}[[${title}]]${after.slice(close)}`;
    const at = sug.start + title.length + 4;
    nextCaret.current = at; setBody(text); setSug(null);
  };
  const onKey = (e: RKE<HTMLTextAreaElement>) => {
    if (!sug || !list.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const d = e.key === 'ArrowDown' ? 1 : -1; setSug({ ...sug, pick: (sug.pick + d + list.length) % list.length }); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(list[Math.min(sug.pick, list.length - 1)].title); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setSug(null); }
  };
  useLayoutEffect(() => {
    const t = ta.current;
    if (t && nextCaret.current !== null) { t.focus(); t.setSelectionRange(nextCaret.current, nextCaret.current); nextCaret.current = null; return; }
    if (sug) check();
  }, [body]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="note-editor">
      <textarea
        ref={ta} className="note-text" value={body} spellCheck aria-label="Texto da nota"
        placeholder={'Escreva em Markdown: # título, **negrito**, *itálico*, - lista, - [ ] tarefa.\nLigue outra nota com [[Nome da nota]].'}
        onChange={(e) => { setBody(e.target.value); requestAnimationFrame(check); }}
        onKeyDown={onKey} onKeyUp={(e) => { if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) check(); }}
        onClick={check} onBlur={() => window.setTimeout(() => setSug(null), 150)} onScroll={() => setSug(null)}
      />
      {sug && (
        <div className="note-suggest" role="listbox" aria-label="Notas para ligar" style={{ top: sug.top, left: Math.max(8, sug.left) }}>
          {list.map((n, i) => (
            <button key={n.id} type="button" role="option" aria-selected={i === sug.pick} className={i === sug.pick ? 'on' : undefined} onMouseDown={(e) => { e.preventDefault(); choose(n.title); }}>
              <FileText size={13} /> {n.title}
            </button>
          ))}
          {!list.length && <span className="note-suggest-none">{sug.query ? <>Nenhuma nota “{sug.query}”. Feche com ]] para criar o link; a nota é criada ao clicar nele.</> : 'Ainda não há outras notas.'}</span>}
          {!!list.length && <span className="note-suggest-hint"><CornerDownLeft size={11} /> liga · Esc fecha</span>}
        </div>
      )}
    </div>
  );
}

function SidePanel() {
  const note = useNote((s) => s.note)!;
  const body = useNote((s) => s.body);
  const all = useNote((s) => s.all);
  const back = useMemo(() => backlinksOf(all, note), [all, note]);
  const out = useMemo(() => targetsIn(body).map((t) => ({ title: t, note: findNote(all, t) })), [body, all]);
  return (
    <aside className="note-panel" aria-label="Ligações da nota">
      <h4><ArrowLeftRight size={13} /> Citado por <small>{back.length}</small></h4>
      {back.length ? (
        <ul>{back.map((n) => <li key={n.id}><button type="button" className="note-ref" onClick={() => { void openNote(n.id); }}><FileText size={13} /> {n.title}</button></li>)}</ul>
      ) : <p className="muted">Nenhuma nota cita esta ainda. Escreva [[{note.title}]] em outra nota.</p>}
      <h4><Link2 size={13} /> Links desta nota <small>{out.length}</small></h4>
      {out.length ? (
        <ul>{out.map((l) => (
          <li key={l.title}>
            <button type="button" className={`note-ref${l.note ? '' : ' missing'}`} title={l.note ? `Abrir ${l.note.title}` : `Criar a nota ${l.title}`} onClick={() => { void goToTitle(l.title); }}>
              {l.note ? <FileText size={13} /> : <Plus size={13} />} {l.title}{!l.note && <em> · criar</em>}
            </button>
          </li>
        ))}</ul>
      ) : <p className="muted">Sem links. Digite [[ para ligar outra nota.</p>}
    </aside>
  );
}

export function NoteScreen() {
  const note = useNote((s) => s.note);
  const mode = useNote((s) => s.mode);
  const body = useNote((s) => s.body);
  const all = useNote((s) => s.all);
  const open = useApp((s) => s.prefs.notePanelOpen !== false);
  const toggle = () => setPrefs({ notePanelOpen: !(useApp.getState().prefs.notePanelOpen !== false) });
  usePanelShortcut(toggle);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      const k = e.key.toLowerCase();
      if (k === 'e') { e.preventDefault(); setMode(useNote.getState().mode === 'ver' ? 'escrever' : 'ver'); }
      else if (k === 's') { e.preventDefault(); void flushNote(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!note) return null;
  return (
    <div className={`note-screen${open ? ' with-panel' : ''}`}>
      <div className="note-main-col">
        <div className="note-head">
          <Title />
          <div className="note-head-tools">
            <div className="hub-seg note-mode" role="group" aria-label="Modo (Ctrl+E)">
              <button type="button" className={mode === 'escrever' ? 'on' : undefined} aria-pressed={mode === 'escrever'} title="Escrever (Ctrl+E)" onClick={() => setMode('escrever')}><PenLine size={14} /> Escrever</button>
              <button type="button" className={mode === 'ver' ? 'on' : undefined} aria-pressed={mode === 'ver'} title="Ver formatado (Ctrl+E)" onClick={() => setMode('ver')}><Eye size={14} /> Ver</button>
            </div>
            <PanelToggle open={open} onToggle={toggle} label="Ligações" />
          </div>
        </div>
        <TagsEditor />
        {mode === 'escrever' ? <Editor /> : (
          <div className="note-view">
            {body.trim() ? <Markdown body={body} className="note-md" linkClass="note-link" exists={(t) => !!findNote(all, t)} onLink={(t) => { void goToTitle(t); }} />
              : <p className="muted">Nada escrito ainda. <button type="button" className="link-btn" onClick={() => setMode('escrever')}>Escrever</button></p>}
          </div>
        )}
      </div>
      {open && <SidePanel />}
    </div>
  );
}
