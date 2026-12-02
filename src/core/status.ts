/*
 * Linha de status da shell (ADR-017, ADR-018): a resposta em forma de prompt (`> …`) que qualquer tela pode dar.
 * Aparece letra por letra, como num terminal (de uma vez com "reduzir movimento").
 */
import { create } from 'zustand';

export const useStatus = create<{ text: string }>(() => ({ text: '> pronto' }));

let timer = 0;
export function say(text: string) {
  window.clearInterval(timer);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { useStatus.setState({ text }); return; }
  let i = 0;
  useStatus.setState({ text: '' });
  timer = window.setInterval(() => {
    i++;
    useStatus.setState({ text: text.slice(0, i) });
    if (i >= text.length) window.clearInterval(timer);
  }, 14);
}
