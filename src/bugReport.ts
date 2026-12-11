import { Platform } from 'react-native';
import app from '../app.json';
import { AppState } from './form';

/**
 * Bug reports go to a Google Form owned by the author. The ids below come from the form's
 * "Pre-fill form" link; they change if a question is deleted and recreated.
 */
const FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScsAOB69dThKOwBwuo37uFW12QEyXi74fy0Dio4RjEvJ89KUQ/viewform';
const ENTRY = {
  values: 'entry.1939977351',
  version: 'entry.397204183',
  browser: 'entry.792407631',
  code: 'entry.696812848',
};
/** The form only accepts this value; it keeps out bots that never saw the app. */
const FORM_CODE = 'yana-k7q2';

const lines = (values: object) =>
  Object.entries(values)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

/**
 * The pre-filled form link. It carries every screen's values: the reporter picks the screen
 * in the form.
 */
export function bugReportUrl(state: AppState): string {
  const values = Object.entries(state)
    .map(([screen, form]) => `[${screen}]\n${lines(form)}`)
    .join('\n');
  const params = new URLSearchParams({
    usp: 'pp_url',
    [ENTRY.values]: values,
    [ENTRY.version]: app.expo.version,
    [ENTRY.browser]: Platform.OS === 'web' ? navigator.userAgent : Platform.OS,
    [ENTRY.code]: FORM_CODE,
  });
  return `${FORM_URL}?${params}`;
}
