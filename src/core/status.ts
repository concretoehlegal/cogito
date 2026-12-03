/*
 * Linha de status da shell (ADR-018, ADR-019): a resposta curta que qualquer tela pode dar ("Abrindo Escrita",
 * "Finanças chega na versão 1.2"). Texto comum, de uma vez — o estilo de terminal fica só no quadro da constelação.
 */
import { create } from 'zustand';

export const useStatus = create<{ text: string }>(() => ({ text: 'Pronto' }));

export function say(text: string) {
  useStatus.setState({ text });
}

/** Dica ligada a uma tela (ex.: o planeta sob o mouse na Início): some ao sair dela, sem apagar a resposta de uma ação. */
let hinted = '';
export function hint(text: string) {
  hinted = text;
  say(text);
}
export function clearHint() {
  if (hinted && useStatus.getState().text === hinted) say('Pronto');
  hinted = '';
}
