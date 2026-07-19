import type { AppState, ValidationIssue } from '../types';

const range = (issues: ValidationIssue[], field: string, value: number, min: number, max: number, label: string) => {
  if (!Number.isFinite(value)) {
    issues.push({ field: 'stored-data', message: `${label} ist keine gueltige Zahl.` });
    return;
  }

  if (value < min || value > max) {
    issues.push({ field, message: `${label} muss zwischen ${min} und ${max} liegen.` });
  }
};

export const validateState = (state: AppState): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];
  const { settings, session, quick } = state;

  range(issues, 'batteryCapacityKwh', settings.batteryCapacityKwh, 20, 120, 'Akkukapazitaet');
  range(issues, 'homeGridPricePerKwh', settings.homeGridPricePerKwh, 0, 2, 'Netzstrompreis zuhause');
  range(issues, 'pvPricePerKwh', settings.pvPricePerKwh, 0, 2, 'PV-Preis');
  range(issues, 'defaultHomePvSharePercent', settings.defaultHomePvSharePercent, 0, 100, 'Standard-PV-Anteil');
  range(issues, 'consumptionKwh100Km', settings.consumptionKwh100Km, 1, 40, 'Verbrauch');
  range(issues, 'petrolPricePerLiter', settings.petrolPricePerLiter, 0, 5, 'Benzinpreis');
  range(issues, 'petrolConsumptionL100Km', settings.petrolConsumptionL100Km, 1, 20, 'Benzinverbrauch');
  range(issues, 'publicPricePerKwh', settings.publicPricePerKwh, 0, 2, 'Preis oeffentliche Ladestation');
  range(issues, 'homePowerKw', settings.homePowerKw, 0.1, 22, 'Ladeleistung zuhause');
  range(issues, 'homeEfficiencyPercent', settings.homeEfficiencyPercent, 50, 100, 'AC-Ladeeffizienz zuhause');
  range(issues, 'dcEfficiencyPercent', settings.dcEfficiencyPercent, 50, 100, 'DC-Ladeeffizienz unterwegs');
  range(issues, 'currentSocPercent', session.currentSocPercent, 0, 100, 'Aktueller Ladezustand');
  range(issues, 'currentEnergyKwh', session.currentEnergyKwh, 0, settings.batteryCapacityKwh, 'Aktuelle Akkuenergie');
  range(issues, 'displayedRangeKm', session.displayedRangeKm, 0, 1000, 'Angezeigte Reichweite');
  range(issues, 'sessionConsumptionKwh100Km', session.consumptionKwh100Km, 1, 40, 'Aktueller Verbrauch');
  range(issues, 'homePvSharePercent', session.homePvSharePercent, 0, 100, 'PV-Anteil dieses Ladevorgangs');
  range(issues, 'publicPowerKw', session.publicPowerKw, 0.1, 350, 'Ladeleistung unterwegs');
  range(issues, 'customPublicPowerKw', session.customPublicPowerKw, 0.1, 350, 'Benutzerdefinierte Ladeleistung');
  range(issues, 'plannedHours', session.plannedHours, 0, 48, 'Stunden');
  range(issues, 'plannedMinutes', session.plannedMinutes, 0, 59, 'Minuten');
  range(issues, 'selectedTargetSocPercent', session.selectedTargetSocPercent, 30, 100, 'Ziel-Ladezustand');
  range(issues, 'quickEnergyKwh', quick.energyKwh, 0, 200, 'Geladene Energiemenge');
  range(issues, 'quickTimeMinutes', quick.timeMinutes, 0, 24 * 60, 'Schnellrechner-Ladezeit');
  range(issues, 'quickDistanceKm', quick.distanceKm, 0, 2000, 'Schnellrechner-Kilometer');

  if (session.priceOverridePerKwh !== null) {
    range(issues, 'priceOverridePerKwh', session.priceOverridePerKwh, 0, 2, 'Manueller Strompreis');
  }

  return issues;
};
