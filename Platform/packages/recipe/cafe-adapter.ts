/**
 * Brew Helper — Café to home.
 * Reads a café recipe and keeps what transfers between setups (strength, heat, pour
 * rhythm). Grinder numbers and brewer-specific timing do not transfer.
 */
import type { CafeCup } from '../contracts';

const n = (m: RegExpMatchArray | null) => (m ? parseFloat(m[1]) : undefined);
const within = (v: number | undefined, lo: number, hi: number) => (v !== undefined && v >= lo && v <= hi ? v : undefined);
const BREWERS: [RegExp, string][] = [
  [/switch/i, 'switch'], [/aeropress/i, 'aeropress'], [/kalita|wave/i, 'kalita'],
  [/origami/i, 'origami'], [/chemex/i, 'chemex'], [/v\s?60/i, 'v60'],
];

export function parseCafeRecipe(text: string): CafeCup {
  const t = text.replace(/(\d),(\d{3})/g, '$1$2');
  const G = '\\s*(?:g|gr|grams?|ml)\\b';
  const dose = within(
    n(t.match(new RegExp(`(\\d+(?:\\.\\d+)?)${G}\\s*(?:of\\s+)?(?:coffee|beans?|dose|grounds|in\\b)`, 'i')))
    ?? n(t.match(/(?:dose|coffee|beans?)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*g/i))
    ?? n(t.match(new RegExp(`(\\d+(?:\\.\\d+)?)${G}\\s*(?:[:/|,]|to|and)\\s*\\d{3}`, 'i'))), 8, 40);
  const ratio = within(n(t.match(/\b1\s*:\s*(\d+(?:\.\d+)?)(?!\d)/)), 10, 20);
  let water = within(
    n(t.match(new RegExp(`(\\d{3,4})${G}\\s*(?:of\\s+)?(?:total\\s+)?water`, 'i')))
    ?? n(t.match(/(?:total\s+water|water|yield|total)\s*[:=\-]?\s*(\d{3,4})\s*(?:g|ml)/i)), 100, 800);

  const amounts = [...t.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)${G}`, 'gi'))].map((m) => ({ g: +m[1], at: m.index! }))
    .filter((a) => a.g >= 20 && a.g <= 800);
  if (!water) water = dose && ratio ? Math.round(dose * ratio) : within(Math.max(0, ...amounts.map((a) => a.g)), 100, 800);

  const temp = within(n(t.match(/(\d{2}(?:\.\d)?)\s*(?:°|º|deg(?:rees)?)?\s*c\b/i)), 70, 100);
  const cup: CafeCup = { dose, water, temp, brewer: BREWERS.find(([re]) => re.test(t))?.[1] };
  if (!water) return cup;

  // Pour targets: either running totals (50 → 150 → 250) or separate pours that add up.
  const near = (g: number) => Math.abs(g - water!) <= water! * 0.08;
  const pours = amounts.filter((a) => a.g !== dose);
  let run: number[] = [];
  for (const { g } of pours) {
    if (run.length && g <= run[run.length - 1]) { if (run.length > 1 && near(run[run.length - 1])) break; run = []; }
    run.push(g);
  }
  if (run.length < 2 || !near(run[run.length - 1])) {
    const each = pours.map((p) => p.g).filter((g) => !near(g));
    let sum = 0; const totals = each.map((g) => (sum += g));
    run = each.length >= 2 && near(sum) ? totals : [];
  }
  if (run.length >= 2 && run.length <= 7) cup.pours = run.map((g) => Math.min(1, +(g / water!).toFixed(3)));
  return cup;
}

export function cafeNotes(c: CafeCup, brewer = '', grinder = '', planTemp = c.temp): string[] {
  const immersive = (b = '') => /switch|aeropress/i.test(b);
  const kept = [
    c.dose && c.water ? `1:${+(c.water / c.dose).toFixed(1)} strength` : '',
    c.temp && c.temp === planTemp ? `${c.temp}°C water` : '',
    c.pours && !immersive(brewer) ? `${c.pours.length}-pour rhythm` : '',
  ].filter(Boolean);
  const notes = [kept.length ? `Kept from the café: ${kept.join(', ')}.` : 'Nothing in that recipe could be carried over.'];
  if (c.temp && planTemp && c.temp !== planTemp) notes.push(`Their ${c.temp}°C water becomes ${planTemp}°C to suit your coffee.`);
  if (c.brewer && brewer && c.brewer !== brewer.toLowerCase()) {
    notes.push(immersive(c.brewer) && !immersive(brewer) ? 'They steeped it and your brewer drains, so pour slower to build the same sweetness.'
      : !immersive(c.brewer) && immersive(brewer) ? 'Their pours become a steep on your brewer.'
        : 'Your brewer drains differently, so judge by taste rather than their clock.');
  }
  notes.push(`Their grinder setting does not transfer. Start from the ${grinder || 'grinder'} target here.`);
  return notes;
}
