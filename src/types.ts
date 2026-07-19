export type ChargeLocation = 'home' | 'away';
export type ThemeMode = 'light' | 'dark' | 'system';
export type TargetSoc = 50 | 80 | 90 | 100;
export type QuickEnergyBasis = 'battery' | 'source';

export interface ChargerSettings {
  batteryCapacityKwh: number;
  homeGridPricePerKwh: number;
  pvPricePerKwh: number;
  defaultHomePvSharePercent: number;
  consumptionKwh100Km: number;
  petrolPricePerLiter: number;
  petrolConsumptionL100Km: number;
  publicPricePerKwh: number;
  homePowerKw: number;
  homeEfficiencyPercent: number;
  dcEfficiencyPercent: number;
}

export interface ChargeSession {
  location: ChargeLocation;
  currentSocPercent: number;
  currentEnergyKwh: number;
  displayedRangeKm: number;
  isManualRange: boolean;
  consumptionKwh100Km: number;
  homePvSharePercent: number;
  priceOverridePerKwh: number | null;
  publicPowerKw: number;
  customPublicPowerKw: number;
  useDcCurve: boolean;
  plannedHours: number;
  plannedMinutes: number;
}

export interface QuickCalculatorState {
  energyKwh: number;
  basis: QuickEnergyBasis;
}

export interface AppState {
  settings: ChargerSettings;
  session: ChargeSession;
  quick: QuickCalculatorState;
  theme: ThemeMode;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface TargetChargeResult {
  targetSocPercent: TargetSoc;
  label: string;
  status: 'open' | 'reached';
  targetEnergyKwh: number;
  batteryEnergyNeededKwh: number;
  sourceEnergyKwh: number;
  durationHours: number;
  addedRangeKm: number;
  totalRangeKm: number;
  costEuro: number;
  costPerAddedKm: number;
}

export interface TimedChargeResult {
  sourceEnergyKwh: number;
  storedEnergyKwh: number;
  endSocPercent: number;
  addedRangeKm: number;
  totalRangeKm: number;
  costEuro: number;
}

export interface QuickCalculatorResult {
  batteryEnergyKwh: number;
  sourceEnergyKwh: number;
  addedRangeKm: number;
  homeMixedCostEuro: number;
  homeGridOnlyCostEuro: number;
  publicCostEuro: number;
  homeDurationHours: number;
  publicDurationHours: number;
}

export interface FuelComparisonResult {
  distanceFor10KwhKm: number;
  pvCostEuro: number;
  homeMixedCostEuro: number;
  gridOnlyCostEuro: number;
  publicCostEuro: number;
  petrolCostEuro: number;
  electricityCostPer100Km: number;
  petrolCostPer100Km: number;
  savingPer100Km: number;
}
