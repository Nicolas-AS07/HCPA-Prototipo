export interface Gestor {
  id: string;
  nome: string;
  email: string;
  setores: string[];
  hospital_nome: string;
  created_at: string;
  updated_at: string;
}

export interface Ferias {
  id: string;
  nome: string;
  matricula: string;
  setor: string;
  inicio_ferias: string;
  fim_ferias: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
}

export interface Recado {
  id: string;
  gestor_id: string;
  text: string;
  date: string;
  done: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface VacationStatus {
  nome: string;
  matricula: string;
  setor: string;
  inicio_ferias: string;
  fim_ferias: string;
  status: 'em_ferias' | 'retorna_hoje' | 'retorna_amanha' | 'voltou';
  observacoes?: string;
}
