import type { AppSettings, ChargeResult, DashboardInputs, Preset, PresetSelection, SavedChargeProcess } from '../types';

export const clamp = (value: number, min: number, max: number): number =>
  Number.isFinite(value) ? Math.min(Math.max(value, min), max) : min;

export const roundTo = (value: number, digits = 2): number => {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export const percentToKwh = (percent: number, capacityKwh: number): number =>
  roundTo((clamp(percent, 0, 100) / 100) * Math.max(capacityKwh, 0), 2);

export const rangeFromEnergy = (energyKwh: number, consumptionKwh100Km: number): number =>
  consumptionKwh100Km <= 0 ? 0 : Math.round((Math.max(energyKwh, 0) / consumptionKwh100Km) * 100);

export const valueFromSelection = (selection: PresetSelection, presets: Preset[]): number => {
  if (selection.mode === 'custom') {
    return Math.max(selection.customValue, 0);
  }

  return presets.find((preset) => preset.id === selection.presetId)?.value ?? Math.max(selection.customValue, 0);
};

export const normalizeTargetSoc = (inputs: DashboardInputs): number => {
  const current = clamp(inputs.currentSocPercent, 0, 100);
  const target =
    inputs.targetMode === 'additional'
      ? current + Math.max(inputs.additionalSocPercent, 0)
      : inputs.targetSocPercent;

  return clamp(Math.max(target, current), 0, 100);
};

export const calculateChargeResult = (settings: AppSettings, inputs: DashboardInputs): ChargeResult => {
  const batteryCapacity = Math.max(settings.batteryCapacityKwh, 0);
  const currentSocPercent = clamp(inputs.currentSocPercent, 0, 100);
  const targetSocPercent = normalizeTargetSoc(inputs);
  const additionalSocPercent = roundTo(Math.max(targetSocPercent - currentSocPercent, 0), 1);
  const currentEnergyKwh = percentToKwh(currentSocPercent, batteryCapacity);
  const targetEnergyKwh = percentToKwh(targetSocPercent, batteryCapacity);
  const neededVolumeKwh = roundTo(Math.max(targetEnergyKwh - currentEnergyKwh, 0), 2);
  const selectedVolume = valueFromSelection(inputs.chargeVolume, settings.presets.chargeVolume);
  const chargeVolumeKwh = Math.min(Math.max(selectedVolume, 0), neededVolumeKwh);
  const consumptionKwh100Km = Math.max(valueFromSelection(inputs.consumption, settings.presets.consumption), 0);
  const chargePowerKw = Math.max(valueFromSelection(inputs.chargePower, settings.presets.chargePower), 0);
  const electricityPricePerKwh = Math.max(valueFromSelection(inputs.electricityPrice, settings.presets.electricityPrice), 0);
  const chargeCostEuro = roundTo(chargeVolumeKwh * electricityPricePerKwh, 2);
  const addedRangeKm = rangeFromEnergy(chargeVolumeKwh, consumptionKwh100Km);
  const rangeAfterChargeKm = rangeFromEnergy(currentEnergyKwh + chargeVolumeKwh, consumptionKwh100Km);
  const pricePer100KmEuro = consumptionKwh100Km > 0 ? roundTo(consumptionKwh100Km * electricityPricePerKwh, 2) : 0;
  const combustionPricePer100KmEuro = roundTo(settings.petrolConsumptionL100Km * settings.petrolPricePerLiter, 2);
  const savingPer100KmEuro = roundTo(Math.max(combustionPricePer100KmEuro - pricePer100KmEuro, 0), 2);
  const savingForChargeEuro = roundTo((addedRangeKm / 100) * savingPer100KmEuro, 2);
  const timeToFullHours = chargePowerKw > 0 ? roundTo(neededVolumeKwh / chargePowerKw, 2) : 0;

  return {
    targetSocPercent,
    additionalSocPercent,
    currentEnergyKwh,
    currentRangeKm: rangeFromEnergy(currentEnergyKwh, consumptionKwh100Km),
    targetEnergyKwh,
    chargeVolumeKwh: roundTo(chargeVolumeKwh, 2),
    addedRangeKm,
    rangeAfterChargeKm,
    chargeCostEuro,
    pricePer100KmEuro,
    combustionPricePer100KmEuro,
    savingForChargeEuro,
    savingPer100KmEuro,
    timeToFullHours,
  };
};

export const toSavedChargeProcess = (
  settings: AppSettings,
  inputs: DashboardInputs,
  result: ChargeResult,
): SavedChargeProcess => ({
  id: crypto.randomUUID(),
  timestamp: new Date().toISOString(),
  odometerKm: Math.round(Math.max(inputs.odometerKm, 0)),
  currentSocPercent: clamp(inputs.currentSocPercent, 0, 100),
  targetSocPercent: result.targetSocPercent,
  additionalSocPercent: result.additionalSocPercent,
  consumptionKwh100Km: valueFromSelection(inputs.consumption, settings.presets.consumption),
  chargePowerKw: valueFromSelection(inputs.chargePower, settings.presets.chargePower),
  electricityPricePerKwh: valueFromSelection(inputs.electricityPrice, settings.presets.electricityPrice),
  chargeVolumeKwh: result.chargeVolumeKwh,
  timeToFullHours: result.timeToFullHours,
  addedRangeKm: result.addedRangeKm,
  rangeAfterChargeKm: result.rangeAfterChargeKm,
  chargeCostEuro: result.chargeCostEuro,
  pricePer100KmEuro: result.pricePer100KmEuro,
  savingForChargeEuro: result.savingForChargeEuro,
  savingPer100KmEuro: result.savingPer100KmEuro,
});
