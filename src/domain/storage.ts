import { defaultState } from './defaults';
import { validateState } from './validation';
import type { AppState, SavedChargeProcess } from '../types';

type StoredState = {
  settings?: Partial<AppState['settings']>;
  dashboard?: Partial<AppState['dashboard']>;
  theme?: AppState['theme'];
};

const keys = {
  settings: 'e-auto-rechner.settings.v2',
  dashboard: 'e-auto-rechner.dashboard.v2',
  theme: 'e-auto-rechner.theme.v2',
};

const dbName = 'e-auto-rechner';
const storeName = 'charge-processes';

const parse = <T,>(raw: string | null): Partial<T> => {
  if (!raw) {
    return {};
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Partial<T>) : {};
  } catch {
    return {};
  }
};

export const mergeState = (value: StoredState): AppState => ({
  ...defaultState,
  ...value,
  settings: {
    ...defaultState.settings,
    ...value.settings,
    presets: {
      ...defaultState.settings.presets,
      ...value.settings?.presets,
    },
  },
  dashboard: {
    ...defaultState.dashboard,
    ...value.dashboard,
  },
  savedProcesses: [],
});

export const loadState = (): AppState => {
  if (typeof localStorage === 'undefined') {
    return defaultState;
  }

  const state = mergeState({
    settings: parse<AppState['settings']>(localStorage.getItem(keys.settings)),
    dashboard: parse<AppState['dashboard']>(localStorage.getItem(keys.dashboard)),
    theme: (localStorage.getItem(keys.theme) as AppState['theme'] | null) ?? defaultState.theme,
  });

  return validateState(state).some((issue) => issue.field === 'stored-data') ? defaultState : state;
};

export const saveState = (state: AppState): void => {
  if (typeof localStorage === 'undefined') {
    return;
  }

  localStorage.setItem(keys.settings, JSON.stringify(state.settings));
  localStorage.setItem(keys.dashboard, JSON.stringify(state.dashboard));
  localStorage.setItem(keys.theme, state.theme);
};

export const resetStoredState = (): AppState => {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(keys.settings);
    localStorage.removeItem(keys.dashboard);
    localStorage.removeItem(keys.theme);
  }

  return defaultState;
};

const openDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export const loadSavedProcesses = async (): Promise<SavedChargeProcess[]> => {
  if (typeof indexedDB === 'undefined') {
    return [];
  }

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    request.onsuccess = () =>
      resolve(
        (request.result as SavedChargeProcess[]).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
      );
    request.onerror = () => reject(request.error);
  });
};

export const saveChargeProcess = async (process: SavedChargeProcess): Promise<void> => {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB ist in diesem Browser nicht verfuegbar.');
  }

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(storeName, 'readwrite').objectStore(storeName).put(process);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};
