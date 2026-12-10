// Prints one cylinder label from the web app.
//
// A node holding the label is added to <body> with a print stylesheet that hides
// everything else, then the browser print dialog opens (paper or PDF). The node is
// removed after printing.

import { Platform } from 'react-native';
import { Strings } from './i18n';
import { LABEL_GREEN, LABEL_INK, LABEL_YELLOW, LabelFields } from './label';

const NODE_ID = 'yana-print-label';
/** Printed label width. */
const WIDTH_MM = 80;

export const canPrint = Platform.OS === 'web' && typeof window !== 'undefined' && 'print' in window;

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const STYLE = `
@media screen { #${NODE_ID} { display: none; } }
@media print {
  @page { margin: 10mm; }
  body > *:not(#${NODE_ID}) { display: none !important; }
  #${NODE_ID} { display: block; }
  #${NODE_ID} .label {
    width: ${WIDTH_MM}mm;
    border: 0.8mm solid ${LABEL_GREEN};
    border-radius: 3mm;
    overflow: hidden;
    background: ${LABEL_YELLOW};
    color: ${LABEL_INK};
    font-family: Arial, Helvetica, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  #${NODE_ID} .band {
    background: ${LABEL_GREEN};
    color: ${LABEL_YELLOW};
    text-align: center;
    font-size: 20pt;
    font-weight: 900;
    letter-spacing: 3pt;
    padding: 1.5mm 0;
  }
  #${NODE_ID} .body { padding: 2.5mm 4mm; }
  #${NODE_ID} .nx { text-align: center; font-size: 22pt; font-weight: 800; margin-bottom: 1.5mm; }
  #${NODE_ID} .nx b { font-size: 34pt; font-weight: 900; }
  #${NODE_ID} .line {
    display: flex;
    justify-content: space-between;
    border-top: 0.3mm solid rgba(0, 0, 0, 0.3);
    padding: 1.2mm 0;
    font-size: 14pt;
  }
  #${NODE_ID} .line span:first-child { font-weight: 700; }
  #${NODE_ID} .line span:last-child { font-weight: 800; }
}`;

function remove() {
  document.getElementById(NODE_ID)?.remove();
}

export function printLabel(f: LabelFields, t: Strings): void {
  if (!canPrint) return;
  remove();
  const node = document.createElement('div');
  node.id = NODE_ID;
  const line = (key: string, value: string) =>
    `<div class="line"><span>${escapeHtml(key)}</span><span>${escapeHtml(value)}</span></div>`;
  node.innerHTML = `<style>${STYLE}</style>
    <div class="label">
      <div class="band">NITROX</div>
      <div class="body">
        <div class="nx">Nx <b>${escapeHtml(f.nx)}</b></div>
        ${line('MOD', f.mod)}
        ${line(t.labelPpO2, f.ppO2)}
        ${line(t.labelDate, f.date)}
      </div>
    </div>`;
  document.body.appendChild(node);
  window.addEventListener('afterprint', remove, { once: true });
  window.print();
}
