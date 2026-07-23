import type { AppSettings, AppState, DashboardInputs, Preset } from '../types';

export const makePreset = (id: string, label: string, value: number): Preset => ({ id, label, value });

export const defaultSettings: AppSettings = {
  batteryCapacityKwh: 64,
  petrolPricePerLiter: 2,
  petrolConsumptionL100Km: 8,
  presets: {
    chargeVolume: [
      makePreset('vol-home', '1,6 kWh', 1.6),
      makePreset('vol-ac11', '11 kWh', 11),
      makePreset('vol-ac22', '22 kWh', 22),
      makePreset('vol-dc77', '77 kWh', 77),
    ],
    chargePower: [
      makePreset('power-home', 'Zuhause', 1.6),
      makePreset('power-ac11', 'AC 11', 11),
      makePreset('power-ac22', 'AC 22', 22),
      makePreset('power-dc77', 'DC 77', 77),
    ],
    electricityPrice: [
      makePreset('price-grid', 'Netz', 0.3),
      makePreset('price-pv100', 'PV 100 %', 0.08),
      makePreset('price-pv75', 'PV 75 %', 0.135),
      makePreset('price-pv50', 'PV 50 %', 0.19),
      makePreset('price-pv25', 'PV 25 %', 0.245),
    ],
    consumption: [
      makePreset('consumption-economy', 'sparsam', 14),
      makePreset('consumption-normal', 'normal', 16),
      makePreset('consumption-highway', 'Autobahn', 18),
      makePreset('consumption-cold', 'kalt', 20),
      makePreset('consumption-extreme', 'extrem', 24),
    ],
  },
};

export const defaultDashboardInputs: DashboardInputs = {
  currentSocPercent: 35,
  odometerKm: 42000,
  targetMode: 'target',
  targetSocPercent: 80,
  additionalSocPercent: 45,
  chargeVolume: {
    mode: 'preset',
    presetId: 'vol-home',
    customValue: 10,
  },
  chargePower: {
    mode: 'preset',
    presetId: 'power-home',
    customValue: 11,
  },
  electricityPrice: {
    mode: 'preset',
    presetId: 'price-pv50',
    customValue: 0.35,
  },
  consumption: {
    mode: 'preset',
    presetId: 'consumption-normal',
    customValue: 17,
  },
};

export const defaultState: AppState = {
  settings: defaultSettings,
  dashboard: defaultDashboardInputs,
  theme: 'system',
  savedProcesses: [],
};
