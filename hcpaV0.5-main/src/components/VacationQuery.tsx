import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getVacations } from '../services/vacationService';
import { VacationStatus } from '../types/database';
import { parsePortugueseDate, getWeekRange, getMonthRange, formatDateBR, addDays } from '../utils/dateUtils';
import { Search, Users, Calendar } from 'lucide-react';

export const VacationQuery = () => {
  const { gestor } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<VacationStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState('');

  const parseQuery = (queryText: string) => {
    const lower = queryText.toLowerCase();
    const filters: any = {};
    let filterDesc = '';

    if (lower.includes('esta semana') || lower.includes('semana atual')) {
      const { start, end } = getWeekRange();
      filters.periodo = { start, end };
      filterDesc += `período=semana atual`;
    } else if (lower.includes('este mês') || lower.includes('mês atual')) {
      const { start, end } = getMonthRange();
      filters.periodo = { start, end };
      filterDesc += `período=mês atual`;
    } else if (lower.includes('entre')) {
      const datePattern = /entre\s+(\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{4})?)\s+e\s+(\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{4})?)/;
      const match = lower.match(datePattern);
      if (match) {
        const start = parsePortugueseDate(match[1]);
        const end = parsePortugueseDate(match[2]);
        filters.volta_no_intervalo = { start, end };
        filterDesc += `retorno entre ${formatDateBR(start)} e ${formatDateBR(end)}`;
      }
    }

    if (lower.includes('de férias') || lower.includes('em férias') || lower.includes('está de férias')) {
      filters.em_ferias = true;
      filterDesc += (filterDesc ? '; ' : '') + 'status=em férias';
    }

    if (lower.includes('volta hoje') || lower.includes('retorna hoje')) {
      filters.retorna_hoje = true;
      filterDesc += (filterDesc ? '; ' : '') + 'status=retorna hoje';
    }

    if (lower.includes('volta amanhã') || lower.includes('retorna amanhã') || lower.includes('volta amanha') || lower.includes('retorna amanha')) {
      filters.retorna_amanha = true;
      filterDesc += (filterDesc ? '; ' : '') + 'status=retorna amanhã';
    }

    const setorPatterns = [
      { pattern: /\b(?:na|no|do|da)\s+([\wçãõáéíóúâêôà]+(?:\s+[\wçãõáéíóúâêôà]+)?)\b/gi, prefix: 'setor=' },
    ];

    for (const { pattern, prefix } of setorPatterns) {
      const matches = [...queryText.matchAll(pattern)];
      if (matches.length > 0) {
        const setores = matches.map(m => m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase());
        filters.setor = setores.length === 1 ? setores[0] : setores;
        filterDesc += (filterDesc ? '; ' : '') + `${prefix}${setores.join(', ')}`;
      }
    }

    if (!filters.setor && gestor) {
      filterDesc += (filterDesc ? '; ' : '') + `setor=${gestor.setores.join(', ')} (seus setores)`;
    }

    return { filters, filterDesc };
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gestor || !query.trim()) return;

    setLoading(true);
    try {
      const { filters, filterDesc } = parseQuery(query);
      const data = await getVacations(filters, gestor.setores);
      setResults(data);
      setAppliedFilters(filterDesc);
    } catch (error) {
      console.error('Error searching vacations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: VacationStatus['status']) => {
    const styles = {
      em_ferias: 'bg-blue-100 text-blue-800',
      retorna_hoje: 'bg-green-100 text-green-800',
      retorna_amanha: 'bg-yellow-100 text-yellow-800',
      voltou: 'bg-gray-100 text-gray-800',
    };

    const labels = {
      em_ferias: 'Em férias',
      retorna_hoje: 'Retorna hoje',
      retorna_amanha: 'Retorna amanhã',
      voltou: 'Voltou',
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Search className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-800">Consultar Férias</h2>
              <p className="text-sm text-gray-600">Pergunte em linguagem natural</p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="flex gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Ex: "Quem está de férias na cardiologia esta semana?"'
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? 'Buscando...' : 'Buscar'}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-xs text-gray-500">Exemplos:</span>
            <button
              onClick={() => setQuery('Quem está de férias esta semana?')}
              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full transition"
            >
              Férias esta semana
            </button>
            <button
              onClick={() => setQuery('Quem volta amanhã?')}
              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full transition"
            >
              Quem volta amanhã
            </button>
            <button
              onClick={() => setQuery('Quem retorna este mês?')}
              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full transition"
            >
              Retornos este mês
            </button>
          </div>
        </div>

        {appliedFilters && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-blue-800">
              <span className="font-medium">Filtros aplicados:</span> {appliedFilters}
            </p>
          </div>
        )}

        {results.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex items-center gap-2">
              <Users className="w-5 h-5 text-gray-600" />
              <h3 className="font-semibold text-gray-800">
                Resultados ({results.length})
              </h3>
            </div>

            <div className="divide-y divide-gray-200">
              {results.map((vacation, index) => (
                <div key={index} className="p-6 hover:bg-gray-50 transition">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-semibold text-gray-900">{vacation.nome}</h4>
                      <p className="text-sm text-gray-600">
                        {vacation.setor} • Mat: {vacation.matricula}
                      </p>
                    </div>
                    {getStatusBadge(vacation.status)}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {formatDateBR(new Date(vacation.inicio_ferias))} até{' '}
                      {formatDateBR(new Date(vacation.fim_ferias))}
                    </span>
                    {vacation.status !== 'em_ferias' && vacation.status !== 'voltou' && (
                      <span className="text-gray-400">
                        • Retorna {formatDateBR(addDays(new Date(vacation.fim_ferias), 1))}
                      </span>
                    )}
                  </div>

                  {vacation.observacoes && (
                    <p className="mt-2 text-sm text-gray-500 italic">{vacation.observacoes}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {results.length === 0 && appliedFilters && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum resultado encontrado
            </h3>
            <p className="text-gray-600">
              Não encontrei registros com esses critérios. Tente ajustar sua busca.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
