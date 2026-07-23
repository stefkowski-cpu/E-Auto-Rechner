export const formatKwh = (value: number): string =>
  new Intl.NumberFormat('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value) + ' kWh';

export const formatPercent = (value: number): string =>
  new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(value) + ' %';

export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(value);

export const formatPricePerKwh = (value: number): string =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(value) +
  '/kWh';

export const formatHours = (hours: number): string => {
  const totalMinutes = Math.round(Math.max(hours, 0) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h} h ${m.toString().padStart(2, '0')} min`;
};

export const formatClockHours = (hours: number): string => {
  const totalMinutes = Math.round(Math.max(hours, 0) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} h`;
};

export const formatKm = (value: number): string =>
  new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(value) + ' km';

export const formatOdometer = (value: number): string =>
  new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(value);
