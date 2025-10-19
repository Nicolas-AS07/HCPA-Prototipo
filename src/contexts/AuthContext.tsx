import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { Gestor } from '../types/database';
import { User } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  gestor: Gestor | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [gestor, setGestor] = useState<Gestor | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchGestor = async (userId: string) => {
    const { data, error } = await supabase
      .from('gestores')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching gestor:', error);
      return null;
    }

    return data;
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          const gestorData = await fetchGestor(session.user.id);
          setGestor(gestorData);
        }
        setLoading(false);
      })();
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          const gestorData = await fetchGestor(session.user.id);
          setGestor(gestorData);
        } else {
          setGestor(null);
        }
        setLoading(false);
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    // Credenciais demo para teste
    if (email === 'admin@demo.com' && password === 'demo123') {
      // Simula um usuário demo
      const demoUser = {
        id: 'demo-user-id',
        email: 'admin@demo.com',
        user_metadata: { name: 'Administrador Demo' },
        app_metadata: {},
        aud: 'authenticated',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as User;

      const demoGestor = {
        id: 'demo-user-id',
        nome: 'Administrador Demo',
        email: 'admin@demo.com',
        setores: ['Administração', 'Recursos Humanos', 'Gestão'],
        hospital_nome: 'Hospital Demo',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as Gestor;

      setUser(demoUser);
      setGestor(demoGestor);
      return;
    }

    // Caso contrário, tenta autenticar com Supabase
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (error) {
      throw new Error('Credenciais inválidas. Use admin@demo.com / demo123 para demo');
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setGestor(null);
  };

  return (
    <AuthContext.Provider value={{ user, gestor, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
