/*
 * Extensões ligadas (ADR-016), lidas das preferências. Hoje só o RPG: ligado (true), desligado (false) ou ainda não
 * decidido (undefined) — na primeira abertura desta versão o App decide pela pasta Planejador (tem campanhas → ligado).
 */
import { useMemo } from 'react';
import { useApp } from '../store';
import { isOffered, type ExtensionSwitches, type Offer } from './modules';

export function useExtensions(): ExtensionSwitches {
  const rpg = useApp((s) => s.prefs.rpg === true);
  return useMemo(() => ({ rpg }), [rpg]);
}

/** Algum módulo ligado oferece isto? (ex.: os blocos de RPG no Escritor) */
export function useOffered(offer: Offer): boolean {
  const on = useExtensions();
  return isOffered(offer, on);
}
