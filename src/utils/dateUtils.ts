export const parsePortugueseDate = (dateStr: string): Date => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lowerStr = dateStr.toLowerCase().trim();

  if (lowerStr === 'hoje') {
    return today;
  }

  if (lowerStr === 'amanhã' || lowerStr === 'amanha') {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }

  if (lowerStr === 'ontem') {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday;
  }

  const ddmmyyyyPattern = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/;
  const match = dateStr.match(ddmmyyyyPattern);
  if (match) {
    const [, day, month, year] = match;
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }

  const ddmmPattern = /^(\d{1,2})[\/\-](\d{1,2})$/;
  const shortMatch = dateStr.match(ddmmPattern);
  if (shortMatch) {
    const [, day, month] = shortMatch;
    return new Date(today.getFullYear(), parseInt(month) - 1, parseInt(day));
  }

  return new Date(dateStr);
};

export const formatDateBR = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

export const getWeekRange = (date: Date = new Date()): { start: Date; end: Date } => {
  const current = new Date(date);
  current.setHours(0, 0, 0, 0);

  const dayOfWeek = current.getDay();
  const monday = new Date(current);
  monday.setDate(current.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return { start: monday, end: sunday };
};

export const getMonthRange = (date: Date = new Date()): { start: Date; end: Date } => {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return { start, end };
};

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

export const isDateInRange = (date: Date, start: Date, end: Date): boolean => {
  return date >= start && date <= end;
};

export const toISODate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};
