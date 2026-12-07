import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { planPartialPressure, planStick } from './src/blending';
import {
  AppState,
  DEFAULT_SETTINGS_FORM,
  DEFAULT_STATE,
  MixForm,
  SettingsForm,
  formatNumber,
  loadState,
  saveState,
  toCylinders,
  toSettings,
} from './src/form';
import { Language, STRINGS, Strings } from './src/i18n';
import { Card, Message, NumberField, Row, Segmented, Steps, colors } from './src/ui';

type Tab = 'partialPressure' | 'stick' | 'settings';

export default function App() {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('partialPressure');

  useEffect(() => {
    loadState().then((s) => {
      setState(s);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) saveState(state);
  }, [state, loaded]);

  const t = STRINGS[state.settings.language];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={appStyles.root} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />
        <Text style={appStyles.title}>{t.appTitle}</Text>
        <View style={appStyles.tabs}>
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: 'partialPressure', label: t.tabPartialPressure },
              { value: 'stick', label: t.tabStick },
              { value: 'settings', label: t.tabSettings },
            ]}
          />
        </View>
        <KeyboardAvoidingView
          style={appStyles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={appStyles.content} keyboardShouldPersistTaps="handled">
            {tab === 'settings' ? (
              <SettingsScreen
                t={t}
                form={state.settings}
                onChange={(settings) => setState({ ...state, settings })}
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

function MixScreen(props: {
  t: Strings;
  mode: 'partialPressure' | 'stick';
  form: MixForm;
  settings: SettingsForm;
  onChange: (form: MixForm) => void;
}) {
  const { t, form, mode } = props;
  const lang = props.settings.language;
  const set = (key: keyof MixForm) => (text: string) => props.onChange({ ...form, [key]: text });

  const outcome = useMemo(
    () => describePlan(mode, form, props.settings, t, lang),
    [mode, form, props.settings, t, lang],
  );

  return (
    <>
      <Card title={t.start}>
        <Row>
          <NumberField label={t.o2} unit="%" value={form.startO2} onChange={set('startO2')} />
          <NumberField
            label={t.pressure}
            unit="bar"
            value={form.startPressure}
            onChange={set('startPressure')}
          />
        </Row>
      </Card>
      <Card title={t.target}>
        <Row>
          <NumberField label={t.o2} unit="%" value={form.targetO2} onChange={set('targetO2')} />
          <NumberField
            label={t.pressure}
            unit="bar"
            value={form.targetPressure}
            onChange={set('targetPressure')}
          />
        </Row>
      </Card>
      <Card title={t.result}>
        {outcome.error ? (
          <Message text={outcome.error} warning />
        ) : outcome.steps.length === 0 ? (
          <Message text={t.nothingToDo} />
        ) : (
          <Steps steps={outcome.steps} />
        )}
        <Text style={appStyles.note}>{t.analyse}</Text>
      </Card>
    </>
  );
}

function describePlan(
  mode: 'partialPressure' | 'stick',
  form: MixForm,
  settingsForm: SettingsForm,
  t: Strings,
  lang: Language,
): { steps: string[]; error?: string } {
  const { start, target } = toCylinders(form);
  const settings = toSettings(settingsForm);
  const bar = (p: number) => formatNumber(p, 1, lang);
  const minDelta = 0.05; // below display resolution
  const steps: string[] = [];

  if (mode === 'partialPressure') {
    const plan = planPartialPressure(start, target, settings);
    if (!plan.ok) return { steps, error: t.errors[plan.error] };
    if (plan.bleedTo !== null) steps.push(t.stepBleed(bar(plan.bleedTo)));
    if (plan.o2Added >= minDelta) steps.push(t.stepAddO2(bar(plan.afterO2), bar(plan.o2Added)));
    if (plan.topOffAdded >= minDelta)
      steps.push(t.stepTopOff(bar(plan.final), bar(plan.topOffAdded)));
    return { steps };
  }

  const plan = planStick(start, target, settings);
  if (!plan.ok) return { steps, error: t.errors[plan.error] };
  if (plan.bleedTo !== null) steps.push(t.stepBleed(bar(plan.bleedTo)));
  if (plan.stickO2 !== null && plan.added >= minDelta)
    steps.push(
      t.stepStick(formatNumber(plan.stickO2 * 100, 1, lang), bar(plan.final), bar(plan.added)),
    );
  return { steps };
}

function SettingsScreen(props: {
  t: Strings;
  form: SettingsForm;
  onChange: (form: SettingsForm) => void;
}) {
  const { t, form } = props;
  const set = (key: keyof SettingsForm) => (value: string) =>
    props.onChange({ ...form, [key]: value });

  return (
    <>
      <Card title={t.tabSettings}>
        <NumberField label={t.settingAirO2} unit="%" value={form.airO2} onChange={set('airO2')} />
        <NumberField
          label={t.settingFillO2}
          unit="%"
          value={form.fillO2}
          onChange={set('fillO2')}
        />
        <NumberField
          label={t.settingStickMax}
          unit="%"
          value={form.stickMaxO2}
          onChange={set('stickMaxO2')}
        />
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
        />
      </Card>
      <Card title={t.settingLanguage}>
        <Segmented<Language>
          value={form.language}
          onChange={(language) => props.onChange({ ...form, language })}
          options={[
            { value: 'fr', label: 'Français' },
            { value: 'en', label: 'English' },
          ]}
        />
      </Card>
      <Pressable
        style={appStyles.resetButton}
        onPress={() => props.onChange({ ...DEFAULT_SETTINGS_FORM, language: form.language })}
        accessibilityRole="button"
      >
        <Text style={appStyles.resetText}>{t.resetDefaults}</Text>
      </Pressable>
    </>
  );
}

const appStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  tabs: { paddingHorizontal: 16, paddingBottom: 12 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  note: { fontSize: 13, color: colors.muted, marginTop: 10 },
  spacer: { height: 12 },
  resetButton: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    minHeight: 44,
  },
  resetText: { color: colors.accent, fontSize: 16, fontWeight: '500' },
});
