import type { AppState, ValidationIssue } from '../types';
import { valueFromSelection } from './calculations';

const range = (issues: ValidationIssue[], field: string, value: number, min: number, max: number, label: string) => {
  if (!Number.isFinite(value)) {
    issues.push({ field: 'stored-data', message: `${label} ist keine gültige Zahl.` });
    return;
  }

  if (value < min || value > max) {
    issues.push({ field, message: `${label} muss zwischen ${min} und ${max} liegen.` });
  }
};

export const validateState = (state: AppState): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];
  const { settings, dashboard } = state;

  range(issues, 'batteryCapacityKwh', settings.batteryCapacityKwh, 1, 200, 'Ladekapazität');
  range(issues, 'petrolPricePerLiter', settings.petrolPricePerLiter, 0, 5, 'Benzinpreis');
  range(issues, 'petrolConsumptionL100Km', settings.petrolConsumptionL100Km, 1, 25, 'Benzinverbrauch');
  range(issues, 'currentSocPercent', dashboard.currentSocPercent, 0, 100, 'Ladezustand IST');
  range(issues, 'targetSocPercent', dashboard.targetSocPercent, 0, 100, 'Ladezustand SOLL');
  range(issues, 'additionalSocPercent', dashboard.additionalSocPercent, 0, 100, 'Zusatz-Prozentpunkte');
  range(issues, 'odometerKm', dashboard.odometerKm, 0, 2000000, 'Kilometerstand');

  if (dashboard.targetMode === 'target' && dashboard.targetSocPercent < dashboard.currentSocPercent) {
    issues.push({
      field: 'targetSocPercent',
      message: 'Dein Ziel liegt unter dem aktuellen Ladezustand. Bitte wähle einen höheren Zielwert oder nutze zusätzliche Prozentpunkte.',
    });
  }

  const consumption = valueFromSelection(dashboard.consumption, settings.presets.consumption);
  const price = valueFromSelection(dashboard.electricityPrice, settings.presets.electricityPrice);
  const volume = valueFromSelection(dashboard.chargeVolume, settings.presets.chargeVolume);

  range(issues, 'consumption', consumption, 0.1, 80, 'Verbrauch');
  range(issues, 'electricityPrice', price, 0, 5, 'Strompreis');
  range(issues, 'chargeVolume', volume, 0, 200, 'Ladevolumen');

  return issues;
};
