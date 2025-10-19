import { supabase } from '../lib/supabase';
import { Recado } from '../types/database';
import { toISODate } from '../utils/dateUtils';
import {
  USE_LOCAL_DB,
  localGetAnnouncements,
  localCreateAnnouncement,
  localUpdateAnnouncement,
  localDeleteAnnouncement,
} from '../lib/localDb';

export const getAnnouncements = async (gestorId: string, date?: Date): Promise<Recado[]> => {
  const targetDate = date ? toISODate(date) : toISODate(new Date());

  if (USE_LOCAL_DB) {
    return Promise.resolve(localGetAnnouncements(gestorId, targetDate));
  }

  const { data, error } = await supabase
    .from('recados')
    .select('*')
    .eq('gestor_id', gestorId)
    .eq('date', targetDate)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching announcements:', error);
    return [];
  }

  return data || [];
};

export const createAnnouncement = async (
  gestorId: string,
  text: string,
  date?: Date,
  tags?: string[]
): Promise<Recado | null> => {
  const targetDate = date ? toISODate(date) : toISODate(new Date());

  if (USE_LOCAL_DB) {
    return Promise.resolve(localCreateAnnouncement(gestorId, text, targetDate, tags));
  }

  const { data, error } = await supabase
    .from('recados')
    .insert([
      {
        gestor_id: gestorId,
        text,
        date: targetDate,
        tags: tags || [],
        done: false,
      },
    ])
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error creating announcement:', error);
    throw error;
  }

  return data;
};

export const updateAnnouncement = async (
  id: string,
  updates: Partial<Pick<Recado, 'text' | 'date' | 'done' | 'tags'>>
): Promise<Recado | null> => {
  if (USE_LOCAL_DB) {
    return Promise.resolve(localUpdateAnnouncement(id, updates));
  }
  const { data, error } = await supabase
    .from('recados')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error updating announcement:', error);
    throw error;
  }

  return data;
};

export const deleteAnnouncement = async (id: string): Promise<void> => {
  if (USE_LOCAL_DB) {
    localDeleteAnnouncement(id);
    return Promise.resolve();
  }
  const { error } = await supabase.from('recados').delete().eq('id', id);

  if (error) {
    console.error('Error deleting announcement:', error);
    throw error;
  }
};
