/* Ponte tipada com o processo principal (arquivos locais, diálogos e exportação). */
import type { Book, BookMeta } from './model';
import type { Plan, PlanMeta } from './game/types';
import type { BoardDoc, BoardNode } from './core/board/model';

/** Tipos de objeto do registro (electron/core/workspace.cjs): livros (Escrita), campanhas (RPG), notas (Memórias, 1.1-c)
 *  e quadros (1.1-d). */
export type ObjectKind = 'livro' | 'campanha' | 'nota' | 'quadro';
export interface TrashItem { entry: string; id: string; kind: ObjectKind; title: string; trashedAt: number; legacy: boolean }

export interface ObjectEntry {
  id: string; kind: ObjectKind; module: 'writer' | 'rpg' | 'quadro'; title: string;
  /** Caminho relativo à pasta de dados (ex.: 'Livros/livro-…/livro.json'). */
  path: string;
  createdAt: number; updatedAt: number; formatVersion: number;
  favorite: boolean;
  /** Última vez que foi aberto neste computador (0 = nunca, desde a 1.0). */
  openedAt: number;
}

export interface BackupInfo { file: string; at: number; size: number }
export interface LibraryItem { id: string; title: string; file: string; size: number; addedAt: number; url: string }
export interface RefFile { name: string; size: number; addedAt: number; url: string }
export interface ImageRef { url: string; name: string }

/** Nota das Memórias (arquivo <dados>/Memorias/<título>.md). */
export interface NoteEntry {
  id: string; title: string; file: string; path: string; tags: string[]; body: string;
  /** Falso: nota criada fora do app, ainda sem o cabeçalho com o id. */
  hasHeader: boolean; tooBig: boolean; createdAt: number; updatedAt: number;
}

/** Peça de um quadro livre: as do motor e, nos cartões ligados a uma nota das Memórias, o id da nota (`note`). */
export interface QuadroNode extends BoardNode { note?: string }
/** Quadro livre (<dados>/Quadros/quadro-<id>/quadro.json). */
export interface QuadroDoc extends BoardDoc<QuadroNode> { version: 1; name: string; createdAt: number; updatedAt: number }
export interface QuadroMeta { id: string; name: string; createdAt: number; updatedAt: number; nodes: number; links: number; notes: number }

export interface CogitoApi {
  info(): Promise<{ dataDir: string; version: string; platform: string }>;
  openDataFolder(): Promise<void>;
  showInFolder(path: string): Promise<void>;
  readyToClose(): Promise<void>;
  setTheme(theme: 'dark' | 'light'): Promise<void>;
  onBeforeClose(fn: () => void): void;
  setSpellcheck(enabled: boolean): Promise<void>;
  setUiScale(scale: number): Promise<void>;
  copyText(text: string): Promise<void>;
  listFonts(): Promise<{ name: string; url: string }[]>;
  openFontsFolder(): Promise<void>;

  listBooks(): Promise<BookMeta[]>;
  loadBook(id: string): Promise<{ book: Book; recoveredFrom: string | null }>;
  saveBook(book: Book): Promise<{ savedAt: number }>;
  createBook(book: Book): Promise<Book>;
  renameBook(id: string, title: string): Promise<BookMeta>;
  deleteBook(id: string): Promise<{ where: string }>;
  listBackups(id: string): Promise<BackupInfo[]>;
  restoreBackup(id: string, file: string): Promise<Book>;
  backupNow(id: string): Promise<BackupInfo[]>;

  pickImages(bookId: string): Promise<ImageRef[]>;
  saveImage(bookId: string, name: string, bytes: Uint8Array): Promise<ImageRef>;
  readImage(url: string): Promise<Uint8Array>;

  listRefs(bookId: string): Promise<RefFile[]>;
  addRefs(bookId: string): Promise<RefFile[]>;
  removeRef(bookId: string, name: string): Promise<RefFile[]>;
  /** Abre o anexo no programa padrão; executáveis e scripts pedem confirmação antes (false = não abriu). */
  openRefExternal(bookId: string, name: string): Promise<boolean>;

  listLibrary(): Promise<LibraryItem[]>;
  addToLibrary(): Promise<LibraryItem[]>;
  renameLibraryItem(id: string, title: string): Promise<LibraryItem[]>;
  removeLibraryItem(id: string): Promise<LibraryItem[]>;

  planList(): Promise<PlanMeta[]>;
  /** Registro de objetos (1.0-e): livros e campanhas, com favorito e última abertura. */
  objectsList(): Promise<ObjectEntry[]>;
  objectsFavorite(id: string, on: boolean): Promise<boolean>;
  objectsTouch(id: string): Promise<void>;
  objectsDuplicate(kind: ObjectKind, id: string): Promise<{ kind: ObjectKind; id: string; title: string }>;
  /** Lixeira do COGITO (1.0-e): itens excluídos, restaurar, esvaziar (manda para a lixeira do sistema). */
  trashList(): Promise<TrashItem[]>;
  trashRestore(entry: string): Promise<{ kind: ObjectKind; id: string; title: string }>;
  trashEmpty(): Promise<number>;
  /**
   * Cópia de segurança antes da primeira abertura da 1.0 (ADR-004). 'feita' (com `fresh` se acabou de ser feita),
   * 'nada' (sem dados), 'sem-espaco' ou 'falhou' (tenta de novo na próxima abertura).
   */
  /** Configurações em arquivo (1.0-f): lidas na carga da página; `exists` falso = ainda não migradas do localStorage. */
  settingsInitial: { exists: boolean; values: Record<string, unknown>; migrated?: { from: string; at: number; keys: number } };
  settingsSet(patch: Record<string, unknown>): Promise<boolean>;
  settingsMigrate(values: Record<string, unknown>): Promise<{ migrated: boolean; values: Record<string, unknown> }>;
  backupRun10(): Promise<{ state: 'feita' | 'nada' | 'sem-espaco' | 'falhou'; fresh: boolean; dest?: string; files?: number; bytes?: number; need?: number; free?: number; motivo?: string }>;
  /** Memórias (1.1-c): todas as notas, com o texto (busca, etiquetas, "citado por"). */
  notesList(): Promise<NoteEntry[]>;
  notesLoad(id: string): Promise<NoteEntry>;
  /** Grava texto e etiquetas; se a nota mudou fora do app, o texto vai para uma nota de conflito (`conflict`). */
  notesSave(id: string, patch: { body?: string; tags?: string[] }): Promise<{ savedAt: number; conflict?: { id: string; title: string } }>;
  notesCreate(title?: string): Promise<{ id: string; title: string }>;
  /** Renomeia e atualiza os [[links]] das outras notas; `updated` = quantas mudaram. */
  notesRename(id: string, title: string): Promise<{ id: string; title: string; updated: number }>;
  notesOpenFolder(): Promise<void>;
  /** Exclui a nota (vai para a Lixeira do COGITO). */
  notesDelete(id: string): Promise<string>;
  boardsList(): Promise<QuadroMeta[]>;
  boardsLoad(id: string): Promise<QuadroDoc>;
  boardsSave(board: QuadroDoc): Promise<{ savedAt: number }>;
  boardsCreate(name?: string): Promise<QuadroMeta>;
  boardsRename(id: string, name: string): Promise<QuadroMeta>;
  /** Imagem arrastada ou colada: devolve o nome do arquivo na pasta imagens do quadro. */
  boardsPutFile(id: string, name: string, bytes: Uint8Array): Promise<string>;
  boardsPickImages(id: string): Promise<{ file: string; name: string }[]>;
  /** Exclui o quadro (vai para a Lixeira do COGITO). */
  boardsDelete(id: string): Promise<string>;
  planCreate(meta: { name: string; description?: string; icon?: string; color?: string }): Promise<PlanMeta>;
  planLoad(id: string): Promise<Plan>;
  planSave(plan: Plan): Promise<{ savedAt: number }>;
  planUpdateMeta(id: string, patch: { name?: string; description?: string; icon?: string; color?: string }): Promise<PlanMeta>;
  planPickCover(id: string): Promise<PlanMeta | null>;
  planRemoveCover(id: string): Promise<PlanMeta>;
  planPickImages(id: string): Promise<{ file: string; name: string }[]>;
  planPutFile(id: string, name: string, bytes: Uint8Array): Promise<string>;
  /** Exclui a campanha (vai para a Lixeira do COGITO); `discard` true manda direto para a lixeira do sistema. */
  planDelete(id: string, discard?: boolean): Promise<{ where: string }>;
  planOpenFolder(id?: string): Promise<void>;

  chooseExportPath(kind: 'pdf' | 'docx', defaultName: string): Promise<string | null>;
  printPdf(path: string): Promise<{ path: string; size: number }>;
  writeExport(path: string, bytes: Uint8Array): Promise<{ path: string; size: number }>;
}

declare global { interface Window { cogito: CogitoApi } }

export const api: CogitoApi = window.cogito;

/** Mensagem de erro limpa (sem o prefixo técnico do IPC). */
export function errorText(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  return raw.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
