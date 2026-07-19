import { describe, expect, it, beforeEach } from 'vitest';
import { defaultSettings, defaultState } from './defaults';
import {
  calculateAllTargetCharges,
  calculateQuick,
  calculateQuickByDistance,
  calculateQuickByTime,
  calculateTargetCharge,
  calculateTimedCharge,
  compareFuelCosts,
  efficiencyFactor,
  estimateKonaDcDurationHours,
  kwhToPercent,
  percentToKwh,
  pvGridMixedPrice,
  rangeFromEnergy,
} from './calculations';
import { loadState } from './storage';
import { validateState } from './validation';

describe('CODEX calculations', () => {
  it('calculates the PV grid mixed price from the documented example', () => {
    expect(pvGridMixedPrice(0.3, 0.08, 50)).toBe(0.19);
    expect(pvGridMixedPrice(0.3, 0.08, 0)).toBe(0.3);
    expect(pvGridMixedPrice(0.3, 0.08, 100)).toBe(0.08);
  });

  it('synchronizes SOC and battery energy with boundaries', () => {
    expect(percentToKwh(50, 64)).toBe(32);
    expect(kwhToPercent(32, 64)).toBe(50);
    expect(percentToKwh(100, 64)).toBe(64);
    expect(percentToKwh(-10, 64)).toBe(0);
  });

  it('calculates current range from energy and consumption', () => {
    expect(rangeFromEnergy(32, 14)).toBe(229);
  });

  it('calculates energy need, source energy, costs and constant duration', () => {
    const result = calculateTargetCharge(30, 80, defaultSettings, 'home', 50, null, 1.6, false, 14);
    expect(result.targetEnergyKwh).toBe(51.2);
    expect(result.batteryEnergyNeededKwh).toBe(32);
    expect(result.sourceEnergyKwh).toBe(35.56);
    expect(result.costEuro).toBe(6.76);
    expect(result.durationHours).toBe(22.23);
    expect(result.addedRangeKm).toBe(229);
  });

  it('marks targets at or below current SOC as already reached', () => {
    const result = calculateTargetCharge(80, 50, defaultSettings, 'home', 50, null, 1.6, false, 14);
    expect(result.status).toBe('reached');
    expect(result.batteryEnergyNeededKwh).toBe(0);
    expect(result.costEuro).toBe(0);
    expect(result.durationHours).toBe(0);
  });

  it('calculates all selectable target SOC cards from 30 to 100 percent', () => {
    expect(calculateAllTargetCharges(40, defaultSettings, 'home', 50, null, 1.6, false, 14)).toHaveLength(8);
  });

  it('calculates the simplified Kona DC curve by touched SOC bands', () => {
    expect(estimateKonaDcDurationHours(49, 51, 150, 64, 0.9)).toBe(0.02);
    expect(estimateKonaDcDurationHours(10, 80, 150, 64, 0.9)).toBe(0.87);
    expect(estimateKonaDcDurationHours(10, 80, 50, 64, 0.9)).toBe(1.06);
  });

  it('caps time mode at battery capacity', () => {
    const result = calculateTimedCharge(95, 10, 50, defaultSettings, 'away', 50, null, 14);
    expect(result.endSocPercent).toBe(100);
    expect(result.storedEnergyKwh).toBe(3.2);
  });

  it('calculates electricity, petrol and saving per 100 km', () => {
    const result = compareFuelCosts(defaultSettings, 50);
    expect(result.electricityCostPer100Km).toBe(2.96);
    expect(result.petrolCostPer100Km).toBe(16);
    expect(result.savingPer100Km).toBe(13.04);
    expect(result.distanceFor10KwhKm).toBe(64);
  });

  it('handles quick calculator source and battery basis', () => {
    const source = calculateQuick(10, 'source', defaultSettings, 50, 50);
    const battery = calculateQuick(10, 'battery', defaultSettings, 50, 50);
    expect(source.batteryEnergyKwh).toBe(9);
    expect(battery.sourceEnergyKwh).toBe(11.11);
  });

  it('calculates quick calculator by time and distance', () => {
    expect(calculateQuickByTime(60, 1.6, defaultSettings, 'home', 50).sourceEnergyKwh).toBe(1.6);
    expect(calculateQuickByDistance(100, defaultSettings, 50, 50)).toMatchObject({
      batteryEnergyKwh: 14,
      addedRangeKm: 100,
    });
  });

  it('supports efficiency edge cases', () => {
    expect(efficiencyFactor(50)).toBe(0.5);
    expect(efficiencyFactor(100)).toBe(1);
  });

  it('validates invalid inputs with German messages', () => {
    const invalid = {
      ...defaultState,
      settings: { ...defaultSettings, homeEfficiencyPercent: 40, publicPricePerKwh: -1 },
    };
    const issues = validateState(invalid);
    expect(issues.some((issue) => issue.field === 'homeEfficiencyPercent')).toBe(true);
    expect(issues.some((issue) => issue.field === 'publicPricePerKwh')).toBe(true);
  });
});

describe('storage fallback', () => {
  beforeEach(() => localStorage.clear());

  it('falls back to defaults when local storage contains broken JSON', () => {
    localStorage.setItem('kona-laderechner.settings.v1', '{broken');
    expect(loadState().settings).toEqual(defaultSettings);
  });
});
