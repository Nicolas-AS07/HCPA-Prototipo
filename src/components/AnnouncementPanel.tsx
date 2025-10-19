import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Recado } from '../types/database';
import { getAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement } from '../services/announcementService';
import { formatDateBR } from '../utils/dateUtils';
import { CheckCircle2, Circle, Plus, Trash2, Calendar } from 'lucide-react';

export const AnnouncementPanel = () => {
  const { gestor } = useAuth();
  const [announcements, setAnnouncements] = useState<Recado[]>([]);
  const [newText, setNewText] = useState('');
  const [loading, setLoading] = useState(false);

  const loadAnnouncements = async () => {
    if (!gestor) return;
    const data = await getAnnouncements(gestor.id);
    setAnnouncements(data);
  };

  useEffect(() => {
    loadAnnouncements();
  }, [gestor]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gestor || !newText.trim()) return;

    setLoading(true);
    try {
      await createAnnouncement(gestor.id, newText.trim());
      setNewText('');
      await loadAnnouncements();
    } catch (error) {
      console.error('Error adding announcement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (id: string, done: boolean) => {
    try {
      await updateAnnouncement(id, { done: !done });
      await loadAnnouncements();
    } catch (error) {
      console.error('Error toggling announcement:', error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAnnouncement(id);
      await loadAnnouncements();
    } catch (error) {
      console.error('Error deleting announcement:', error);
    }
  };

  return (
    <div className="bg-white border-t border-gray-200 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-800">
            Recados de Hoje
          </h2>
          <span className="text-sm text-gray-500">
            ({formatDateBR(new Date())})
          </span>
        </div>

        <form onSubmit={handleAdd} className="flex gap-2 mb-4">
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Adicionar novo recado..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
          <button
            type="submit"
            disabled={loading || !newText.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
        </form>

        <div className="space-y-2">
          {announcements.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">
              Nenhum recado para hoje
            </p>
          ) : (
            announcements.map((recado) => (
              <div
                key={recado.id}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition group"
              >
                <button
                  onClick={() => handleToggle(recado.id, recado.done)}
                  className="flex-shrink-0"
                >
                  {recado.done ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
                <span
                  className={`flex-1 ${
                    recado.done ? 'text-gray-500 line-through' : 'text-gray-800'
                  }`}
                >
                  {recado.text}
                </span>
                <button
                  onClick={() => handleDelete(recado.id)}
                  className="flex-shrink-0 opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-700 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
