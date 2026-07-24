import { beforeEach, describe, expect, it } from 'vitest';
import { defaultDashboardInputs, defaultSettings, defaultState } from './defaults';
import {
  calculateChargeResult,
  normalizeTargetSoc,
  percentToKwh,
  rangeFromEnergy,
  roundTo,
  toSavedChargeProcess,
  valueFromSelection,
} from './calculations';
import { csvRowsToDocument, makeCsvFilename, savedProcessToCsvRow, selectedDashboardSummary } from './csvExport';
import { loadState } from './storage';
import { validateState } from './validation';

describe('wireframe charge calculations', () => {
  it('calculates current energy and range from SOC', () => {
    expect(percentToKwh(85, 64)).toBe(54.4);
    expect(rangeFromEnergy(54.4, 15)).toBe(363);
  });

  it('normalizes target SOC from preset target or additional points', () => {
    expect(normalizeTargetSoc({ ...defaultDashboardInputs, currentSocPercent: 85, targetMode: 'target', targetSocPercent: 90 })).toBe(90);
    expect(normalizeTargetSoc({ ...defaultDashboardInputs, currentSocPercent: 85, targetMode: 'additional', additionalSocPercent: 5 })).toBe(90);
    expect(normalizeTargetSoc({ ...defaultDashboardInputs, currentSocPercent: 90, targetMode: 'target', targetSocPercent: 80 })).toBe(90);
  });

  it('calculates the dashboard KPI result without negative values', () => {
    const result = calculateChargeResult(defaultSettings, {
      ...defaultDashboardInputs,
      currentSocPercent: 85,
      targetSocPercent: 90,
      chargeVolume: { mode: 'preset', presetId: 'vol-home', customValue: 10 },
      electricityPrice: { mode: 'preset', presetId: 'price-grid', customValue: 0.4 },
      consumption: { mode: 'custom', presetId: 'consumption-normal', customValue: 15 },
    });

    expect(result.currentEnergyKwh).toBe(54.4);
    expect(result.targetEnergyKwh).toBe(57.6);
    expect(result.additionalSocPercent).toBe(5);
    expect(result.chargeVolumeKwh).toBe(3.2);
    expect(result.addedRangeKm).toBe(21);
    expect(result.rangeAfterChargeKm).toBe(384);
    expect(result.chargeCostEuro).toBe(0.96);
    expect(result.pricePer100KmEuro).toBe(4.5);
    expect(result.savingPer100KmEuro).toBe(11.5);
    expect(result.savingForChargeEuro).toBe(2.42);
    expect(result.chargeTimeHours).toBe(2);
  });

  it('caps charge volume at target energy need', () => {
    const result = calculateChargeResult(defaultSettings, {
      ...defaultDashboardInputs,
      currentSocPercent: 98,
      targetSocPercent: 100,
      chargeVolume: { mode: 'preset', presetId: 'vol-dc77', customValue: 77 },
    });

    expect(result.chargeVolumeKwh).toBe(1.28);
  });

  it('resolves custom and preset values', () => {
    expect(valueFromSelection({ mode: 'custom', presetId: 'x', customValue: 12 }, defaultSettings.presets.chargeVolume)).toBe(12);
    expect(valueFromSelection({ mode: 'preset', presetId: 'vol-ac22', customValue: 12 }, defaultSettings.presets.chargeVolume)).toBe(22);
  });

  it('updates calculations immediately when selected preset settings change', () => {
    const settings = {
      ...defaultSettings,
      presets: {
        ...defaultSettings.presets,
        electricityPrice: defaultSettings.presets.electricityPrice.map((preset) =>
          preset.id === 'price-grid' ? { ...preset, value: 0.5 } : preset,
        ),
      },
    };
    const result = calculateChargeResult(settings, {
      ...defaultDashboardInputs,
      electricityPrice: { mode: 'preset', presetId: 'price-grid', customValue: 0.3 },
    });

    expect(result.pricePer100KmEuro).toBe(8);
  });

  it('rounds invalid values to safe zero', () => {
    expect(roundTo(Number.NaN)).toBe(0);
    expect(roundTo(Number.POSITIVE_INFINITY)).toBe(0);
    expect(roundTo(-5)).toBe(0);
  });

  it('creates a saved charge process with required fields', () => {
    const result = calculateChargeResult(defaultSettings, defaultDashboardInputs);
    const saved = toSavedChargeProcess(defaultSettings, defaultDashboardInputs, result);
    expect(saved.id).toBeTruthy();
    expect(saved.timestamp).toBeTruthy();
    expect(saved.odometerKm).toBe(defaultDashboardInputs.odometerKm);
    expect(saved.chargeCostEuro).toBe(result.chargeCostEuro);
    expect(saved.chargeTimeHours).toBe(result.chargeTimeHours);
  });

  it('creates the requested CSV filename schema', () => {
    expect(makeCsvFilename(new Date(2026, 6, 24, 9, 5))).toBe('KOna-Rechner_2607240905.csv');
  });

  it('exports the saved process as semicolon CSV with German decimals', () => {
    const result = calculateChargeResult(defaultSettings, defaultDashboardInputs);
    const saved = toSavedChargeProcess(defaultSettings, defaultDashboardInputs, result);
    const row = savedProcessToCsvRow(saved, defaultSettings, defaultDashboardInputs, result);
    const csv = csvRowsToDocument([row]);

    expect(csv).toContain('"Zeitstempel";"ID";"Kilometerstand"');
    expect(csv).toContain('"Ladezeit (h)"');
    expect(csv).toContain('"Ladekosten (EUR)"');
    expect(csv).toContain('"0,19"');
  });

  it('continues a CSV document with one row per saved process', () => {
    const result = calculateChargeResult(defaultSettings, defaultDashboardInputs);
    const first = savedProcessToCsvRow(toSavedChargeProcess(defaultSettings, defaultDashboardInputs, result), defaultSettings, defaultDashboardInputs, result);
    const second = savedProcessToCsvRow(toSavedChargeProcess(defaultSettings, defaultDashboardInputs, result), defaultSettings, defaultDashboardInputs, result);
    const csv = csvRowsToDocument([first, second]);

    expect(csv.split('\r\n')).toHaveLength(3);
  });

  it('summarizes selected dashboard values for the pinned result area', () => {
    const result = calculateChargeResult(defaultSettings, defaultDashboardInputs);
    const summary = selectedDashboardSummary(defaultSettings, defaultDashboardInputs, result);

    expect(summary.map((item) => item.label)).toEqual(['Ist', 'Ziel', 'Volumen', 'Strom', 'Verbrauch']);
  });
});

describe('validation and storage', () => {
  beforeEach(() => localStorage.clear());

  it('validates invalid dashboard inputs', () => {
    const invalid = {
      ...defaultState,
      dashboard: {
        ...defaultState.dashboard,
        currentSocPercent: 120,
        odometerKm: -1,
        consumption: { ...defaultState.dashboard.consumption, mode: 'custom' as const, customValue: 0 },
      },
    };

    const issues = validateState(invalid);
    expect(issues.some((issue) => issue.field === 'currentSocPercent')).toBe(true);
    expect(issues.some((issue) => issue.field === 'odometerKm')).toBe(true);
    expect(issues.some((issue) => issue.field === 'consumption')).toBe(true);
  });

  it('shows a friendly issue when target SOC is below current SOC', () => {
    const issues = validateState({
      ...defaultState,
      dashboard: {
        ...defaultState.dashboard,
        currentSocPercent: 80,
        targetMode: 'target',
        targetSocPercent: 50,
      },
    });

    expect(issues.some((issue) => issue.message.includes('Ziel liegt unter dem aktuellen Ladezustand'))).toBe(true);
  });

  it('falls back to defaults when local storage contains broken JSON', () => {
    localStorage.setItem('e-auto-rechner.settings.v2', '{broken');
    expect(loadState().settings).toEqual(defaultSettings);
  });
});
