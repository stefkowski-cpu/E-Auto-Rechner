export type PageView = 'dashboard' | 'settings';
export type ThemeMode = 'light' | 'dark' | 'system';
export type PresetGroup = 'chargeVolume' | 'chargePower' | 'electricityPrice' | 'consumption';
export type SelectionMode = 'preset' | 'custom';

export interface Preset {
  id: string;
  label: string;
  value: number;
}

export interface AppSettings {
  batteryCapacityKwh: number;
  petrolPricePerLiter: number;
  petrolConsumptionL100Km: number;
  presets: {
    chargeVolume: Preset[];
    chargePower: Preset[];
    electricityPrice: Preset[];
    consumption: Preset[];
  };
}

export interface PresetSelection {
  mode: SelectionMode;
  presetId: string;
  customValue: number;
}

export interface DashboardInputs {
  currentSocPercent: number;
  odometerKm: number;
  targetMode: 'target' | 'additional';
  targetSocPercent: number;
  additionalSocPercent: number;
  chargeVolume: PresetSelection;
  chargePower: PresetSelection;
  electricityPrice: PresetSelection;
  consumption: PresetSelection;
}

export interface ChargeResult {
  targetSocPercent: number;
  additionalSocPercent: number;
  currentEnergyKwh: number;
  currentRangeKm: number;
  targetEnergyKwh: number;
  chargeVolumeKwh: number;
  addedRangeKm: number;
  rangeAfterChargeKm: number;
  chargeCostEuro: number;
  pricePer100KmEuro: number;
  combustionPricePer100KmEuro: number;
  savingForChargeEuro: number;
  savingPer100KmEuro: number;
  timeToFullHours: number;
}

export interface SavedChargeProcess {
  id: string;
  timestamp: string;
  odometerKm: number;
  currentSocPercent: number;
  targetSocPercent: number;
  additionalSocPercent: number;
  consumptionKwh100Km: number;
  chargePowerKw: number;
  electricityPricePerKwh: number;
  chargeVolumeKwh: number;
  timeToFullHours: number;
  addedRangeKm: number;
  rangeAfterChargeKm: number;
  chargeCostEuro: number;
  pricePer100KmEuro: number;
  savingForChargeEuro: number;
  savingPer100KmEuro: number;
}

export interface AppState {
  settings: AppSettings;
  dashboard: DashboardInputs;
  theme: ThemeMode;
  savedProcesses: SavedChargeProcess[];
}

export interface ValidationIssue {
  field: string;
  message: string;
}
