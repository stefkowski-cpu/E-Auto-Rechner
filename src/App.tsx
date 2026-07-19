import {
  BatteryCharging,
  Clock,
  Euro,
  Gauge,
  Home,
  Moon,
  PlugZap,
  RotateCcw,
  Settings,
  Sun,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  calculateAllTargetCharges,
  calculateQuick,
  calculateQuickByDistance,
  calculateQuickByTime,
  calculateTimedCharge,
  kwhToPercent,
  percentToKwh,
  rangeFromEnergy,
  resolvePrice,
  roundTo,
} from './domain/calculations';
import { consumptionOptions, publicPowerOptions, pvShareOptions, targetSocOptions } from './domain/defaults';
import { formatCurrency, formatHours, formatKwh, formatPercent, formatPricePerKwh } from './domain/formatting';
import { resetStoredState, saveState, loadState } from './domain/storage';
import { validateState } from './domain/validation';
import type { AppState, ChargeLocation, QuickCalculatorMode, QuickEnergyBasis, TargetSoc } from './types';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const numberFromInput = (value: string): number => {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

const Input = ({
  label,
  value,
  min,
  max,
  step = 0.1,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) => (
  <label className="field">
    <span>{label}</span>
    <span className="input-wrap">
      <input
        type="number"
        inputMode="decimal"
        value={Number.isInteger(value) ? value : String(value)}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(numberFromInput(event.target.value))}
      />
      {suffix ? <b>{suffix}</b> : null}
    </span>
  </label>
);

const Select = ({
  label,
  value,
  onChange,
  options,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  options: number[];
  suffix?: string;
}) => (
  <label className="field">
    <span>{label}</span>
    <span className="input-wrap">
      <select value={value} onChange={(event) => onChange(numberFromInput(event.target.value))}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
            {suffix ? ` ${suffix}` : ''}
          </option>
        ))}
      </select>
    </span>
  </label>
);

const Result = ({ label, value }: { label: string; value: string }) => (
  <div className="result">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

export const App = () => {
  const [state, setState] = useState<AppState>(() => loadState());
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installStatus, setInstallStatus] = useState('Offline bereit');

  const settings = state.settings;
  const session = state.session;
  const currentPrice = useMemo(
    () => resolvePrice(settings, session.location, session.homePvSharePercent, session.priceOverridePerKwh),
    [settings, session.homePvSharePercent, session.location, session.priceOverridePerKwh],
  );
  const selectedPower = session.location === 'home' ? settings.homePowerKw : session.publicPowerKw;
  const targetResults = useMemo(
    () =>
      calculateAllTargetCharges(
        session.currentSocPercent,
        settings,
        session.location,
        session.homePvSharePercent,
        session.priceOverridePerKwh,
        selectedPower,
        session.location === 'away' && session.useDcCurve,
        session.consumptionKwh100Km,
      ),
    [settings, session, selectedPower],
  );
  const selectedTarget = targetResults.find((result) => result.targetSocPercent === session.selectedTargetSocPercent) ?? targetResults[0];
  const timedResult = useMemo(
    () =>
      calculateTimedCharge(
        session.currentSocPercent,
        session.plannedHours + session.plannedMinutes / 60,
        selectedPower,
        settings,
        session.location,
        session.homePvSharePercent,
        session.priceOverridePerKwh,
        session.consumptionKwh100Km,
      ),
    [settings, session, selectedPower],
  );
  const quickResult = useMemo(
    () => {
      if (state.quick.mode === 'time') {
        return calculateQuickByTime(
          state.quick.timeMinutes,
          selectedPower,
          settings,
          session.location,
          session.homePvSharePercent,
        );
      }

      if (state.quick.mode === 'distance') {
        return calculateQuickByDistance(state.quick.distanceKm, settings, session.homePvSharePercent, session.publicPowerKw);
      }

      return calculateQuick(state.quick.energyKwh, state.quick.basis, settings, session.homePvSharePercent, session.publicPowerKw);
    },
    [settings, session.homePvSharePercent, session.location, session.publicPowerKw, selectedPower, state.quick],
  );
  const priceComparison = useMemo(
    () => calculateQuick(10, 'source', settings, session.homePvSharePercent, session.publicPowerKw),
    [settings, session.homePvSharePercent, session.publicPowerKw],
  );
  const issues = useMemo(() => validateState(state), [state]);
  const isPublicPreset = (publicPowerOptions as readonly number[]).includes(session.publicPowerKw);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = state.theme === 'system' ? (systemDark ? 'dark' : 'light') : state.theme;
  }, [state.theme]);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setInstallStatus('Installation verfuegbar');
    };
    const onInstalled = () => setInstallStatus('Installiert');
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const patchSettings = (patch: Partial<AppState['settings']>) =>
    setState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  const patchSession = (patch: Partial<AppState['session']>) =>
    setState((current) => ({ ...current, session: { ...current.session, ...patch } }));
  const patchQuick = (patch: Partial<AppState['quick']>) =>
    setState((current) => ({ ...current, quick: { ...current.quick, ...patch } }));

  const updateCurrentSoc = (soc: number) => {
    const currentEnergyKwh = percentToKwh(soc, settings.batteryCapacityKwh);
    patchSession({
      currentSocPercent: roundTo(soc, 1),
      currentEnergyKwh,
      displayedRangeKm: session.isManualRange
        ? session.displayedRangeKm
        : rangeFromEnergy(currentEnergyKwh, session.consumptionKwh100Km),
    });
  };

  const updateCurrentEnergy = (energy: number) => {
    const clampedEnergy = Math.min(Math.max(energy, 0), settings.batteryCapacityKwh);
    patchSession({
      currentEnergyKwh: roundTo(clampedEnergy, 2),
      currentSocPercent: kwhToPercent(clampedEnergy, settings.batteryCapacityKwh),
      displayedRangeKm: session.isManualRange
        ? session.displayedRangeKm
        : rangeFromEnergy(clampedEnergy, session.consumptionKwh100Km),
    });
  };

  const updateConsumption = (consumptionKwh100Km: number) => {
    patchSession({
      consumptionKwh100Km,
      displayedRangeKm: session.isManualRange
        ? session.displayedRangeKm
        : rangeFromEnergy(session.currentEnergyKwh, consumptionKwh100Km),
    });
  };

  const updateBatteryCapacity = (batteryCapacityKwh: number) => {
    setState((current) => {
      const currentEnergyKwh = percentToKwh(current.session.currentSocPercent, batteryCapacityKwh);
      return {
        ...current,
        settings: { ...current.settings, batteryCapacityKwh },
        session: {
          ...current.session,
          currentEnergyKwh,
          displayedRangeKm: current.session.isManualRange
            ? current.session.displayedRangeKm
            : rangeFromEnergy(currentEnergyKwh, current.session.consumptionKwh100Km),
        },
      };
    });
  };

  const setLocation = (location: ChargeLocation) => {
    patchSession({ location, useDcCurve: location === 'away' });
  };

  const restoreCalculatedRange = () => {
    patchSession({
      isManualRange: false,
      displayedRangeKm: rangeFromEnergy(session.currentEnergyKwh, session.consumptionKwh100Km),
    });
  };

  const resetAll = () => {
    if (window.confirm('Standardwerte wirklich wiederherstellen?')) {
      setState(resetStoredState());
    }
  };

  const installApp = async () => {
    if (!installPrompt) {
      setInstallStatus('Im Browser-Menue installierbar');
      window.alert('Das Steckersymbol steht fuer die PWA-Installation. Dieser Browser zeigt aktuell keinen direkten Installationsdialog an; pruefe das Browser-Menue.');
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallStatus(choice.outcome === 'accepted' ? 'Installiert' : 'Installation abgebrochen');
    setInstallPrompt(null);
  };

  const fuel = {
    electricityCostPer100Km: (session.consumptionKwh100Km * currentPrice) / (session.location === 'home' ? settings.homeEfficiencyPercent : settings.dcEfficiencyPercent) * 100,
    petrolCostPer100Km: settings.petrolConsumptionL100Km * settings.petrolPricePerLiter,
  };
  const savingPer100Km = roundTo(fuel.petrolCostPer100Km - fuel.electricityCostPer100Km, 2);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Hyundai Kona Elektro 64 kWh</p>
          <h1>Kona LadeRechner</h1>
          <p className="subtitle">Reichweite, Ladezeit und Kosten auf einen Blick</p>
        </div>
        <div className="top-actions">
          <button className="icon-button" type="button" title={installStatus} onClick={installApp}>
            <PlugZap aria-hidden="true" />
          </button>
          <a className="icon-button" href="#settings" title="Einstellungen">
            <Settings aria-hidden="true" />
          </a>
          <button
            className="icon-button"
            type="button"
            title="Darstellung wechseln"
            onClick={() =>
              setState((current) => ({
                ...current,
                theme: current.theme === 'system' ? 'light' : current.theme === 'light' ? 'dark' : 'system',
              }))
            }
          >
            {state.theme === 'dark' ? <Sun aria-hidden="true" /> : state.theme === 'light' ? <Moon aria-hidden="true" /> : <Gauge aria-hidden="true" />}
          </button>
          <button className="icon-button" type="button" title="Standardwerte wiederherstellen" onClick={resetAll}>
            <RotateCcw aria-hidden="true" />
          </button>
        </div>
      </header>

      {issues.length > 0 ? (
        <section className="issues" aria-live="polite">
          {issues.map((issue) => (
            <p key={`${issue.field}-${issue.message}`}>{issue.message}</p>
          ))}
        </section>
      ) : null}

      <section className="dashboard">
        <article className="metric primary">
          <span>Aktueller Ladestand</span>
          <strong>{formatPercent(session.currentSocPercent)}</strong>
          <small>
            {formatKwh(session.currentEnergyKwh)} im Akku, {session.displayedRangeKm.toLocaleString('de-DE')} km Reichweite
          </small>
        </article>
        <article className="metric">
          <span>Kona / 100 km</span>
          <strong>{formatCurrency(fuel.electricityCostPer100Km)}</strong>
          <small>
            bei {formatPricePerKwh(currentPrice)} und {session.consumptionKwh100Km.toLocaleString('de-DE')} kWh/100 km
          </small>
        </article>
        <article className="metric">
          <span>Verbrenner / 100 km</span>
          <strong>{formatCurrency(fuel.petrolCostPer100Km)}</strong>
          <small>Ersparnis Kona: {formatCurrency(savingPer100Km)} je 100 km</small>
        </article>
      </section>
      <p className="toolbar-note">
        <PlugZap aria-hidden="true" /> PWA/Offline: {installStatus}. Das Steckersymbol startet die Installation, wenn der Browser sie anbietet.
      </p>

      <div className="content-grid">
        <section className="panel charger-panel">
          <div className="panel-title">
            <BatteryCharging aria-hidden="true" />
            <h2>Fahrzeugzustand und Ladeort</h2>
          </div>

          <div className="segmented">
            <button className={session.location === 'home' ? 'active' : ''} type="button" onClick={() => setLocation('home')}>
              <Home aria-hidden="true" /> Zuhause
            </button>
            <button className={session.location === 'away' ? 'active' : ''} type="button" onClick={() => setLocation('away')}>
              <Zap aria-hidden="true" /> Unterwegs
            </button>
          </div>

          <div className="soc-card">
            <div>
              <span>Aktueller Ladezustand</span>
              <strong>{formatPercent(session.currentSocPercent)}</strong>
            </div>
            <input
              className="range"
              type="range"
              min={0}
              max={100}
              step={1}
              value={session.currentSocPercent}
              onChange={(event) => updateCurrentSoc(numberFromInput(event.target.value))}
            />
            <div className="battery-bar" aria-label="Ladezustand">
              <i style={{ width: `${Math.min(session.currentSocPercent, 100)}%` }} />
            </div>
            <div className="dual-fields">
              <Input label="Ladezustand" value={session.currentSocPercent} min={0} max={100} step={1} suffix="%" onChange={updateCurrentSoc} />
              <Input label="Energie im Akku" value={session.currentEnergyKwh} min={0} max={settings.batteryCapacityKwh} step={0.1} suffix="kWh" onChange={updateCurrentEnergy} />
            </div>
          </div>

          <div className="dual-fields">
            <Input
              label={session.isManualRange ? 'Reichweite (manuelle Fahrzeugangabe)' : 'Reichweite laut Rechnung'}
              value={session.displayedRangeKm}
              min={0}
              max={1000}
              step={1}
              suffix="km"
              onChange={(value) => patchSession({ displayedRangeKm: Math.round(value), isManualRange: true })}
            />
            <label className="field">
              <span>Verbrauch</span>
              <span className="choice-row">
                {consumptionOptions.map((value) => (
                  <button key={value} type="button" className={session.consumptionKwh100Km === value ? 'active' : ''} onClick={() => updateConsumption(value)}>
                    {value} {value === 14 ? 'sparsam' : value === 16 ? 'normal' : value === 18 ? 'Autobahn' : 'kalt'}
                  </button>
                ))}
              </span>
            </label>
          </div>
          <Input label="Aktueller Verbrauch benutzerdefiniert" value={session.consumptionKwh100Km} min={1} max={40} step={0.1} suffix="kWh/100 km" onChange={updateConsumption} />
          {session.isManualRange ? (
            <button className="text-button" type="button" onClick={restoreCalculatedRange}>
              Rechnerischen Wert wiederherstellen
            </button>
          ) : null}

          {session.location === 'home' ? (
            <div className="location-box">
              <h3>Zuhause</h3>
              <div className="choice-row wrap">
                {pvShareOptions.map((value) => (
                  <button key={value} className={session.homePvSharePercent === value ? 'active' : ''} type="button" onClick={() => patchSession({ homePvSharePercent: value })}>
                    {value} % PV
                  </button>
                ))}
              </div>
              <Input label="PV-Anteil aktueller Ladevorgang" value={session.homePvSharePercent} min={0} max={100} step={1} suffix="%" onChange={(value) => patchSession({ homePvSharePercent: value })} />
            </div>
          ) : (
            <div className="location-box">
              <h3>Unterwegs</h3>
              <div className="choice-row wrap">
                {publicPowerOptions.map((value) => (
                  <button key={value} className={session.publicPowerKw === value ? 'active' : ''} type="button" onClick={() => patchSession({ publicPowerKw: value })}>
                    {value} kW
                  </button>
                ))}
                <button className={!isPublicPreset ? 'active' : ''} type="button" onClick={() => patchSession({ publicPowerKw: session.customPublicPowerKw })}>
                  Eigene
                </button>
              </div>
              <Input label="Benutzerdefinierte Leistung" value={session.customPublicPowerKw} min={0.1} max={350} step={0.1} suffix="kW" onChange={(value) => patchSession({ customPublicPowerKw: value, publicPowerKw: value })} />
              <label className="toggle-row">
                <input type="checkbox" checked={session.useDcCurve} onChange={(event) => patchSession({ useDcCurve: event.target.checked })} />
                Vereinfachte Kona-Ladekurve beruecksichtigen
              </label>
              <p className="hint">Die vom Fahrzeug tatsaechlich aufgenommene Ladeleistung kann deutlich niedriger als die maximale Leistung der Ladestation sein. Bei hohem Akkustand sinkt die Ladeleistung des Hyundai Kona.</p>
            </div>
          )}

          <div className="dual-fields">
            <Input label="Manueller Preis fuer diesen Ladevorgang" value={session.priceOverridePerKwh ?? currentPrice} min={0} max={2} step={0.01} suffix="EUR/kWh" onChange={(value) => patchSession({ priceOverridePerKwh: value })} />
            <button className="text-button align-bottom" type="button" onClick={() => patchSession({ priceOverridePerKwh: null })}>
              Preis aus Einstellungen verwenden
            </button>
          </div>
        </section>

        <section className="panel target-panel">
          <div className="panel-title">
            <Gauge aria-hidden="true" />
            <h2>Ziel-Ladezustaende</h2>
          </div>
          <Select
            label="Ziel-Ladezustand"
            value={session.selectedTargetSocPercent}
            suffix="%"
            options={targetSocOptions}
            onChange={(value) => patchSession({ selectedTargetSocPercent: value as TargetSoc })}
          />
          <article className={`target-card target-${selectedTarget.targetSocPercent}`}>
            <header>
              <span>{selectedTarget.label}</span>
              <strong>{selectedTarget.targetSocPercent} %</strong>
            </header>
            {selectedTarget.status === 'reached' ? <p className="status">bereits erreicht</p> : null}
            <div className="result-grid compact">
              <Result label="Zielenergie" value={formatKwh(selectedTarget.targetEnergyKwh)} />
              <Result label="Akku-Bedarf" value={formatKwh(selectedTarget.batteryEnergyNeededKwh)} />
              <Result label="Bezogene Energie" value={formatKwh(selectedTarget.sourceEnergyKwh)} />
              <Result label="Dauer" value={formatHours(selectedTarget.durationHours)} />
              <Result label="Zusatzreichweite" value={`${selectedTarget.addedRangeKm.toLocaleString('de-DE')} km`} />
              <Result label="Gesamtreichweite" value={`${selectedTarget.totalRangeKm.toLocaleString('de-DE')} km`} />
              <Result label="Kosten" value={formatCurrency(selectedTarget.costEuro)} />
              <Result label="Kosten/km" value={formatCurrency(selectedTarget.costPerAddedKm)} />
            </div>
          </article>
        </section>

        <section className="panel">
          <div className="panel-title">
            <Clock aria-hidden="true" />
            <h2>Bestimmte Zeit laden</h2>
          </div>
          <div className="dual-fields">
            <Input label="Stunden" value={session.plannedHours} min={0} max={48} step={1} suffix="h" onChange={(value) => patchSession({ plannedHours: value })} />
            <Input label="Minuten" value={session.plannedMinutes} min={0} max={59} step={1} suffix="min" onChange={(value) => patchSession({ plannedMinutes: value })} />
          </div>
          <div className="result-grid">
            <Result label="Bezogene Energie" value={formatKwh(timedResult.sourceEnergyKwh)} />
            <Result label="Im Akku gespeichert" value={formatKwh(timedResult.storedEnergyKwh)} />
            <Result label="Neuer Ladezustand" value={formatPercent(timedResult.endSocPercent)} />
            <Result label="Zusatzreichweite" value={`${timedResult.addedRangeKm.toLocaleString('de-DE')} km`} />
            <Result label="Gesamtreichweite" value={`${timedResult.totalRangeKm.toLocaleString('de-DE')} km`} />
            <Result label="Kosten" value={formatCurrency(timedResult.costEuro)} />
          </div>
        </section>

        <section className="panel">
          <div className="panel-title">
            <Zap aria-hidden="true" />
            <h2>Schnellrechner</h2>
          </div>
          <div className="quick-modes">
            {(['energy', 'time', 'distance'] as QuickCalculatorMode[]).map((mode) => (
              <button key={mode} className={state.quick.mode === mode ? 'active' : ''} type="button" onClick={() => patchQuick({ mode })}>
                {mode === 'energy' ? 'Energiemenge' : mode === 'time' ? 'Ladezeit' : 'Kilometer'}
              </button>
            ))}
          </div>
          {state.quick.mode === 'energy' ? (
            <div className="dual-fields">
              <Input label="Geladene Energiemenge" value={state.quick.energyKwh} min={0} max={200} step={0.1} suffix="kWh" onChange={(value) => patchQuick({ energyKwh: value })} />
              <label className="field">
                <span>Bezugsart</span>
                <span className="choice-row">
                  {(['source', 'battery'] as QuickEnergyBasis[]).map((basis) => (
                    <button key={basis} className={state.quick.basis === basis ? 'active' : ''} type="button" onClick={() => patchQuick({ basis })}>
                      {basis === 'source' ? 'Bezogene Energie' : 'Im Akku'}
                    </button>
                  ))}
                </span>
              </label>
            </div>
          ) : null}
          {state.quick.mode === 'time' ? (
            <Input label="Ladezeit" value={state.quick.timeMinutes} min={0} max={24 * 60} step={10} suffix="min" onChange={(value) => patchQuick({ timeMinutes: Math.round(value / 10) * 10 })} />
          ) : null}
          {state.quick.mode === 'distance' ? (
            <Input label="Gefahrene oder geplante Strecke" value={state.quick.distanceKm} min={0} max={2000} step={10} suffix="km" onChange={(value) => patchQuick({ distanceKm: Math.round(value / 10) * 10 })} />
          ) : null}
          <div className="result-grid">
            <Result label="Im Akku" value={formatKwh(quickResult.batteryEnergyKwh)} />
            <Result label="Bezogene Energie" value={formatKwh(quickResult.sourceEnergyKwh)} />
            <Result label="Zusatzreichweite" value={`${quickResult.addedRangeKm.toLocaleString('de-DE')} km`} />
            <Result label="Kosten PV-Mix" value={formatCurrency(quickResult.homeMixedCostEuro)} />
            <Result label="Kosten Netzstrom" value={formatCurrency(quickResult.homeGridOnlyCostEuro)} />
            <Result label="Kosten unterwegs" value={formatCurrency(quickResult.publicCostEuro)} />
            <Result label="Zeit zuhause" value={formatHours(quickResult.homeDurationHours)} />
            <Result label="Zeit unterwegs" value={formatHours(quickResult.publicDurationHours)} />
          </div>
        </section>

        <section className="panel">
          <div className="panel-title">
            <Euro aria-hidden="true" />
            <h2>Preisvergleich fuer 10 kWh</h2>
          </div>
          <div className="result-grid">
            <Result label="PV-Strom" value={formatCurrency(10 * settings.pvPricePerKwh)} />
            <Result label="PV-Netz-Mix" value={formatCurrency(priceComparison.homeMixedCostEuro)} />
            <Result label="Reiner Netzstrom" value={formatCurrency(priceComparison.homeGridOnlyCostEuro)} />
            <Result label="Oeffentliche Ladestation" value={formatCurrency(priceComparison.publicCostEuro)} />
            <Result label="Benzin fuer gleiche Strecke" value={formatCurrency((priceComparison.addedRangeKm / 100) * settings.petrolConsumptionL100Km * settings.petrolPricePerLiter)} />
            <Result label="Ersparnis/100 km" value={formatCurrency(fuel.petrolCostPer100Km - fuel.electricityCostPer100Km)} />
          </div>
        </section>

        <section className="panel settings-panel" id="settings">
          <div className="panel-title">
            <Settings aria-hidden="true" />
            <h2>Einstellungen</h2>
          </div>
          <div className="settings-grid">
            <Input label="Akku-Kapazitaet" value={settings.batteryCapacityKwh} min={20} max={120} suffix="kWh" onChange={updateBatteryCapacity} />
            <Input label="Netzstrompreis zuhause" value={settings.homeGridPricePerKwh} min={0} max={2} step={0.01} suffix="EUR/kWh" onChange={(value) => patchSettings({ homeGridPricePerKwh: value })} />
            <Input label="PV-Preis" value={settings.pvPricePerKwh} min={0} max={2} step={0.01} suffix="EUR/kWh" onChange={(value) => patchSettings({ pvPricePerKwh: value })} />
            <Input label="Standard-PV-Anteil" value={settings.defaultHomePvSharePercent} min={0} max={100} step={1} suffix="%" onChange={(value) => patchSettings({ defaultHomePvSharePercent: value })} />
            <Input label="Verbrauch" value={settings.consumptionKwh100Km} min={1} max={40} step={0.1} suffix="kWh/100 km" onChange={(value) => patchSettings({ consumptionKwh100Km: value })} />
            <Input label="Benzinpreis" value={settings.petrolPricePerLiter} min={0} max={5} step={0.01} suffix="EUR/l" onChange={(value) => patchSettings({ petrolPricePerLiter: value })} />
            <Input label="Benziner-Verbrauch" value={settings.petrolConsumptionL100Km} min={1} max={20} step={0.1} suffix="l/100 km" onChange={(value) => patchSettings({ petrolConsumptionL100Km: value })} />
            <Input label="Oeffentlicher Preis" value={settings.publicPricePerKwh} min={0} max={2} step={0.01} suffix="EUR/kWh" onChange={(value) => patchSettings({ publicPricePerKwh: value })} />
            <Input label="Ladeleistung zuhause" value={settings.homePowerKw} min={0.1} max={22} step={0.1} suffix="kW" onChange={(value) => patchSettings({ homePowerKw: value })} />
            <Input label="AC-Effizienz zuhause" value={settings.homeEfficiencyPercent} min={50} max={100} step={1} suffix="%" onChange={(value) => patchSettings({ homeEfficiencyPercent: value })} />
            <Input label="DC-Effizienz unterwegs" value={settings.dcEfficiencyPercent} min={50} max={100} step={1} suffix="%" onChange={(value) => patchSettings({ dcEfficiencyPercent: value })} />
            <label className="field">
              <span>Theme</span>
              <span className="choice-row">
                {(['system', 'light', 'dark'] as const).map((theme) => (
                  <button key={theme} className={state.theme === theme ? 'active' : ''} type="button" onClick={() => setState((current) => ({ ...current, theme }))}>
                    {theme === 'system' ? 'System' : theme === 'light' ? 'Hell' : 'Dunkel'}
                  </button>
                ))}
              </span>
            </label>
          </div>
          <p className="hint">
            Ladezeiten und Reichweiten sind Schaetzwerte. Temperatur, Saeule und Batteriezustand koennen die tatsaechliche Ladezeit beeinflussen.
          </p>
        </section>
      </div>
    </main>
  );
};
