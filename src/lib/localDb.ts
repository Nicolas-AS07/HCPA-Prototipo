// Utilidades para um "banco local" simples via localStorage
// Ativa quando VITE_USE_LOCAL_DB=true ou quando variáveis do Supabase não estiverem configuradas

import { Recado, Ferias } from '../types/database';
import { addDays, toISODate } from '../utils/dateUtils';

const SUPA_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPA_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const USE_LOCAL_DB: boolean =
  import.meta.env.VITE_USE_LOCAL_DB === 'true' ||
  !SUPA_URL || !SUPA_KEY ||
  SUPA_URL.includes('your-project');

export const todayISO = (): string => toISODate(new Date());

export function loadFromLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToLocalStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function genId(): string {
  // Usa crypto.randomUUID quando disponível
  const g = (globalThis as any);
  if (g?.crypto?.randomUUID) return g.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// Seeds
const FERIAS_KEY = 'localdb_ferias';
const RECADOS_KEY = 'localdb_recados';

export function ensureSeedRecados(): void {
  const existing = loadFromLocalStorage<Recado[]>(RECADOS_KEY, []);
  if (existing.length === 0) {
    saveToLocalStorage(RECADOS_KEY, []);
  }
}

export function ensureSeedFerias(): void {
  const existing = loadFromLocalStorage<Ferias[]>(FERIAS_KEY, []);
  if (existing.length > 0) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const mk = (
    nome: string,
    matricula: string,
    setor: string,
    inicioOffset: number,
    fimOffset: number,
    observacoes = ''
  ): Ferias => {
    const inicio = addDays(today, inicioOffset);
    const fim = addDays(today, fimOffset);
    const nowIso = new Date().toISOString();
    return {
      id: genId(),
      nome,
      matricula,
      setor,
      inicio_ferias: toISODate(inicio),
      fim_ferias: toISODate(fim),
      observacoes,
      created_at: nowIso,
      updated_at: nowIso,
    };
  };

  // Conjunto com diversos status relativos à data atual
  const seed: Ferias[] = [
    // Em férias agora (começou há 2 dias, termina em 3)
    mk('Maria Silva', 'A001', 'Administração', -2, +3, 'Cobrindo escala do setor'),
    // Retorna hoje (fim ontem)
    mk('João Souza', 'R002', 'Recursos Humanos', -10, -1, 'Viagem em família'),
    // Retorna amanhã (fim hoje)
    mk('Ana Lima', 'G003', 'Gestão', -15, 0, 'Curso de atualização'),
    // Já voltou (fim semana passada)
    mk('Carlos Pereira', 'A004', 'Administração', -20, -12, ''),
    // Férias futuras dentro do mês
    mk('Bruna Costa', 'G005', 'Gestão', +5, +12, ''),
    // Outro em RH dentro do período
    mk('Paulo Nunes', 'R006', 'Recursos Humanos', -1, +6, ''),
  ];

  saveToLocalStorage(FERIAS_KEY, seed);
}

// APIs de Recados (Local)
export function localGetAnnouncements(gestorId: string, dateISO: string): Recado[] {
  ensureSeedRecados();
  const all = loadFromLocalStorage<Recado[]>(RECADOS_KEY, []);
  return all
    .filter(r => r.gestor_id === gestorId && r.date === dateISO)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function localCreateAnnouncement(gestorId: string, text: string, dateISO: string, tags: string[] = []): Recado {
  ensureSeedRecados();
  const all = loadFromLocalStorage<Recado[]>(RECADOS_KEY, []);
  const nowIso = new Date().toISOString();
  const recado: Recado = {
    id: genId(),
    gestor_id: gestorId,
    text,
    date: dateISO,
    done: false,
    tags,
    created_at: nowIso,
    updated_at: nowIso,
  };
  all.push(recado);
  saveToLocalStorage(RECADOS_KEY, all);
  return recado;
}

export function localUpdateAnnouncement(id: string, updates: Partial<Pick<Recado, 'text' | 'date' | 'done' | 'tags'>>): Recado | null {
  const all = loadFromLocalStorage<Recado[]>(RECADOS_KEY, []);
  const idx = all.findIndex(r => r.id === id);
  if (idx === -1) return null;
  const updated: Recado = { ...all[idx], ...updates, updated_at: new Date().toISOString() };
  all[idx] = updated;
  saveToLocalStorage(RECADOS_KEY, all);
  return updated;
}

export function localDeleteAnnouncement(id: string): void {
  const all = loadFromLocalStorage<Recado[]>(RECADOS_KEY, []);
  const next = all.filter(r => r.id !== id);
  saveToLocalStorage(RECADOS_KEY, next);
}

// APIs de Férias (Local)
export function localGetFerias(): Ferias[] {
  ensureSeedFerias();
  return loadFromLocalStorage<Ferias[]>(FERIAS_KEY, []);
}
