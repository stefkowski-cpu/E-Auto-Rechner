import type {
  ChargeLocation,
  ChargerSettings,
  FuelComparisonResult,
  QuickCalculatorResult,
  QuickEnergyBasis,
  TargetChargeResult,
  TimedChargeResult,
} from '../types';

const targets = [30, 40, 50, 60, 70, 80, 90, 100] as const;
const labels: Record<(typeof targets)[number], string> = {
  30: 'Kurzstrecke',
  40: 'Reserve',
  50: 'Neutral',
  60: 'Flexibel',
  70: 'Solider Puffer',
  80: 'Alltagsempfehlung',
  90: 'Reisevorbereitung',
  100: 'Maximale Reichweite',
};

export const clamp = (value: number, min: number, max: number): number =>
  Number.isFinite(value) ? Math.min(Math.max(value, min), max) : min;

export const roundTo = (value: number, digits = 2): number => {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const factor = 10 ** digits;
  return Math.max(0, Math.round((value + Number.EPSILON) * factor) / factor);
};

export const efficiencyFactor = (efficiencyPercent: number): number => clamp(efficiencyPercent, 50, 100) / 100;

export const percentToKwh = (percent: number, capacityKwh: number): number =>
  roundTo((clamp(percent, 0, 100) / 100) * Math.max(capacityKwh, 0), 2);

export const kwhToPercent = (kwh: number, capacityKwh: number): number =>
  capacityKwh <= 0 ? 0 : roundTo((clamp(kwh, 0, capacityKwh) / capacityKwh) * 100, 1);

export const rangeFromEnergy = (energyKwh: number, consumptionKwh100Km: number): number =>
  consumptionKwh100Km <= 0 ? 0 : Math.round((Math.max(energyKwh, 0) / consumptionKwh100Km) * 100);

export const pvGridMixedPrice = (gridPrice: number, pvPrice: number, pvSharePercent: number): number => {
  const pvShare = clamp(pvSharePercent, 0, 100) / 100;
  return roundTo(pvPrice * pvShare + gridPrice * (1 - pvShare), 4);
};

export const resolvePrice = (
  settings: ChargerSettings,
  location: ChargeLocation,
  homePvSharePercent: number,
  override: number | null,
): number => {
  if (override !== null && Number.isFinite(override) && override >= 0) {
    return override;
  }

  return location === 'home'
    ? pvGridMixedPrice(settings.homeGridPricePerKwh, settings.pvPricePerKwh, homePvSharePercent)
    : settings.publicPricePerKwh;
};

export const efficiencyForLocation = (settings: ChargerSettings, location: ChargeLocation): number =>
  efficiencyFactor(location === 'home' ? settings.homeEfficiencyPercent : settings.dcEfficiencyPercent);

export const estimateKonaDcDurationHours = (
  startSoc: number,
  targetSoc: number,
  stationPowerKw: number,
  capacityKwh: number,
  efficiency: number,
): number => {
  if (targetSoc <= startSoc || stationPowerKw <= 0 || capacityKwh <= 0) {
    return 0;
  }

  const bands = [
    { from: 0, to: 50, kw: 70 },
    { from: 50, to: 60, kw: 60 },
    { from: 60, to: 70, kw: 50 },
    { from: 70, to: 80, kw: 35 },
    { from: 80, to: 90, kw: 20 },
    { from: 90, to: 100, kw: 10 },
  ];

  const hours = bands.reduce((sum, band) => {
    const segmentStart = Math.max(startSoc, band.from);
    const segmentEnd = Math.min(targetSoc, band.to);

    if (segmentEnd <= segmentStart) {
      return sum;
    }

    const batteryEnergy = ((segmentEnd - segmentStart) / 100) * capacityKwh;
    const sourceEnergy = batteryEnergy / efficiency;
    return sum + sourceEnergy / Math.min(stationPowerKw, band.kw);
  }, 0);

  return roundTo(hours, 2);
};

export const calculateTargetCharge = (
  currentSocPercent: number,
  targetSocPercent: (typeof targets)[number],
  settings: ChargerSettings,
  location: ChargeLocation,
  homePvSharePercent: number,
  priceOverridePerKwh: number | null,
  powerKw: number,
  useDcCurve: boolean,
  consumptionKwh100Km: number,
): TargetChargeResult => {
  const targetEnergyKwh = percentToKwh(targetSocPercent, settings.batteryCapacityKwh);
  const currentEnergyKwh = percentToKwh(currentSocPercent, settings.batteryCapacityKwh);
  const batteryEnergyNeededKwh = roundTo(Math.max(targetEnergyKwh - currentEnergyKwh, 0), 2);
  const efficiency = efficiencyForLocation(settings, location);
  const sourceEnergyKwh = roundTo(batteryEnergyNeededKwh / efficiency, 2);
  const price = resolvePrice(settings, location, homePvSharePercent, priceOverridePerKwh);
  const durationHours =
    location === 'away' && useDcCurve
      ? estimateKonaDcDurationHours(currentSocPercent, targetSocPercent, powerKw, settings.batteryCapacityKwh, efficiency)
      : powerKw > 0
        ? roundTo(sourceEnergyKwh / powerKw, 2)
        : 0;
  const addedRangeKm = rangeFromEnergy(batteryEnergyNeededKwh, consumptionKwh100Km);

  return {
    targetSocPercent,
    label: labels[targetSocPercent],
    status: batteryEnergyNeededKwh === 0 ? 'reached' : 'open',
    targetEnergyKwh,
    batteryEnergyNeededKwh,
    sourceEnergyKwh,
    durationHours,
    addedRangeKm,
    totalRangeKm: rangeFromEnergy(targetEnergyKwh, consumptionKwh100Km),
    costEuro: roundTo(sourceEnergyKwh * price, 2),
    costPerAddedKm: addedRangeKm > 0 ? roundTo((sourceEnergyKwh * price) / addedRangeKm, 2) : 0,
  };
};

export const calculateAllTargetCharges = (
  currentSocPercent: number,
  settings: ChargerSettings,
  location: ChargeLocation,
  homePvSharePercent: number,
  priceOverridePerKwh: number | null,
  powerKw: number,
  useDcCurve: boolean,
  consumptionKwh100Km: number,
): TargetChargeResult[] =>
  targets.map((target) =>
    calculateTargetCharge(
      currentSocPercent,
      target,
      settings,
      location,
      homePvSharePercent,
      priceOverridePerKwh,
      powerKw,
      useDcCurve,
      consumptionKwh100Km,
    ),
  );

export const calculateTimedCharge = (
  currentSocPercent: number,
  hours: number,
  powerKw: number,
  settings: ChargerSettings,
  location: ChargeLocation,
  homePvSharePercent: number,
  priceOverridePerKwh: number | null,
  consumptionKwh100Km: number,
): TimedChargeResult => {
  const efficiency = efficiencyForLocation(settings, location);
  const currentEnergy = percentToKwh(currentSocPercent, settings.batteryCapacityKwh);
  const capacityLeft = Math.max(settings.batteryCapacityKwh - currentEnergy, 0);
  const theoreticalSourceEnergy = Math.max(hours, 0) * Math.max(powerKw, 0);
  const theoreticalStoredEnergy = theoreticalSourceEnergy * efficiency;
  const storedEnergyKwh = roundTo(Math.min(theoreticalStoredEnergy, capacityLeft), 2);
  const sourceEnergyKwh = roundTo(storedEnergyKwh / efficiency, 2);
  const endEnergy = currentEnergy + storedEnergyKwh;
  const price = resolvePrice(settings, location, homePvSharePercent, priceOverridePerKwh);

  return {
    sourceEnergyKwh,
    storedEnergyKwh,
    endSocPercent: kwhToPercent(endEnergy, settings.batteryCapacityKwh),
    addedRangeKm: rangeFromEnergy(storedEnergyKwh, consumptionKwh100Km),
    totalRangeKm: rangeFromEnergy(endEnergy, consumptionKwh100Km),
    costEuro: roundTo(sourceEnergyKwh * price, 2),
  };
};

export const calculateQuick = (
  energyKwh: number,
  basis: QuickEnergyBasis,
  settings: ChargerSettings,
  homePvSharePercent: number,
  publicPowerKw: number,
): QuickCalculatorResult => {
  const homeEfficiency = efficiencyFactor(settings.homeEfficiencyPercent);
  const publicEfficiency = efficiencyFactor(settings.dcEfficiencyPercent);
  const sourceEnergyKwh = basis === 'source' ? Math.max(energyKwh, 0) : Math.max(energyKwh, 0) / homeEfficiency;
  const batteryEnergyKwh = basis === 'battery' ? Math.max(energyKwh, 0) : Math.max(energyKwh, 0) * homeEfficiency;
  const publicSourceForSameBattery = batteryEnergyKwh / publicEfficiency;
  const homeMixedPrice = pvGridMixedPrice(settings.homeGridPricePerKwh, settings.pvPricePerKwh, homePvSharePercent);

  return {
    mode: 'energy',
    batteryEnergyKwh: roundTo(batteryEnergyKwh, 2),
    sourceEnergyKwh: roundTo(sourceEnergyKwh, 2),
    addedRangeKm: rangeFromEnergy(batteryEnergyKwh, settings.consumptionKwh100Km),
    homeMixedCostEuro: roundTo(sourceEnergyKwh * homeMixedPrice, 2),
    homeGridOnlyCostEuro: roundTo(sourceEnergyKwh * settings.homeGridPricePerKwh, 2),
    publicCostEuro: roundTo(publicSourceForSameBattery * settings.publicPricePerKwh, 2),
    homeDurationHours: settings.homePowerKw > 0 ? roundTo(sourceEnergyKwh / settings.homePowerKw, 2) : 0,
    publicDurationHours: publicPowerKw > 0 ? roundTo(publicSourceForSameBattery / publicPowerKw, 2) : 0,
  };
};

export const calculateQuickByTime = (
  timeMinutes: number,
  powerKw: number,
  settings: ChargerSettings,
  location: ChargeLocation,
  homePvSharePercent: number,
): QuickCalculatorResult => {
  const sourceEnergyKwh = Math.max(powerKw, 0) * (Math.max(timeMinutes, 0) / 60);
  const efficiency = efficiencyForLocation(settings, location);
  const batteryEnergyKwh = sourceEnergyKwh * efficiency;

  return {
    mode: 'time',
    batteryEnergyKwh: roundTo(batteryEnergyKwh, 2),
    sourceEnergyKwh: roundTo(sourceEnergyKwh, 2),
    addedRangeKm: rangeFromEnergy(batteryEnergyKwh, settings.consumptionKwh100Km),
    homeMixedCostEuro: roundTo(sourceEnergyKwh * pvGridMixedPrice(settings.homeGridPricePerKwh, settings.pvPricePerKwh, homePvSharePercent), 2),
    homeGridOnlyCostEuro: roundTo(sourceEnergyKwh * settings.homeGridPricePerKwh, 2),
    publicCostEuro: roundTo(sourceEnergyKwh * settings.publicPricePerKwh, 2),
    homeDurationHours: settings.homePowerKw > 0 ? roundTo(sourceEnergyKwh / settings.homePowerKw, 2) : 0,
    publicDurationHours: powerKw > 0 ? roundTo(sourceEnergyKwh / powerKw, 2) : 0,
  };
};

export const calculateQuickByDistance = (
  distanceKm: number,
  settings: ChargerSettings,
  homePvSharePercent: number,
  publicPowerKw: number,
): QuickCalculatorResult => {
  const batteryEnergyKwh = (Math.max(distanceKm, 0) / 100) * settings.consumptionKwh100Km;
  const homeEfficiency = efficiencyFactor(settings.homeEfficiencyPercent);
  const publicEfficiency = efficiencyFactor(settings.dcEfficiencyPercent);
  const sourceEnergyKwh = batteryEnergyKwh / homeEfficiency;
  const publicSourceEnergyKwh = batteryEnergyKwh / publicEfficiency;
  const homeMixedPrice = pvGridMixedPrice(settings.homeGridPricePerKwh, settings.pvPricePerKwh, homePvSharePercent);

  return {
    mode: 'distance',
    batteryEnergyKwh: roundTo(batteryEnergyKwh, 2),
    sourceEnergyKwh: roundTo(sourceEnergyKwh, 2),
    addedRangeKm: Math.round(Math.max(distanceKm, 0)),
    homeMixedCostEuro: roundTo(sourceEnergyKwh * homeMixedPrice, 2),
    homeGridOnlyCostEuro: roundTo(sourceEnergyKwh * settings.homeGridPricePerKwh, 2),
    publicCostEuro: roundTo(publicSourceEnergyKwh * settings.publicPricePerKwh, 2),
    homeDurationHours: settings.homePowerKw > 0 ? roundTo(sourceEnergyKwh / settings.homePowerKw, 2) : 0,
    publicDurationHours: publicPowerKw > 0 ? roundTo(publicSourceEnergyKwh / publicPowerKw, 2) : 0,
  };
};

export const compareFuelCosts = (
  settings: ChargerSettings,
  homePvSharePercent: number,
): FuelComparisonResult => {
  const homeMixedPrice = pvGridMixedPrice(settings.homeGridPricePerKwh, settings.pvPricePerKwh, homePvSharePercent);
  const homeEfficiency = efficiencyFactor(settings.homeEfficiencyPercent);
  const sourceKwh = 10;
  const storedKwh = sourceKwh * homeEfficiency;
  const distanceFor10KwhKm = rangeFromEnergy(storedKwh, settings.consumptionKwh100Km);
  const petrolCostPer100Km = roundTo(settings.petrolConsumptionL100Km * settings.petrolPricePerLiter, 2);
  const electricityCostPer100Km = roundTo((settings.consumptionKwh100Km * homeMixedPrice) / homeEfficiency, 2);

  return {
    distanceFor10KwhKm,
    pvCostEuro: roundTo(sourceKwh * settings.pvPricePerKwh, 2),
    homeMixedCostEuro: roundTo(sourceKwh * homeMixedPrice, 2),
    gridOnlyCostEuro: roundTo(sourceKwh * settings.homeGridPricePerKwh, 2),
    publicCostEuro: roundTo(sourceKwh * settings.publicPricePerKwh, 2),
    petrolCostEuro: roundTo((distanceFor10KwhKm / 100) * petrolCostPer100Km, 2),
    electricityCostPer100Km,
    petrolCostPer100Km,
    savingPer100Km: roundTo(petrolCostPer100Km - electricityCostPer100Km, 2),
  };
};
