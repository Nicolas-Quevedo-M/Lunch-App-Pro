import { User } from './types';

export const INITIAL_ADMIN: User = {
  email: 'nicolas.quevedo@hifglobal.com',
  name: 'Nicolas Quevedo',
  password: 'HIF01LOGNQ@', // In production, never store plain text passwords
  role: 'ADMIN',
};

export const DAYS_OF_WEEK = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export const MENU_CATEGORIES = {
  FONDO: 'Plato de Fondo',
  HIPOCALORICO: 'Opción Hipocalórica',
  SANDWICH: 'Sándwich',
  ACOMPANAMIENTO: 'Acompañamiento',
  BEBESTIBLE: 'Bebestible',
  COLACION: 'Colación',
};