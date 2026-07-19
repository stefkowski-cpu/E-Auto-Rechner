import { defaultState } from './defaults';
import { validateState } from './validation';
import type { AppState } from '../types';

type StoredState = {
  settings?: Partial<AppState['settings']>;
  session?: Partial<AppState['session']>;
  quick?: Partial<AppState['quick']>;
  theme?: AppState['theme'];
};

const keys = {
  settings: 'kona-laderechner.settings.v1',
  session: 'kona-laderechner.session.v1',
  theme: 'kona-laderechner.theme.v1',
};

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
  },
  session: {
    ...defaultState.session,
    ...value.session,
  },
  quick: {
    ...defaultState.quick,
    ...value.quick,
  },
});

export const loadState = (): AppState => {
  if (typeof localStorage === 'undefined') {
    return defaultState;
  }

  const state = mergeState({
    settings: parse<AppState['settings']>(localStorage.getItem(keys.settings)),
    session: parse<AppState['session']>(localStorage.getItem(keys.session)),
    theme: (localStorage.getItem(keys.theme) as AppState['theme'] | null) ?? defaultState.theme,
  });

  return validateState(state).some((issue) => issue.field === 'stored-data') ? defaultState : state;
};

export const saveState = (state: AppState): void => {
  if (typeof localStorage === 'undefined') {
    return;
  }

  localStorage.setItem(keys.settings, JSON.stringify(state.settings));
  localStorage.setItem(keys.session, JSON.stringify(state.session));
  localStorage.setItem(keys.theme, state.theme);
};

export const resetStoredState = (): AppState => {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(keys.settings);
    localStorage.removeItem(keys.session);
    localStorage.removeItem(keys.theme);
  }

  return defaultState;
};
