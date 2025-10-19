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
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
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
