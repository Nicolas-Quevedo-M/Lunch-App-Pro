import { User, WeeklyMenu, WeeklyOrder, DailyMenu } from '../types';
import { INITIAL_ADMIN, DAYS_OF_WEEK } from '../constants';

const KEYS = {
  USERS: 'lunchapp_users',
  MENU_CURRENT: 'lunchapp_menu_current',
  MENU_NEXT: 'lunchapp_menu_next',
  ORDERS: 'lunchapp_orders',
  CURRENT_USER: 'lunchapp_current_user',
};

// --- Users ---
export const getUsers = (): User[] => {
  const stored = localStorage.getItem(KEYS.USERS);
  if (!stored) {
    const initialUsers = [INITIAL_ADMIN];
    localStorage.setItem(KEYS.USERS, JSON.stringify(initialUsers));
    return initialUsers;
  }
  return JSON.parse(stored);
};

export const addUser = (user: User): void => {
  const users = getUsers();
  if (users.find((u) => u.email === user.email)) {
    throw new Error('El usuario ya existe');
  }
  users.push(user);
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
};

// --- Menu Management (Current vs Next) ---

const createEmptyMenu = (id: string): WeeklyMenu => ({
  weekId: id,
  days: DAYS_OF_WEEK.map((day) => ({
    day,
    fondos: [],
    hipocaloricos: [],
    sandwiches: [],
    acompanamientos: [],
    bebestibles: [],
    colaciones: [],
  })),
});

export type MenuScope = 'CURRENT' | 'NEXT';

export const getMenu = (scope: MenuScope = 'CURRENT'): WeeklyMenu => {
  const key = scope === 'CURRENT' ? KEYS.MENU_CURRENT : KEYS.MENU_NEXT;
  const stored = localStorage.getItem(key);
  
  if (stored) {
    const parsed = JSON.parse(stored);
    if (parsed.days && parsed.days.length === DAYS_OF_WEEK.length) {
      return parsed;
    }
  }
  return createEmptyMenu(scope === 'CURRENT' ? 'week-current' : 'week-next');
};

export const saveMenu = (menu: WeeklyMenu, scope: MenuScope = 'CURRENT'): void => {
  const key = scope === 'CURRENT' ? KEYS.MENU_CURRENT : KEYS.MENU_NEXT;
  localStorage.setItem(key, JSON.stringify(menu));
};

/**
 * Rotates the menu: NEXT becomes CURRENT, and NEXT is cleared.
 * This can be called automatically on Fridays or manually by Admin.
 */
export const rotateMenus = (): void => {
  const nextMenu = getMenu('NEXT');
  // Promote Next to Current
  localStorage.setItem(KEYS.MENU_CURRENT, JSON.stringify({ ...nextMenu, weekId: `week-${Date.now()}` }));
  // Reset Next
  localStorage.setItem(KEYS.MENU_NEXT, JSON.stringify(createEmptyMenu('week-next')));
};

// --- Compatibility for existing components (defaults to CURRENT) ---
export const getWeeklyMenu = (): WeeklyMenu => getMenu('CURRENT');
export const saveWeeklyMenu = (menu: WeeklyMenu): void => saveMenu(menu, 'CURRENT');


// --- Orders ---
export const getOrders = (): WeeklyOrder[] => {
  const stored = localStorage.getItem(KEYS.ORDERS);
  return stored ? JSON.parse(stored) : [];
};

export const saveOrder = (order: WeeklyOrder): void => {
  const orders = getOrders();
  const filtered = orders.filter(
    (o) => !(o.userId === order.userId && o.weekId === order.weekId)
  );
  filtered.push(order);
  localStorage.setItem(KEYS.ORDERS, JSON.stringify(filtered));
};

// --- Auth Session ---
export const getSessionUser = (): User | null => {
  const stored = localStorage.getItem(KEYS.CURRENT_USER);
  return stored ? JSON.parse(stored) : null;
};

export const setSessionUser = (user: User | null): void => {
  if (user) {
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(KEYS.CURRENT_USER);
  }
};