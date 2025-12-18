export type Role = 'ADMIN' | 'USER';

export interface User {
  email: string;
  name: string;
  password?: string; // In a real app, hashed. Here plain for demo as requested.
  role: Role;
}

export interface Dish {
  id: string;
  name: string;
  description?: string;
  type: 'FONDO' | 'HIPOCALORICO' | 'SANDWICH' | 'ACOMPANAMIENTO' | 'BEBESTIBLE' | 'COLACION';
}

export interface DailyMenu {
  day: string; // "Lunes", "Martes", etc.
  fondos: Dish[];
  hipocaloricos: Dish[];
  sandwiches: Dish[];
  acompanamientos: Dish[];
  bebestibles: Dish[];
  colaciones: Dish[];
}

export interface WeeklyMenu {
  weekId: string;
  days: DailyMenu[];
}

export interface OrderSelection {
  protein: string; // ID or Name
  proteinType: 'FONDO' | 'HIPOCALORICO' | 'SANDWICH';
  side: string;
  drink: string;
  snack: string;
}

export interface WeeklyOrder {
  userId: string;
  userEmail: string;
  userName: string;
  weekId: string;
  selections: { [day: string]: OrderSelection }; // Keyed by Day Name
  completedAt: string;
}

export type AspectRatio = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';
export type ImageSize = '1K' | '2K' | '4K';
