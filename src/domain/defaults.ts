import type { AppState, ChargerSettings, TargetSoc } from '../types';
import { percentToKwh, rangeFromEnergy } from './calculations';

export const targetSocOptions: TargetSoc[] = [30, 40, 50, 60, 70, 80, 90, 100];

export const targetLabels: Record<TargetSoc, string> = {
  30: 'Kurzstrecke',
  40: 'Reserve',
  50: 'Neutral',
  60: 'Flexibel',
  70: 'Solider Puffer',
  80: 'Alltagsempfehlung',
  90: 'Reisevorbereitung',
  100: 'Maximale Reichweite',
};

export const publicPowerOptions = [11, 22, 50, 75, 100, 150] as const;
export const consumptionOptions = [14, 16, 18, 20] as const;
export const pvShareOptions = [0, 25, 50, 75, 100] as const;

export const defaultSettings: ChargerSettings = {
  batteryCapacityKwh: 64,
  homeGridPricePerKwh: 0.3,
  pvPricePerKwh: 0.08,
  defaultHomePvSharePercent: 50,
  consumptionKwh100Km: 14,
  petrolPricePerLiter: 2,
  petrolConsumptionL100Km: 8,
  publicPricePerKwh: 0.59,
  homePowerKw: 1.6,
  homeEfficiencyPercent: 90,
  dcEfficiencyPercent: 90,
};

const defaultSoc = 30;
const defaultCurrentEnergy = percentToKwh(defaultSoc, defaultSettings.batteryCapacityKwh);

export const defaultState: AppState = {
  settings: defaultSettings,
  session: {
    location: 'home',
    currentSocPercent: defaultSoc,
    currentEnergyKwh: defaultCurrentEnergy,
    displayedRangeKm: rangeFromEnergy(defaultCurrentEnergy, defaultSettings.consumptionKwh100Km),
    isManualRange: false,
    consumptionKwh100Km: defaultSettings.consumptionKwh100Km,
    homePvSharePercent: defaultSettings.defaultHomePvSharePercent,
    priceOverridePerKwh: null,
    publicPowerKw: 50,
    customPublicPowerKw: 50,
    useDcCurve: false,
    plannedHours: 2,
    plannedMinutes: 0,
    selectedTargetSocPercent: 80,
  },
  quick: {
    mode: 'energy',
    energyKwh: 10,
    basis: 'source',
    timeMinutes: 60,
    distanceKm: 100,
  },
  theme: 'system',
};
