import { valueFromSelection } from './calculations';
import type { AppSettings, ChargeResult, DashboardInputs, Preset, PresetSelection, SavedChargeProcess } from '../types';

export const makeCsvFilename = (date = new Date()): string => {
  const part = (value: number) => value.toString().padStart(2, '0');
  const year = part(date.getFullYear() % 100);
  const month = part(date.getMonth() + 1);
  const day = part(date.getDate());
  const hours = part(date.getHours());
  const minutes = part(date.getMinutes());

  return `KOna-Rechner_${year}${month}${day}${hours}${minutes}.csv`;
};

const csvNumber = (value: number): string => {
  const safeValue = Number.isFinite(value) ? value : 0;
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
): string[] => [
  `Ziel ${csvNumber(result.targetSocPercent)} % (+${csvNumber(result.additionalSocPercent)} %-Punkte)`,
  `Volumen ${selectedLabel(dashboard.chargeVolume, settings.presets.chargeVolume)}: ${csvNumber(result.chargeVolumeKwh)} kWh`,
  `Leistung ${selectedLabel(dashboard.chargePower, settings.presets.chargePower)}: ${csvNumber(
    valueFromSelection(dashboard.chargePower, settings.presets.chargePower),
  )} kW`,
  `Strom ${selectedLabel(dashboard.electricityPrice, settings.presets.electricityPrice)}: ${csvNumber(
    valueFromSelection(dashboard.electricityPrice, settings.presets.electricityPrice),
  )} €/kWh`,
  `Verbrauch ${selectedLabel(dashboard.consumption, settings.presets.consumption)}: ${csvNumber(
    valueFromSelection(dashboard.consumption, settings.presets.consumption),
  )} kWh/100 km`,
];

export const savedProcessToCsv = (
  process: SavedChargeProcess,
  settings: AppSettings,
  dashboard: DashboardInputs,
  result: ChargeResult,
): string => {
  const rows: Array<[string, string | number]> = [
    ['ID', process.id],
    ['Zeitstempel', process.timestamp],
    ['Kilometerstand', process.odometerKm],
    ['Ladezustand IST (%)', process.currentSocPercent],
    ['Ladezustand SOLL (%)', process.targetSocPercent],
    ['Zusätzliche Prozentpunkte', process.additionalSocPercent],
    ['Ziel-Auswahl', dashboard.targetMode === 'target' ? `${dashboard.targetSocPercent} %` : 'individuell zusätzlich'],
    ['Ladevolumen-Auswahl', selectedLabel(dashboard.chargeVolume, settings.presets.chargeVolume)],
    ['Ladevolumen (kWh)', process.chargeVolumeKwh],
    ['Ladeleistung-Auswahl', selectedLabel(dashboard.chargePower, settings.presets.chargePower)],
    ['Ladeleistung (kW)', process.chargePowerKw],
    ['Strompreis-Auswahl', selectedLabel(dashboard.electricityPrice, settings.presets.electricityPrice)],
    ['Strompreis (EUR/kWh)', process.electricityPricePerKwh],
    ['Verbrauch-Auswahl', selectedLabel(dashboard.consumption, settings.presets.consumption)],
    ['Verbrauch (kWh/100 km)', process.consumptionKwh100Km],
    ['Zeit bis voll (h)', process.timeToFullHours],
    ['Zusätzliche Reichweite (km)', process.addedRangeKm],
    ['Reichweite nach Laden (km)', process.rangeAfterChargeKm],
    ['Ladekosten (EUR)', process.chargeCostEuro],
    ['Preis pro 100 km (EUR)', process.pricePer100KmEuro],
    ['Verbrenner pro 100 km (EUR)', result.combustionPricePer100KmEuro],
    ['Ersparnis für Ladung (EUR)', process.savingForChargeEuro],
    ['Ersparnis auf 100 km (EUR)', process.savingPer100KmEuro],
  ];

  return ['Feld;Wert', ...rows.map(([label, value]) => `${csvEscape(label)};${csvEscape(value)}`)].join('\r\n');
};
