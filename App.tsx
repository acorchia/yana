import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  STICK_WARNING_O2,
  SettingsIssue,
  fillMinutes,
  modWholeMetres,
  planEqualize,
  planPartialPressure,
  planStick,
  planTopOff,
  positiveIssue,
  settingsIssues,
} from './src/blending';
import { bugReportUrl } from './src/bugReport';
import { VDW_MIN_TEMPERATURE_C } from './src/gas';
import {
  AppState,
  DEFAULT_EQUALIZE,
  DEFAULT_MIX,
  DEFAULT_MOD,
  DEFAULT_SETTINGS_FORM,
  DEFAULT_STATE,
  DEFAULT_TOP_OFF,
  EqualizeForm,
  MixForm,
  ModForm,
  SettingsForm,
  TopOffForm,
  formatCompact,
  formatDown,
  formatDuration,
  formatNumber,
  formatPercent,
  formatUp,
  fromPercent,
  loadState,
  parseNumber,
  saveState,
  toCompressor,
  toCylinders,
  toEqualize,
  toO2Bank,
  toSettings,
  toTopOff,
} from './src/form';
import { LANGUAGES, Language, STRINGS, Strings } from './src/i18n';
import { InfoScreen } from './src/info';
import { NitroxLabel, labelFields } from './src/label';
import { canPrint, printLabel } from './src/print';
import { UpdateNotice } from './src/updateNotice';
import { Palette, ThemeMode, ThemeProvider, useThemedStyles } from './src/theme';
import {
  Card,
  LinkButton,
  Message,
  NumberField,
  PrimaryButton,
  Row,
  Segmented,
  Steps,
  TabGrid,
} from './src/ui';

const logo = require('./assets/logo.png');

type Tab = 'mod' | 'partialPressure' | 'stick' | 'topOff' | 'equalize' | 'settings' | 'info';

export default function App() {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadState().then((s) => {
      setState(s);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) saveState(state);
  }, [state, loaded]);

  return (
    <ThemeProvider mode={state.settings.theme}>
      <Main state={state} setState={setState} />
    </ThemeProvider>
  );
}

function Main({ state, setState }: { state: AppState; setState: (s: AppState) => void }) {
  const [tab, setTab] = useState<Tab>('partialPressure');
  const appStyles = useThemedStyles(makeAppStyles);
  const t = STRINGS[state.settings.language];
  const language = state.settings.language;

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined')
      document.documentElement.lang = LANGUAGES[language].htmlLang;
  }, [language]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={appStyles.root} edges={['top', 'left', 'right']}>
        <View style={appStyles.header}>
          <Image source={logo} style={appStyles.logo} accessibilityIgnoresInvertColors />
          <Text style={appStyles.title}>{t.appTitle}</Text>
        </View>
        <View style={appStyles.tabs}>
          <TabGrid<Tab>
            value={tab}
            onChange={setTab}
            rows={[
              [
                { value: 'partialPressure', label: t.tabPartialPressure },
                { value: 'stick', label: t.tabStick },
                { value: 'topOff', label: t.tabTopOff },
              ],
              [
                { value: 'equalize', label: t.tabEqualize },
                { value: 'settings', label: t.tabSettings },
                { value: 'mod', label: t.tabMod, compact: true },
                { value: 'info', label: t.tabInfo, compact: true },
              ],
            ]}
          />
        </View>
        <UpdateNotice t={t} />
        <KeyboardAvoidingView
          style={appStyles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={appStyles.content} keyboardShouldPersistTaps="handled">
            {tab === 'info' ? (
              <InfoScreen
                t={t}
                language={state.settings.language}
                reportUrl={bugReportUrl(state)}
              />
            ) : tab === 'mod' ? (
              <ModScreen
                t={t}
                form={state.mod}
                settings={state.settings}
                onChange={(mod) => setState({ ...state, mod })}
              />
            ) : tab === 'settings' ? (
              <SettingsScreen
                t={t}
                form={state.settings}
                onChange={(settings) => setState({ ...state, settings })}
              />
            ) : tab === 'topOff' ? (
              <TopOffScreen
                t={t}
                form={state.topOff}
                settings={state.settings}
                onChange={(topOff) => setState({ ...state, topOff })}
              />
            ) : tab === 'equalize' ? (
              <EqualizeScreen
                t={t}
                form={state.equalize}
                settings={state.settings}
                onChange={(equalize) => setState({ ...state, equalize })}
              />
            ) : (
              <MixScreen
                t={t}
                mode={tab}
                form={state[tab]}
                settings={state.settings}
                onChange={(form) => setState({ ...state, [tab]: form })}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** Pair of O2 / pressure fields. */
function GasFields(props: {
  t: Strings;
  o2: string;
  pressure: string;
  onO2: (text: string) => void;
  onPressure: (text: string) => void;
  pressureLabel?: string;
}) {
  return (
    <Row>
      <NumberField label={props.t.o2} unit="%" value={props.o2} onChange={props.onO2} />
      <NumberField
        label={props.pressureLabel ?? props.t.pressure}
        unit="bar"
        value={props.pressure}
        onChange={props.onPressure}
      />
    </Row>
  );
}

/** Restores the defaults of the current screen's values. */
function ResetLink({ t, onPress }: { t: Strings; onPress: () => void }) {
  return <LinkButton label={t.resetDefaults} onPress={onPress} />;
}

/** Cylinder volume field, with its error when the value is not above 0. */
function VolumeField(props: { t: Strings; value: string; onChange: (text: string) => void }) {
  const appStyles = useThemedStyles(makeAppStyles);
  const issue = positiveIssue(parseNumber(props.value));
  return (
    <Row>
      <NumberField
        label={props.t.cylinderVolume}
        unit="L"
        value={props.value}
        onChange={props.onChange}
        error={issue ? props.t.fieldIssues[issue]('') : null}
      />
      <View style={appStyles.flex} />
    </Row>
  );
}

/** Estimated compressor time, or nothing when the setting is off or it cannot be computed. */
function FillTime(props: {
  t: Strings;
  amount: number;
  cylinderVolume: string;
  settings: SettingsForm;
}) {
  const appStyles = useThemedStyles(makeAppStyles);
  const compressor = toCompressor(props.cylinderVolume, props.settings);
  if (!compressor) return null;
  const minutes = fillMinutes(props.amount, compressor, toSettings(props.settings));
  if (minutes === null) return null;
  return <Text style={appStyles.big}>{props.t.fillTime(formatDuration(minutes))}</Text>;
}

function LabelCard(props: {
  t: Strings;
  settings: SettingsForm;
  labels: { fO2: number; caption?: string }[];
}) {
  const appStyles = useThemedStyles(makeAppStyles);
  const maxPpO2 = parseNumber(props.settings.maxPpO2);
  if (!Number.isFinite(maxPpO2) || maxPpO2 <= 0) return null;
  return (
    <Card>
      <View style={appStyles.labels}>
        {props.labels.map((l, i) => (
          <NitroxLabel
            key={i}
            fO2={l.fO2}
            maxPpO2={maxPpO2}
            t={props.t}
            language={props.settings.language}
            caption={l.caption}
          />
        ))}
      </View>
      <Text style={appStyles.note}>{props.t.labelNote}</Text>
    </Card>
  );
}

function ModScreen(props: {
  t: Strings;
  form: ModForm;
  settings: SettingsForm;
  onChange: (form: ModForm) => void;
}) {
  const appStyles = useThemedStyles(makeAppStyles);
  const { t, form } = props;
  const language = props.settings.language;
  const set = (key: keyof ModForm) => (text: string) => props.onChange({ ...form, [key]: text });
  const fO2 = fromPercent(form.o2);
  const maxPpO2 = parseNumber(form.maxPpO2);
  const valid = fO2 > 0 && fO2 <= 1 && maxPpO2 > 0;
  const mod = valid ? modWholeMetres(fO2, maxPpO2) : null;
  const settingsPpO2 = parseNumber(props.settings.maxPpO2);

  return (
    <>
      <Card title={t.analysedGas}>
        <Row>
          <NumberField label={t.o2} unit="%" value={form.o2} onChange={set('o2')} />
          <NumberField
            label={t.labelPpO2}
            unit="bar"
            value={form.maxPpO2}
            onChange={set('maxPpO2')}
          />
        </Row>
        {settingsPpO2 > 0 ? (
          <Text style={appStyles.note}>
            {t.modPpO2Note(formatCompact(settingsPpO2, 3, language))}
          </Text>
        ) : null}
      </Card>
      <Card>
        {valid ? (
          <>
            <Text style={appStyles.big}>{t.modResult(mod !== null ? String(mod) : '—')}</Text>
            <Text style={appStyles.note}>{t.modNote}</Text>
          </>
        ) : (
          <Message text={t.errors.invalidInput} warning />
        )}
      </Card>
      {valid ? (
        <Card>
          <NitroxLabel fO2={fO2} maxPpO2={maxPpO2} t={t} language={language} />
          {canPrint ? (
            <PrimaryButton
              label={t.printLabel}
              onPress={() => printLabel(labelFields(fO2, maxPpO2, language), t)}
            />
          ) : null}
        </Card>
      ) : null}
      <ResetLink t={t} onPress={() => props.onChange(DEFAULT_MOD)} />
    </>
  );
}

function MixScreen(props: {
  t: Strings;
  mode: 'partialPressure' | 'stick';
  form: MixForm;
  settings: SettingsForm;
  onChange: (form: MixForm) => void;
}) {
  const appStyles = useThemedStyles(makeAppStyles);
  const { t, form, mode } = props;
  const lang = props.settings.language;
  const set = (key: keyof MixForm) => (text: string) => props.onChange({ ...form, [key]: text });

  const outcome = useMemo(
    () => describePlan(mode, form, props.settings, t, lang),
    [mode, form, props.settings, t, lang],
  );
  const withBank = mode === 'partialPressure' && props.settings.o2Bank;
  const withVolume = withBank || props.settings.compressor;

  return (
    <>
      <Card title={t.start}>
        <GasFields
          t={t}
          o2={form.startO2}
          pressure={form.startPressure}
          onO2={set('startO2')}
          onPressure={set('startPressure')}
        />
        {withVolume ? (
          <VolumeField t={t} value={form.cylinderVolume} onChange={set('cylinderVolume')} />
        ) : null}
      </Card>
      {withBank ? (
        <Card title={t.o2BankTitle(props.settings.o2BankVolume)}>
          <Row>
            <NumberField
              label={t.pressure}
              unit="bar"
              value={form.bankPressure}
              onChange={set('bankPressure')}
            />
            <View style={appStyles.flex} />
          </Row>
        </Card>
      ) : null}
      <Card title={t.target}>
        <GasFields
          t={t}
          o2={form.targetO2}
          pressure={form.targetPressure}
          onO2={set('targetO2')}
          onPressure={set('targetPressure')}
        />
      </Card>
      <Card title={t.result}>
        {outcome.error ? (
          <Message text={outcome.error} warning />
        ) : outcome.steps.length === 0 ? (
          <Message text={t.nothingToDo} />
        ) : (
          <Steps steps={outcome.steps} />
        )}
        {outcome.bankAfter ? <Text style={appStyles.big}>{outcome.bankAfter}</Text> : null}
        {outcome.compressorAmount ? (
          <FillTime
            t={t}
            amount={outcome.compressorAmount}
            cylinderVolume={form.cylinderVolume}
            settings={props.settings}
          />
        ) : null}
        {outcome.warning ? <Message text={outcome.warning} warning /> : null}
        <Text style={appStyles.note}>{t.analyse}</Text>
      </Card>
      {outcome.error ? null : (
        <LabelCard t={t} settings={props.settings} labels={[{ fO2: fromPercent(form.targetO2) }]} />
      )}
      <ResetLink t={t} onPress={() => props.onChange(DEFAULT_MIX)} />
    </>
  );
}

function describePlan(
  mode: 'partialPressure' | 'stick',
  form: MixForm,
  settingsForm: SettingsForm,
  t: Strings,
  lang: Language,
): {
  steps: string[];
  error?: string;
  bankAfter?: string;
  warning?: string;
  /** Gas the compressor delivers, in mol per litre of cylinder. */
  compressorAmount?: number;
} {
  const { start, target } = toCylinders(form);
  const settings = toSettings(settingsForm);
  const bar = (p: number) => formatNumber(p, 1, lang);
  // Pressures are shown to 0.1 bar. A real addition that rounds to 0.0 bar still gets
  // its step, marked "under 0.1 bar"; below 0.001 bar it is numerical noise.
  const shown = (delta: number) => delta >= 0.001;
  const added = (delta: number) =>
    delta < 0.05 ? t.addedUnderTenth : t.added(formatNumber(delta, 1, lang));
  // A bleed target is a pressure not to exceed, rounded down; see also bankNeeded.
  const bleedStep = (p: number) => t.stepBleed(formatDown(p, 1, lang));
  const steps: string[] = [];

  if (mode === 'partialPressure') {
    const plan = planPartialPressure(start, target, settings, toO2Bank(form, settingsForm));
    if (!plan.ok) {
      // A minimum to reach, rounded up.
      const needed =
        plan.bankNeeded !== undefined ? ' ' + t.bankNeeded(formatUp(plan.bankNeeded, 1, lang)) : '';
      return { steps, error: t.errors[plan.error] + needed };
    }
    if (plan.bleedTo !== null) steps.push(bleedStep(plan.bleedTo));
    if (shown(plan.o2Added)) {
      const to = bar(plan.afterO2);
      const d = added(plan.o2Added);
      steps.push(
        settings.fillO2 < 0.9995
          ? t.stepAddFill(formatPercent(settings.fillO2, lang), to, d)
          : t.stepAddO2(to, d),
      );
    }
    if (shown(plan.topOffAdded)) steps.push(t.stepTopOff(bar(plan.final), added(plan.topOffAdded)));
    const bankAfter = plan.bankAfter !== null ? t.bankAfter(bar(plan.bankAfter)) : undefined;
    return { steps, bankAfter, compressorAmount: plan.compressorAmount };
  }

  const plan = planStick(start, target, settings);
  if (!plan.ok) return { steps, error: t.errors[plan.error] };
  if (plan.bleedTo !== null) steps.push(bleedStep(plan.bleedTo));
  if (plan.stickO2 !== null && shown(plan.added))
    steps.push(
      t.stepStick(formatPercent(plan.stickO2, lang), bar(plan.final), added(plan.added)),
    );
  const warning =
    plan.stickO2 !== null && plan.stickO2 > STICK_WARNING_O2 + 1e-9
      ? t.stickWarning(formatPercent(STICK_WARNING_O2, lang))
      : undefined;
  return { steps, warning, compressorAmount: plan.compressorAmount };
}

function TopOffScreen(props: {
  t: Strings;
  form: TopOffForm;
  settings: SettingsForm;
  onChange: (form: TopOffForm) => void;
}) {
  const appStyles = useThemedStyles(makeAppStyles);
  const { t, form } = props;
  const lang = props.settings.language;
  const set = (key: keyof TopOffForm) => (text: string) => props.onChange({ ...form, [key]: text });

  const result = useMemo(() => {
    const { start, topO2, finalPressure } = toTopOff(form);
    return planTopOff(start, topO2, finalPressure, toSettings(props.settings));
  }, [form, props.settings]);

  return (
    <>
      <Card title={t.start}>
        <GasFields
          t={t}
          o2={form.startO2}
          pressure={form.startPressure}
          onO2={set('startO2')}
          onPressure={set('startPressure')}
        />
        {props.settings.compressor ? (
          <VolumeField t={t} value={form.cylinderVolume} onChange={set('cylinderVolume')} />
        ) : null}
      </Card>
      <Card title={t.topOffGas}>
        <GasFields
          t={t}
          o2={form.topO2}
          pressure={form.finalPressure}
          pressureLabel={t.finalPressure}
          onO2={set('topO2')}
          onPressure={set('finalPressure')}
        />
      </Card>
      <Card title={t.inCylinder}>
        {result.ok ? (
          <>
            <Text style={appStyles.big}>
              {t.resultMix(formatPercent(result.fO2, lang), formatNumber(result.pressure, 1, lang))}
            </Text>
            <FillTime
              t={t}
              amount={result.compressorAmount}
              cylinderVolume={form.cylinderVolume}
              settings={props.settings}
            />
          </>
        ) : (
          <Message text={t.errors[result.error]} warning />
        )}
        <Text style={appStyles.note}>{t.analyse}</Text>
      </Card>
      {result.ok ? (
        <LabelCard t={t} settings={props.settings} labels={[{ fO2: result.fO2 }]} />
      ) : null}
      <ResetLink t={t} onPress={() => props.onChange(DEFAULT_TOP_OFF)} />
    </>
  );
}

function EqualizeScreen(props: {
  t: Strings;
  form: EqualizeForm;
  settings: SettingsForm;
  onChange: (form: EqualizeForm) => void;
}) {
  const appStyles = useThemedStyles(makeAppStyles);
  const { t, form } = props;
  const lang = props.settings.language;
  const set = (key: keyof EqualizeForm) => (text: string) =>
    props.onChange({ ...form, [key]: text });

  const result = useMemo(() => {
    const { a, b } = toEqualize(form);
    return planEqualize(a, b, toSettings(props.settings));
  }, [form, props.settings]);

  const cylinder = (prefix: 'a' | 'b', title: string) => (
    <Card title={title}>
      <GasFields
        t={t}
        o2={form[`${prefix}O2`]}
        pressure={form[`${prefix}Pressure`]}
        onO2={set(`${prefix}O2`)}
        onPressure={set(`${prefix}Pressure`)}
      />
      <Row>
        <NumberField
          label={t.volume}
          unit="L"
          value={form[`${prefix}Volume`]}
          onChange={set(`${prefix}Volume`)}
        />
        <View style={appStyles.flex} />
      </Row>
    </Card>
  );

  return (
    <>
      {cylinder('a', t.cylinder1)}
      {cylinder('b', t.cylinder2)}
      <Card title={t.afterEqualize}>
        {result.ok ? (
          <>
            <Text style={appStyles.big}>{t.equalPressure(formatNumber(result.pressure, 1, lang))}</Text>
            <Text style={appStyles.big}>{t.cylinderMix(t.cylinder1, formatPercent(result.aO2, lang))}</Text>
            <Text style={appStyles.big}>{t.cylinderMix(t.cylinder2, formatPercent(result.bO2, lang))}</Text>
            <Text style={appStyles.note}>{t.donorNote}</Text>
          </>
        ) : (
          <Message text={t.errors[result.error]} warning />
        )}
      </Card>
      {result.ok ? (
        <LabelCard
          t={t}
          settings={props.settings}
          labels={[
            { fO2: result.aO2, caption: t.cylinder1 },
            { fO2: result.bO2, caption: t.cylinder2 },
          ]}
        />
      ) : null}
      <ResetLink t={t} onPress={() => props.onChange(DEFAULT_EQUALIZE)} />
    </>
  );
}

/** Messages for invalid Settings fields, shown under each field. */
function settingsErrors(form: SettingsForm, t: Strings) {
  const minTemperature = formatNumber(Math.ceil(VDW_MIN_TEMPERATURE_C), 0, form.language);
  const message = (issue: SettingsIssue | null | undefined) =>
    issue ? t.fieldIssues[issue](minTemperature) : null;
  const issues = settingsIssues(toSettings(form));
  return {
    airO2: message(issues.airO2),
    fillO2: message(issues.fillO2),
    stickMaxO2: message(issues.stickMaxO2),
    temperatureC: message(issues.temperatureC),
    atmosphericPressure: message(issues.atmosphericPressure),
    // Not blending settings: the label's ppO2 and the O2 bank volume.
    maxPpO2: message(positiveIssue(parseNumber(form.maxPpO2))),
    o2BankVolume: message(positiveIssue(parseNumber(form.o2BankVolume))),
    compressorCapacity: message(positiveIssue(parseNumber(form.compressorCapacity))),
  };
}

function SettingsScreen(props: {
  t: Strings;
  form: SettingsForm;
  onChange: (form: SettingsForm) => void;
}) {
  const appStyles = useThemedStyles(makeAppStyles);
  const { t, form } = props;
  const set = (key: keyof SettingsForm) => (value: string) =>
    props.onChange({ ...form, [key]: value });
  const errors = settingsErrors(form, t);

  return (
    <>
      <Card title={t.tabSettings}>
        <NumberField
          label={t.settingAirO2}
          unit="%"
          value={form.airO2}
          onChange={set('airO2')}
          error={errors.airO2}
        />
        <NumberField
          label={t.settingFillO2}
          unit="%"
          value={form.fillO2}
          onChange={set('fillO2')}
          error={errors.fillO2}
        />
        <NumberField
          label={t.settingStickMax}
          unit="%"
          value={form.stickMaxO2}
          onChange={set('stickMaxO2')}
          error={errors.stickMaxO2}
        />
        <NumberField
          label={t.settingMaxPpO2}
          unit="bar"
          value={form.maxPpO2}
          onChange={set('maxPpO2')}
          error={errors.maxPpO2}
        />
      </Card>
      <Card title={t.settingO2Bank}>
        <Segmented
          value={form.o2Bank}
          onChange={(o2Bank) => props.onChange({ ...form, o2Bank })}
          options={[
            { value: true, label: t.yes },
            { value: false, label: t.no },
          ]}
        />
        {form.o2Bank ? (
          <>
            <View style={appStyles.spacer} />
            <NumberField
              label={t.settingO2BankVolume}
              unit="L"
              value={form.o2BankVolume}
              onChange={set('o2BankVolume')}
              error={errors.o2BankVolume}
            />
          </>
        ) : null}
        <Text style={appStyles.note}>{t.o2BankNote}</Text>
      </Card>
      <Card title={t.settingCompressor}>
        <Segmented
          value={form.compressor}
          onChange={(compressor) => props.onChange({ ...form, compressor })}
          options={[
            { value: true, label: t.yes },
            { value: false, label: t.no },
          ]}
        />
        {form.compressor ? (
          <>
            <View style={appStyles.spacer} />
            <NumberField
              label={t.settingCompressorCapacity}
              unit="m³/h"
              value={form.compressorCapacity}
              onChange={set('compressorCapacity')}
              error={errors.compressorCapacity}
            />
          </>
        ) : null}
        <Text style={appStyles.note}>{t.compressorNote}</Text>
      </Card>
      <Card title={t.settingModel}>
        <Segmented
          value={form.gasModel}
          onChange={(gasModel) => props.onChange({ ...form, gasModel })}
          options={[
            { value: 'ideal', label: t.modelIdeal },
            { value: 'vanDerWaals', label: t.modelVdW },
          ]}
        />
        <View style={appStyles.spacer} />
        <NumberField
          label={t.settingTemperature}
          unit="°C"
          value={form.temperatureC}
          onChange={set('temperatureC')}
          error={errors.temperatureC}
        />
        <Text style={appStyles.note}>{t.modelNote}</Text>
      </Card>
      <Card title={t.settingGauge}>
        <Segmented
          value={form.gaugePressures}
          onChange={(gaugePressures) => props.onChange({ ...form, gaugePressures })}
          options={[
            { value: true, label: t.yes },
            { value: false, label: t.no },
          ]}
        />
        <View style={appStyles.spacer} />
        <NumberField
          label={t.settingAtm}
          unit="bar"
          value={form.atmosphericPressure}
          onChange={set('atmosphericPressure')}
          error={errors.atmosphericPressure}
        />
      </Card>
      <Card title={t.settingTheme}>
        <Segmented<ThemeMode>
          value={form.theme}
          onChange={(theme) => props.onChange({ ...form, theme })}
          options={[
            { value: 'system', label: t.themeSystem },
            { value: 'light', label: t.themeLight },
            { value: 'dark', label: t.themeDark },
          ]}
        />
      </Card>
      <Card title={t.settingLanguage}>
        <Segmented<Language>
          value={form.language}
          onChange={(language) => props.onChange({ ...form, language })}
          options={(Object.keys(LANGUAGES) as Language[]).map((value) => ({
            value,
            label: LANGUAGES[value].name,
          }))}
        />
      </Card>
      <ResetLink
        t={t}
        onPress={() =>
          props.onChange({ ...DEFAULT_SETTINGS_FORM, language: form.language, theme: form.theme })
        }
      />
    </>
  );
}

const makeAppStyles = (colors: Palette) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  logo: { width: 28, height: 28, borderRadius: 6 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  tabs: { paddingHorizontal: 16, paddingBottom: 12 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  note: { fontSize: 13, color: colors.muted, marginTop: 10 },
  big: { fontSize: 18, color: colors.text, marginBottom: 6 },
  labels: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16 },
  spacer: { height: 12 },
});
