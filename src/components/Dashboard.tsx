import { useAuth } from '../contexts/AuthContext';
import { VacationQuery } from './VacationQuery';
import { AnnouncementPanel } from './AnnouncementPanel';
import { LogOut, Building2 } from 'lucide-react';

export const Dashboard = () => {
  const { gestor, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (!gestor) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {gestor.hospital_nome}
                </h1>
                <p className="text-sm text-gray-600">Sistema de Gestão</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{gestor.nome}</p>
                <p className="text-xs text-gray-600">
                  {gestor.setores.join(', ')}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm">Sair</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <VacationQuery />

      <AnnouncementPanel />
    </div>
  );
};
