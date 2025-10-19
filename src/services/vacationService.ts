import { supabase } from '../lib/supabase';
import { Ferias, VacationStatus } from '../types/database';
import { addDays, toISODate } from '../utils/dateUtils';
import { USE_LOCAL_DB, localGetFerias } from '../lib/localDb';

interface VacationFilters {
  setor?: string | string[];
  nome?: string;
  matricula?: string;
  em_ferias?: boolean;
  retorna_hoje?: boolean;
  retorna_amanha?: boolean;
  volta_no_intervalo?: { start: Date; end: Date };
  periodo?: { start: Date; end: Date };
}

export const getVacations = async (filters: VacationFilters, gestorSetores: string[]): Promise<VacationStatus[]> => {
  if (USE_LOCAL_DB) {
    // Carrega todas as férias locais e aplica filtros em memória
    const data = localGetFerias();

    const base = data.filter((row) => {
      // Filtra por setores do gestor
      const setorAllowed = gestorSetores.includes(row.setor);
      if (!setorAllowed) return false;

      // Se filtro de setor especificado, restringe ainda mais
      if (filters.setor) {
        const setores = Array.isArray(filters.setor) ? filters.setor : [filters.setor];
        if (!setores.includes(row.setor)) return false;
      }

      if (filters.nome && !row.nome.toLowerCase().includes(filters.nome.toLowerCase())) return false;
      if (filters.matricula && row.matricula !== filters.matricula) return false;
      return true;
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const mapped = base.map((ferias: Ferias) => {
      const inicio = new Date(ferias.inicio_ferias);
      const fim = new Date(ferias.fim_ferias);
      const retorno = addDays(fim, 1);

      let status: VacationStatus['status'] = 'voltou';

      if (today >= inicio && today <= fim) {
        status = 'em_ferias';
      } else if (toISODate(today) === toISODate(retorno)) {
        status = 'retorna_hoje';
      } else if (toISODate(addDays(today, 1)) === toISODate(retorno)) {
        status = 'retorna_amanha';
      }

      return {
        nome: ferias.nome,
        matricula: ferias.matricula,
        setor: ferias.setor,
        inicio_ferias: ferias.inicio_ferias,
        fim_ferias: ferias.fim_ferias,
        status,
        observacoes: ferias.observacoes,
      } as VacationStatus;
    }).filter((vacation) => {
      if (filters.em_ferias && vacation.status !== 'em_ferias') return false;
      if (filters.retorna_hoje && vacation.status !== 'retorna_hoje') return false;
      if (filters.retorna_amanha && vacation.status !== 'retorna_amanha') return false;

      if (filters.volta_no_intervalo) {
        const fim = new Date(vacation.fim_ferias);
        const retorno = addDays(fim, 1);
        if (retorno < filters.volta_no_intervalo.start || retorno > filters.volta_no_intervalo.end) {
          return false;
        }
      }

      if (filters.periodo) {
        const inicio = new Date(vacation.inicio_ferias);
        const fim = new Date(vacation.fim_ferias);
        if (fim < filters.periodo.start || inicio > filters.periodo.end) {
          return false;
        }
      }

      return true;
    });

    return Promise.resolve(mapped);
  }

  let query = supabase.from('ferias').select('*');

  if (filters.setor) {
    const setores = Array.isArray(filters.setor) ? filters.setor : [filters.setor];
    const allowedSetores = setores.filter(s => gestorSetores.includes(s));
    if (allowedSetores.length === 0) {
      return [];
    }
    query = query.in('setor', allowedSetores);
  } else {
    query = query.in('setor', gestorSetores);
  }

  if (filters.nome) {
    query = query.ilike('nome', `%${filters.nome}%`);
  }

  if (filters.matricula) {
    query = query.eq('matricula', filters.matricula);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching vacations:', error);
    return [];
  }

  if (!data) return [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return data
    .map((ferias: Ferias) => {
      const inicio = new Date(ferias.inicio_ferias);
      const fim = new Date(ferias.fim_ferias);
      const retorno = addDays(fim, 1);

      let status: VacationStatus['status'] = 'voltou';

      if (today >= inicio && today <= fim) {
        status = 'em_ferias';
      } else if (toISODate(today) === toISODate(retorno)) {
        status = 'retorna_hoje';
      } else if (toISODate(addDays(today, 1)) === toISODate(retorno)) {
        status = 'retorna_amanha';
      }

      return {
        nome: ferias.nome,
        matricula: ferias.matricula,
        setor: ferias.setor,
        inicio_ferias: ferias.inicio_ferias,
        fim_ferias: ferias.fim_ferias,
        status,
        observacoes: ferias.observacoes,
      };
    })
    .filter((vacation) => {
      if (filters.em_ferias && vacation.status !== 'em_ferias') return false;
      if (filters.retorna_hoje && vacation.status !== 'retorna_hoje') return false;
      if (filters.retorna_amanha && vacation.status !== 'retorna_amanha') return false;

      if (filters.volta_no_intervalo) {
        const fim = new Date(vacation.fim_ferias);
        const retorno = addDays(fim, 1);
        if (retorno < filters.volta_no_intervalo.start || retorno > filters.volta_no_intervalo.end) {
          return false;
        }
      }

      if (filters.periodo) {
        const inicio = new Date(vacation.inicio_ferias);
        const fim = new Date(vacation.fim_ferias);
        if (fim < filters.periodo.start || inicio > filters.periodo.end) {
          return false;
        }
      }

      return true;
    });
};

export const addVacation = async (vacation: Omit<Ferias, 'id' | 'created_at' | 'updated_at'>) => {
  if (USE_LOCAL_DB) {
    // Inserção local
    const all = localGetFerias();
    const nowIso = new Date().toISOString();
    const item: Ferias = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      ...vacation,
      created_at: nowIso,
      updated_at: nowIso,
    };
    const next = [...all, item];
    // Reutiliza util do arquivo localDb via localStorage direto para evitar circular dep
    localStorage.setItem('localdb_ferias', JSON.stringify(next));
    return Promise.resolve(item);
  }
  const { data, error } = await supabase.from('ferias').insert([vacation]).select().maybeSingle();

  if (error) {
    console.error('Error adding vacation:', error);
    throw error;
  }

  return data;
};
