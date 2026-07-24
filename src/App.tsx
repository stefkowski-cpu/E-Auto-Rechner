import {
  ArrowLeft,
  BatteryFull,
  BatteryCharging,
  Car,
  CheckCircle2,
  CircleGauge,
  Clock3,
  Coins,
  Edit3,
  Gauge,
  Info,
  Pin,
  Plus,
  Route,
  RotateCcw,
  Save,
  Settings,
  Tags,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { calculateChargeResult, clamp, toSavedChargeProcess } from './domain/calculations';
import { csvRowsToDocument, makeCsvFilename, savedProcessToCsvRow, selectedDashboardSummary } from './domain/csvExport';
import type { DashboardSummaryItem } from './domain/csvExport';
import { makePreset } from './domain/defaults';
import { saveCsvFile } from './domain/fileSave';
import type { CsvFileTarget } from './domain/fileSave';
import { formatClockHours, formatCurrency, formatKm, formatKwh, formatPricePerKwh } from './domain/formatting';
import { loadSavedProcesses, loadState, resetStoredState, saveState } from './domain/storage';
import { validateState } from './domain/validation';
import type { AppSettings, AppState, DashboardInputs, PageView, Preset, PresetGroup, PresetSelection } from './types';

type SaveStatus = 'idle' | 'saving' | 'success' | 'error';

const targetOptions = [100, 90, 80, 70, 60, 50];

const groupMeta: Record<PresetGroup, { title: string; unit: string }> = {
  chargeVolume: { title: 'Ladevolumen', unit: 'kWh' },
  electricityPrice: { title: 'Strompreis', unit: '€/kWh' },
  consumption: { title: 'Verbrauch', unit: 'kWh/100 km' },
};

const numberFromInput = (value: string): number => {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

const decimalPattern = /^\d*([,.]\d*)?$/;

const formatInputValue = (value: number): string => {
  const safeValue = Number.isFinite(value) ? value : 0;
  return Number.isInteger(safeValue) ? String(safeValue) : String(safeValue).replace('.', ',');
};

const DecimalInput = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(() => formatInputValue(value));

  useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setDraft(formatInputValue(value));
    }
  }, [value]);

  const commit = (rawValue: string) => {
    if (rawValue === '' || rawValue === ',' || rawValue === '.') {
      return;
    }

    onChange(numberFromInput(rawValue));
  };

  const stepValue = (direction: 1 | -1) => {
    const baseValue = numberFromInput(draft);
    const next = clamp(baseValue + direction * (step ?? 1), min ?? Number.NEGATIVE_INFINITY, max ?? Number.POSITIVE_INFINITY);
    setDraft(formatInputValue(next));
    onChange(next);
  };

  return (
    <span className="decimal-input-wrap">
      <input
        ref={inputRef}
        aria-label={label}
        type="text"
        inputMode="decimal"
        pattern="[0-9]*[,.]?[0-9]*"
        value={draft}
        onChange={(event) => {
          const next = event.target.value;
          if (!decimalPattern.test(next)) {
            return;
          }

          setDraft(next);
          commit(next);
        }}
        onBlur={() => {
          const next = numberFromInput(draft);
          onChange(next);
          setDraft(formatInputValue(next));
        }}
        aria-valuemin={min}
        aria-valuemax={max}
        data-step={step}
      />
      <span className="stepper-buttons" aria-hidden="false">
        <button type="button" aria-label={`${label} erhöhen`} onClick={() => stepValue(1)}>▲</button>
        <button type="button" aria-label={`${label} verringern`} onClick={() => stepValue(-1)}>▼</button>
      </span>
    </span>
  );
};

const NumberField = ({
  label,
  value,
  min,
  max,
  step = 0.1,
  unit,
  tone = 'neutral',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  tone?: 'orange' | 'neutral';
  onChange: (value: number) => void;
}) => (
  <label className={`number-field ${tone}`}>
    <span>{label}</span>
    <span className="number-control">
      <DecimalInput label={label} value={value} min={min} max={max} step={step} onChange={onChange} />
      {unit ? <b>{unit}</b> : null}
    </span>
  </label>
);

const Kpi = ({ label, value, icon, positive = false }: { label: string; value: string; icon?: React.ReactNode; positive?: boolean }) => (
  <div className={`kpi ${positive ? 'positive' : ''}`}>
    <span>{icon}{label}</span>
    <strong>{value}</strong>
  </div>
);

const SelectionButton = ({
  label,
  value,
  active,
  onClick,
}: {
  label: string;
  value?: string;
  active: boolean;
  onClick: () => void;
}) => (
  <button className={`select-pill ${active ? 'active' : ''}`} type="button" onClick={onClick}>
    <span>{label}</span>
    {value ? <small>{value}</small> : null}
    {active ? <CheckCircle2 aria-hidden="true" /> : null}
  </button>
);

const sanitizeSelection = (selection: PresetSelection, presets: Preset[]): PresetSelection => {
  if (selection.mode === 'custom' || presets.some((preset) => preset.id === selection.presetId)) {
    return selection;
  }

  return {
    ...selection,
    mode: presets.length > 0 ? 'preset' : 'custom',
    presetId: presets[0]?.id ?? selection.presetId,
  };
};

const displayValueForSelection = (selection: PresetSelection, presets: Preset[]): number => {
  if (selection.mode === 'custom') {
    return selection.customValue;
  }

  return presets.find((preset) => preset.id === selection.presetId)?.value ?? selection.customValue;
};

const scrollToDashboardSection = (targetId: DashboardSummaryItem['targetId']) => {
  document.getElementById(`dashboard-${targetId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export const App = () => {
  const [state, setState] = useState<AppState>(() => loadState());
  const [view, setView] = useState<PageView>('dashboard');
  const [resultsPinned, setResultsPinned] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveMessage, setSaveMessage] = useState('');
  const csvRowsRef = useRef<string[][]>([]);
  const csvTargetRef = useRef<CsvFileTarget | null>(null);
  const csvFilenameRef = useRef<string | null>(null);

  const result = useMemo(() => calculateChargeResult(state.settings, state.dashboard), [state.settings, state.dashboard]);
  const issues = useMemo(() => validateState(state), [state]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    loadSavedProcesses()
      .then((savedProcesses) => setState((current) => ({ ...current, savedProcesses })))
      .catch(() => undefined);
  }, []);

  const patchDashboard = (patch: Partial<DashboardInputs>) =>
    setState((current) => ({ ...current, dashboard: { ...current.dashboard, ...patch } }));

  const patchSettings = (patch: Partial<AppSettings>) =>
    setState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));

  const setPresetSelection = (group: PresetGroup, presetId: string) => {
    const presetValue = state.settings.presets[group].find((preset) => preset.id === presetId)?.value ?? state.dashboard[group].customValue;
    patchDashboard({
      [group]: {
        ...state.dashboard[group],
        mode: 'preset',
        presetId,
        customValue: presetValue,
      },
    } as Partial<DashboardInputs>);
  };

  const setCustomSelection = (group: PresetGroup, value: number) =>
    patchDashboard({
      [group]: {
        ...state.dashboard[group],
        mode: 'custom',
        customValue: value,
      },
    } as Partial<DashboardInputs>);

  const updatePreset = (group: PresetGroup, presetId: string, patch: Partial<Preset>) => {
    const presets = state.settings.presets[group].map((preset) =>
      preset.id === presetId ? { ...preset, ...patch } : preset,
    );
    patchSettings({ presets: { ...state.settings.presets, [group]: presets } });
  };

  const addPreset = (group: PresetGroup) => {
    const meta = groupMeta[group];
    const newPreset = makePreset(`${group}-${Date.now()}`, 'Neu', group === 'electricityPrice' ? 0.3 : 10);
    patchSettings({ presets: { ...state.settings.presets, [group]: [...state.settings.presets[group], newPreset] } });
    setSaveMessage(`${meta.title}: Wert hinzugefügt.`);
  };

  const deletePreset = (group: PresetGroup, presetId: string) => {
    const presets = state.settings.presets[group].filter((preset) => preset.id !== presetId);
    const selection = sanitizeSelection(state.dashboard[group], presets);
    setState((current) => ({
      ...current,
      settings: {
        ...current.settings,
        presets: { ...current.settings.presets, [group]: presets },
      },
      dashboard: {
        ...current.dashboard,
        [group]: selection,
      },
    }));
  };

  const saveProcess = async () => {
    if (saveStatus === 'saving') {
      return;
    }

    if (issues.length > 0) {
      setSaveStatus('error');
      setSaveMessage('Bitte prüfe zuerst die Eingaben.');
      return;
    }

    setSaveStatus('saving');
    setSaveMessage('CSV-Datei wird vorbereitet...');

    try {
      const savedProcess = toSavedChargeProcess(state.settings, state.dashboard, result);
      const nextRows = [...csvRowsRef.current, savedProcessToCsvRow(savedProcess, state.settings, state.dashboard, result)];
      const csv = csvRowsToDocument(nextRows);
      csvFilenameRef.current ??= makeCsvFilename(new Date(savedProcess.timestamp));
      const saveResult = await saveCsvFile(csvFilenameRef.current, csv, csvTargetRef.current);
      csvRowsRef.current = nextRows;
      csvTargetRef.current = saveResult.target;
      setState((current) => ({
        ...current,
        savedProcesses: [savedProcess, ...current.savedProcesses],
      }));
      setSaveStatus('success');
      setSaveMessage(saveResult.mode === 'picker' ? 'CSV-Datei fortgeschrieben.' : 'Aktualisierte CSV heruntergeladen.');
      window.setTimeout(() => setSaveStatus('idle'), 1800);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setSaveStatus('idle');
        setSaveMessage('Speichern abgebrochen.');
        return;
      }

      setSaveStatus('error');
      setSaveMessage('Speichern war nicht möglich.');
    }
  };

  const resetSettings = () => {
    if (window.confirm('Standardwerte wirklich wiederherstellen?')) {
      const reset = resetStoredState();
      setState((current) => ({
        ...current,
        settings: reset.settings,
        dashboard: reset.dashboard,
      }));
      setSaveMessage('Standardwerte wiederhergestellt.');
    }
  };

  const toggleResultsPin = () => {
    setResultsPinned((current) => {
      const next = !current;
      if (next) {
        setView('dashboard');
      }
      return next;
    });
  };

  return (
    <main className="phone-shell">
      <button
        className={`floating-pin ${resultsPinned ? 'active' : ''}`}
        type="button"
        aria-pressed={resultsPinned}
        aria-label={resultsPinned ? 'Ergebnisbereich lösen' : 'Ergebnisbereich anheften und Dashboard öffnen'}
        onClick={toggleResultsPin}
      >
        <Pin aria-hidden="true" />
      </button>
      {view === 'dashboard' ? (
        <DashboardPage
          state={state}
          result={result}
          issues={issues}
          saveStatus={saveStatus}
          saveMessage={saveMessage}
          resultsPinned={resultsPinned}
          onSave={saveProcess}
          onSettings={() => setView('settings')}
          onDashboardChange={patchDashboard}
          onPresetSelect={setPresetSelection}
          onCustomSelect={setCustomSelection}
        />
      ) : (
        <SettingsPage
          state={state}
          saveMessage={saveMessage}
          onBack={() => setView('dashboard')}
          onSettingsChange={patchSettings}
          onPresetChange={updatePreset}
          onPresetAdd={addPreset}
          onPresetDelete={deletePreset}
          onReset={resetSettings}
        />
      )}

      <BottomNavigation view={view} onChange={setView} />
    </main>
  );
};

const DashboardPage = ({
  state,
  result,
  issues,
  saveStatus,
  saveMessage,
  resultsPinned,
  onSave,
  onSettings,
  onDashboardChange,
  onPresetSelect,
  onCustomSelect,
}: {
  state: AppState;
  result: ReturnType<typeof calculateChargeResult>;
  issues: ReturnType<typeof validateState>;
  saveStatus: SaveStatus;
  saveMessage: string;
  resultsPinned: boolean;
  onSave: () => void;
  onSettings: () => void;
  onDashboardChange: (patch: Partial<DashboardInputs>) => void;
  onPresetSelect: (group: PresetGroup, presetId: string) => void;
  onCustomSelect: (group: PresetGroup, value: number) => void;
}) => (
  <>
    <header className="app-header">
      <div className="brand">
        <Car aria-hidden="true" />
        <h1>E-Auto-Rechner</h1>
      </div>
      <button className="icon-action" type="button" aria-label="Einstellungen öffnen" onClick={onSettings}>
        <Settings aria-hidden="true" />
      </button>
    </header>

    <StickyResults
      result={result}
      summary={selectedDashboardSummary(state.settings, state.dashboard, result)}
      saveStatus={saveStatus}
      saveMessage={saveMessage}
      resultsPinned={resultsPinned}
      onSave={onSave}
      onSummaryNavigate={scrollToDashboardSection}
    />

    {issues.length > 0 ? (
      <section className="validation-box" aria-live="polite">
        {issues.map((issue) => (
          <p key={`${issue.field}-${issue.message}`}>{issue.message}</p>
        ))}
      </section>
    ) : null}

    <div className="section-stack">
      <VehicleSection settings={state.settings} dashboard={state.dashboard} result={result} onChange={onDashboardChange} />
      <TargetChargeSection dashboard={state.dashboard} result={result} onChange={onDashboardChange} />
      <ChargingSettingsSection
        settings={state.settings}
        dashboard={state.dashboard}
        onPresetSelect={onPresetSelect}
        onCustomSelect={onCustomSelect}
      />
      <ConsumptionSection
        settings={state.settings}
        dashboard={state.dashboard}
        onPresetSelect={onPresetSelect}
        onCustomSelect={onCustomSelect}
      />
    </div>
  </>
);

const StickyResults = ({
  result,
  summary,
  saveStatus,
  saveMessage,
  resultsPinned,
  onSave,
  onSummaryNavigate,
}: {
  result: ReturnType<typeof calculateChargeResult>;
  summary: DashboardSummaryItem[];
  saveStatus: SaveStatus;
  saveMessage: string;
  resultsPinned: boolean;
  onSave: () => void;
  onSummaryNavigate: (targetId: DashboardSummaryItem['targetId']) => void;
}) => (
  <section className={`sticky-results ${resultsPinned ? 'pinned' : 'unpinned'}`} aria-label="Ergebnisse">
    <div className="results-title">
      <span><Zap aria-hidden="true" /> Ergebnisse</span>
    </div>
    <div className="kpi-grid">
      <Kpi icon={<Route aria-hidden="true" />} label="Zusätzliche Reichweite" value={formatKm(result.addedRangeKm)} />
      <Kpi icon={<BatteryFull aria-hidden="true" />} label="Reichweite nach Laden" value={formatKm(result.rangeAfterChargeKm)} />
      <Kpi icon={<Wallet aria-hidden="true" />} label="Ladekosten" value={formatCurrency(result.chargeCostEuro)} />
      <Kpi icon={<Tags aria-hidden="true" />} label="Preis pro 100 km" value={formatCurrency(result.pricePer100KmEuro)} />
      <Kpi
        icon={<Coins aria-hidden="true" />}
        label="Ersparnis für Ladung"
        value={formatCurrency(result.savingForChargeEuro)}
        positive={result.savingForChargeEuro > 0}
      />
      <Kpi
        icon={<TrendingUp aria-hidden="true" />}
        label="Ersparnis auf 100 km"
        value={formatCurrency(result.savingPer100KmEuro)}
        positive={result.savingPer100KmEuro > 0}
      />
      <Kpi icon={<Zap aria-hidden="true" />} label="Ladevolumen" value={formatKwh(result.chargeVolumeKwh)} />
      <Kpi icon={<Clock3 aria-hidden="true" />} label="Ladezeit" value={formatClockHours(result.chargeTimeHours)} />
    </div>
    <button className="save-button" type="button" disabled={saveStatus === 'saving'} onClick={onSave}>
      <Save aria-hidden="true" />
      {saveStatus === 'saving' ? 'Speichert...' : 'Vorgang speichern'}
    </button>
    <div className="result-input-summary" aria-label="Gewählte Einstellungen">
      {summary.map((item) => (
        <button className="summary-tile" type="button" key={item.label} onClick={() => onSummaryNavigate(item.targetId)}>
          <small>{item.label}</small>
          <strong>{item.value}</strong>
        </button>
      ))}
    </div>
    {saveMessage ? <p className={`save-message ${saveStatus}`}>{saveMessage}</p> : null}
  </section>
);

const VehicleSection = ({
  settings,
  dashboard,
  result,
  onChange,
}: {
  settings: AppSettings;
  dashboard: DashboardInputs;
  result: ReturnType<typeof calculateChargeResult>;
  onChange: (patch: Partial<DashboardInputs>) => void;
}) => (
  <section className="wire-card" id="dashboard-vehicle">
    <SectionHeader number="1." title="Fahrzeug & aktueller Stand" icon={<Car aria-hidden="true" />} />
    <NumberField
      label="Ladezustand IST"
      value={dashboard.currentSocPercent}
      min={0}
      max={100}
      step={1}
      unit="%"
      tone="orange"
      onChange={(value) => onChange({ currentSocPercent: clamp(value, 0, 100) })}
    />
    <div className="inline-kpis">
      <Kpi label="entspricht" value={formatKwh(result.currentEnergyKwh)} />
      <Kpi label="entspricht Reichweite" value={formatKm(result.currentRangeKm)} />
    </div>
    <NumberField
      label="Kilometerstand"
      value={dashboard.odometerKm}
      min={0}
      max={2000000}
      step={100}
      unit="km"
      tone="orange"
      onChange={(value) => onChange({ odometerKm: Math.max(value, 0) })}
    />
    <p className="subtle">Akkukapazität: {formatKwh(settings.batteryCapacityKwh)}</p>
  </section>
);

const TargetChargeSection = ({
  dashboard,
  result,
  onChange,
}: {
  dashboard: DashboardInputs;
  result: ReturnType<typeof calculateChargeResult>;
  onChange: (patch: Partial<DashboardInputs>) => void;
}) => (
  <section className="wire-card" id="dashboard-target">
    <SectionHeader number="2." title="Ziel-Ladezustand" icon={<Gauge aria-hidden="true" />} />
    <NumberField
      label="Individuell zusätzlich"
      value={dashboard.targetMode === 'target' ? result.additionalSocPercent : dashboard.additionalSocPercent}
      min={0}
      max={100}
      step={1}
      unit="%-Punkte"
      tone={dashboard.targetMode === 'additional' ? 'orange' : 'neutral'}
      onChange={(value) => onChange({ targetMode: 'additional', additionalSocPercent: clamp(value, 0, 100) })}
    />
    <div className="target-buttons">
      {targetOptions.map((target) => (
        <SelectionButton
          key={target}
          label={`${target}%`}
          active={dashboard.targetMode === 'target' && dashboard.targetSocPercent === target}
          onClick={() =>
            onChange({
              targetMode: 'target',
              targetSocPercent: target,
              additionalSocPercent: Math.max(target - dashboard.currentSocPercent, 0),
            })
          }
        />
      ))}
    </div>
    <div className="inline-kpis">
      <Kpi label="Prozentpunkte zusätzlich" value={`${result.additionalSocPercent.toLocaleString('de-DE')} %-Punkte`} />
      <Kpi label="Ladezustand SOLL entspricht" value={formatKwh(result.targetEnergyKwh)} />
    </div>
  </section>
);

const ChargingSettingsSection = ({
  settings,
  dashboard,
  onPresetSelect,
  onCustomSelect,
}: {
  settings: AppSettings;
  dashboard: DashboardInputs;
  onPresetSelect: (group: PresetGroup, presetId: string) => void;
  onCustomSelect: (group: PresetGroup, value: number) => void;
}) => (
  <section className="wire-card" id="dashboard-charging">
    <SectionHeader number="3." title="Ladeeinstellungen" icon={<Zap aria-hidden="true" />} />
    <div className="preset-columns">
      {(['chargeVolume', 'electricityPrice'] as PresetGroup[]).map((group) => (
        <PresetChoice
          key={group}
          group={group}
          settings={settings}
          selection={dashboard[group]}
          onPresetSelect={onPresetSelect}
          onCustomSelect={onCustomSelect}
        />
      ))}
    </div>
  </section>
);

const ConsumptionSection = ({
  settings,
  dashboard,
  onPresetSelect,
  onCustomSelect,
}: {
  settings: AppSettings;
  dashboard: DashboardInputs;
  onPresetSelect: (group: PresetGroup, presetId: string) => void;
  onCustomSelect: (group: PresetGroup, value: number) => void;
}) => (
  <section className="wire-card" id="dashboard-consumption">
    <SectionHeader number="4." title="Verbrauch" icon={<CircleGauge aria-hidden="true" />} />
    <NumberField
      label="individuell"
      value={displayValueForSelection(dashboard.consumption, settings.presets.consumption)}
      min={0.1}
      max={80}
      step={0.1}
      unit="kWh/100 km"
      tone={dashboard.consumption.mode === 'custom' ? 'orange' : 'neutral'}
      onChange={(value) => onCustomSelect('consumption', value)}
    />
    <div className="consumption-list">
      {settings.presets.consumption.map((preset) => (
        <SelectionButton
          key={preset.id}
          label={preset.label}
          value={`${preset.value.toLocaleString('de-DE')} kWh/100 km`}
          active={dashboard.consumption.mode === 'preset' && dashboard.consumption.presetId === preset.id}
          onClick={() => onPresetSelect('consumption', preset.id)}
        />
      ))}
    </div>
  </section>
);

const PresetChoice = ({
  group,
  settings,
  selection,
  onPresetSelect,
  onCustomSelect,
}: {
  group: PresetGroup;
  settings: AppSettings;
  selection: PresetSelection;
  onPresetSelect: (group: PresetGroup, presetId: string) => void;
  onCustomSelect: (group: PresetGroup, value: number) => void;
}) => {
  const meta = groupMeta[group];

  return (
    <div className="preset-choice">
      <h3>{meta.title}</h3>
      <NumberField
        label="individuell"
        value={displayValueForSelection(selection, settings.presets[group])}
        min={0}
        max={group === 'electricityPrice' ? 5 : 350}
        step={group === 'electricityPrice' ? 0.01 : 0.1}
        unit={meta.unit}
        tone={selection.mode === 'custom' ? 'orange' : 'neutral'}
        onChange={(value) => onCustomSelect(group, value)}
      />
      {settings.presets[group].map((preset) => (
        <SelectionButton
          key={preset.id}
          label={preset.label}
          value={group === 'electricityPrice' ? formatPricePerKwh(preset.value) : `${preset.value.toLocaleString('de-DE')} ${meta.unit}`}
          active={selection.mode === 'preset' && selection.presetId === preset.id}
          onClick={() => onPresetSelect(group, preset.id)}
        />
      ))}
    </div>
  );
};

const SettingsPage = ({
  state,
  saveMessage,
  onBack,
  onSettingsChange,
  onPresetChange,
  onPresetAdd,
  onPresetDelete,
  onReset,
}: {
  state: AppState;
  saveMessage: string;
  onBack: () => void;
  onSettingsChange: (patch: Partial<AppSettings>) => void;
  onPresetChange: (group: PresetGroup, presetId: string, patch: Partial<Preset>) => void;
  onPresetAdd: (group: PresetGroup) => void;
  onPresetDelete: (group: PresetGroup, presetId: string) => void;
  onReset: () => void;
}) => (
  <>
    <header className="settings-header">
      <button className="back-button" type="button" aria-label="Zurück zum Dashboard" onClick={onBack}>
        <ArrowLeft aria-hidden="true" />
      </button>
      <div>
        <h1>Einstellungen</h1>
        <p>Auswahlwerte definieren</p>
      </div>
    </header>

    <section className="info-box">
      <Info aria-hidden="true" />
      <p>Hier definierst du die Werte, die dir später im Dashboard zur Auswahl stehen.</p>
    </section>

    <section className="settings-card">
      <div className="card-heading">
        <Car aria-hidden="true" />
        <h2>Allgemeine Einstellungen</h2>
        <span><Edit3 aria-hidden="true" /> Bearbeiten</span>
      </div>
      <NumberField
        label="Ladekapazität"
        value={state.settings.batteryCapacityKwh}
        min={1}
        max={200}
        step={0.1}
        unit="kWh"
        tone="orange"
        onChange={(batteryCapacityKwh) => onSettingsChange({ batteryCapacityKwh })}
      />
      <NumberField
        label="Benzinpreis aktuell"
        value={state.settings.petrolPricePerLiter}
        min={0}
        max={5}
        step={0.01}
        unit="€"
        tone="orange"
        onChange={(petrolPricePerLiter) => onSettingsChange({ petrolPricePerLiter })}
      />
    </section>

    <PresetEditor group="consumption" icon={<Gauge aria-hidden="true" />} settings={state.settings} onChange={onPresetChange} onAdd={onPresetAdd} onDelete={onPresetDelete} />
    <PresetEditor group="chargeVolume" icon={<BatteryCharging aria-hidden="true" />} settings={state.settings} onChange={onPresetChange} onAdd={onPresetAdd} onDelete={onPresetDelete} />
    <PresetEditor group="electricityPrice" icon={<Wallet aria-hidden="true" />} settings={state.settings} onChange={onPresetChange} onAdd={onPresetAdd} onDelete={onPresetDelete} />

    <button className="reset-card" type="button" onClick={onReset}>
      <RotateCcw aria-hidden="true" />
      <span>
        <strong>Standardwerte wiederherstellen</strong>
        <small>Setzt alle Werte auf die empfohlenen Standardwerte zurück.</small>
      </span>
    </button>
    {saveMessage ? <p className="save-message success">{saveMessage}</p> : null}
  </>
);

const PresetEditor = ({
  group,
  icon,
  settings,
  onChange,
  onAdd,
  onDelete,
}: {
  group: PresetGroup;
  icon: React.ReactNode;
  settings: AppSettings;
  onChange: (group: PresetGroup, presetId: string, patch: Partial<Preset>) => void;
  onAdd: (group: PresetGroup) => void;
  onDelete: (group: PresetGroup, presetId: string) => void;
}) => {
  const meta = groupMeta[group];

  return (
    <section className="settings-card">
      <div className="card-heading">
        {icon}
        <h2>{meta.title} ({meta.unit})</h2>
        <span><Edit3 aria-hidden="true" /> Bearbeiten</span>
      </div>
      {settings.presets[group].map((preset) => (
        <div className="preset-editor-row" key={preset.id}>
          <input
            aria-label={`${preset.label} Bezeichnung`}
            value={preset.label}
            onChange={(event) => onChange(group, preset.id, { label: event.target.value })}
          />
          <DecimalInput
            label={`${preset.label} Wert`}
            value={preset.value}
            min={0}
            max={group === 'electricityPrice' ? 5 : 350}
            step={group === 'electricityPrice' ? 0.01 : 0.1}
            onChange={(value) => onChange(group, preset.id, { value })}
          />
          <span>{meta.unit}</span>
          <button type="button" aria-label={`${preset.label} löschen`} onClick={() => onDelete(group, preset.id)}>
            entfernen
          </button>
        </div>
      ))}
      <div className="free-value-row">
        <span>Individuell (freier Wert)</span>
        <strong>aktiv</strong>
      </div>
      <button className="add-value" type="button" onClick={() => onAdd(group)}>
        <Plus aria-hidden="true" /> Wert hinzufügen
      </button>
    </section>
  );
};

const SectionHeader = ({ number, title, icon }: { number: string; title: string; icon: React.ReactNode }) => (
  <div className="section-heading">
    {icon}
    <h2>{number} {title}</h2>
  </div>
);

const BottomNavigation = ({ view, onChange }: { view: PageView; onChange: (view: PageView) => void }) => (
  <nav className="bottom-nav" aria-label="Hauptnavigation">
    <button className={view === 'dashboard' ? 'active' : ''} type="button" onClick={() => onChange('dashboard')}>
      <Gauge aria-hidden="true" />
      Dashboard
    </button>
    <button className={view === 'settings' ? 'active' : ''} type="button" onClick={() => onChange('settings')}>
      <Settings aria-hidden="true" />
      Einstellungen
    </button>
  </nav>
);
