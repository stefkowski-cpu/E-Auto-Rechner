import { valueFromSelection } from './calculations';
import type { AppSettings, ChargeResult, DashboardInputs, Preset, PresetSelection, SavedChargeProcess } from '../types';

export type DashboardSummaryItem = {
  label: string;
  value: string;
  targetId: 'vehicle' | 'target' | 'charging' | 'consumption';
};

export const compactTimestamp = (date = new Date()): string => {
  const part = (value: number) => value.toString().padStart(2, '0');
  const year = part(date.getFullYear() % 100);
  const month = part(date.getMonth() + 1);
  const day = part(date.getDate());
  const hours = part(date.getHours());
  const minutes = part(date.getMinutes());

  return `${year}${month}${day}${hours}${minutes}`;
};

export const makeCsvFilename = (date = new Date()): string => `KOna-Rechner_${compactTimestamp(date)}.csv`;

const csvNumber = (value: number, fractionDigits?: number): string => {
  const safeValue = Number.isFinite(value) ? value : 0;
  if (fractionDigits !== undefined) {
    return safeValue.toLocaleString('de-DE', { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits });
  }

  return String(safeValue).replace('.', ',');
};

const csvEscape = (value: string | number): string => {
  const text = typeof value === 'number' ? csvNumber(value) : value;
  return `"${text.split('"').join('""')}"`;
};

const selectedLabel = (selection: PresetSelection, presets: Preset[]): string => {
  if (selection.mode === 'custom') {
    return 'individuell';
  }

  return presets.find((preset) => preset.id === selection.presetId)?.label ?? 'individuell';
};

export const selectedDashboardSummary = (
  settings: AppSettings,
  dashboard: DashboardInputs,
  result: ChargeResult,
): DashboardSummaryItem[] => [
  { label: 'Ist', value: `${csvNumber(dashboard.currentSocPercent)} %`, targetId: 'vehicle' },
  { label: 'Ziel', value: `${csvNumber(result.targetSocPercent)} % (+${csvNumber(result.additionalSocPercent)})`, targetId: 'target' },
  {
    label: 'Volumen',
    value: `${selectedLabel(dashboard.chargeVolume, settings.presets.chargeVolume)} · ${csvNumber(result.chargeVolumeKwh, 2)} kWh`,
    targetId: 'charging',
  },
  {
    label: 'Strom',
    value: `${selectedLabel(dashboard.electricityPrice, settings.presets.electricityPrice)} · ${csvNumber(
      valueFromSelection(dashboard.electricityPrice, settings.presets.electricityPrice),
      2,
    )} €/kWh`,
    targetId: 'charging',
  },
  {
    label: 'Verbrauch',
    value: `${selectedLabel(dashboard.consumption, settings.presets.consumption)} · ${csvNumber(
      valueFromSelection(dashboard.consumption, settings.presets.consumption),
      2,
    )} kWh/100 km`,
    targetId: 'consumption',
  },
];

const csvHeader = [
  'Zeitstempel',
  'ID',
  'Kilometerstand',
  'Ladezustand IST (%)',
  'Ladezustand SOLL (%)',
  'Zusätzliche Prozentpunkte',
  'Ziel-Auswahl',
  'Ladevolumen-Auswahl',
  'Ladevolumen (kWh)',
  'Ladezeit (h)',
  'Strompreis-Auswahl',
  'Strompreis (EUR/kWh)',
  'Verbrauch-Auswahl',
  'Verbrauch (kWh/100 km)',
  'Zusätzliche Reichweite (km)',
  'Reichweite nach Laden (km)',
  'Ladekosten (EUR)',
  'Preis pro 100 km (EUR)',
  'Verbrenner pro 100 km (EUR)',
  'Ersparnis für Ladung (EUR)',
  'Ersparnis auf 100 km (EUR)',
];

export const savedProcessToCsvRow = (
  process: SavedChargeProcess,
  settings: AppSettings,
  dashboard: DashboardInputs,
  result: ChargeResult,
): string[] => [
  compactTimestamp(new Date(process.timestamp)),
  process.id,
  csvNumber(process.odometerKm),
  csvNumber(process.currentSocPercent),
  csvNumber(process.targetSocPercent),
  csvNumber(process.additionalSocPercent),
  dashboard.targetMode === 'target' ? `${dashboard.targetSocPercent} %` : 'individuell zusätzlich',
  selectedLabel(dashboard.chargeVolume, settings.presets.chargeVolume),
  csvNumber(process.chargeVolumeKwh, 2),
  csvNumber(process.chargeTimeHours, 2),
  selectedLabel(dashboard.electricityPrice, settings.presets.electricityPrice),
  csvNumber(process.electricityPricePerKwh, 2),
  selectedLabel(dashboard.consumption, settings.presets.consumption),
  csvNumber(process.consumptionKwh100Km, 2),
  csvNumber(process.addedRangeKm),
  csvNumber(process.rangeAfterChargeKm),
  csvNumber(process.chargeCostEuro, 2),
  csvNumber(process.pricePer100KmEuro, 2),
  csvNumber(result.combustionPricePer100KmEuro, 2),
  csvNumber(process.savingForChargeEuro, 2),
  csvNumber(process.savingPer100KmEuro, 2),
];

export const csvRowsToDocument = (rows: string[][]): string =>
  [csvHeader, ...rows].map((row) => row.map(csvEscape).join(';')).join('\r\n');

export const savedProcessToCsv = (
  process: SavedChargeProcess,
  settings: AppSettings,
  dashboard: DashboardInputs,
  result: ChargeResult,
): string => csvRowsToDocument([savedProcessToCsvRow(process, settings, dashboard, result)]);
