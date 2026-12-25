/**
 * Brew Helper — Carry-over (Stage 6 → Stage 4).
 * Decides what a saved brew may teach the next plan. Two scopes only:
 *   same coffee    → continue from the last reflected cup, with its one diagnosed change
 *   similar coffee → only when process, roast, brewer AND grinder all match, and that cup was good
 * It carries a small offset from the engine's own plan, never the old recipe.
 */
import type { LearnedAdjustment, Lever, SavedBrew } from '../contracts';

export type CarrySession = Pick<SavedBrew, 'beanId' | 'coffee' | 'process' | 'roast' | 'brewer' | 'grinder' | 'format' | 'flavours' | 'origin'>;

/** Brews saved before the wording changed still say "on target". */
export const isGoodCup = (cause?: string) => cause === 'good cup' || cause === 'on target';
const norm = (v?: string) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const same = (a?: string, b?: string) => Boolean(norm(a)) && norm(a) === norm(b);
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n));

function sameCoffee(a: CarrySession, b: CarrySession) {
  if (a.beanId && a.beanId === b.beanId) return true; // else a new bag of the same coffee still counts
  return same(a.coffee, b.coffee) && (!a.process || !b.process || same(a.process, b.process));
}
const sameGear = (a: CarrySession, b: CarrySession) =>
  same(a.brewer, b.brewer) && same(a.grinder, b.grinder) && (a.format ?? 'hot') === (b.format ?? 'hot');

/** The single change a diagnosis asks for. Zero-offset levers are carried as an instruction. */
function changeFrom(lever?: Lever, move = ''): { grindSteps: number; ratio: number; tempC?: number; instruction: string; lever?: Lever } {
  if (lever === 'grind') {
    const finer = /finer/i.test(move);
    return { grindSteps: finer ? -1 : 1, ratio: 0, lever, instruction: `Grind 1 step ${finer ? 'finer' : 'coarser'} than last time.` };
  }
  if (lever === 'ratio') {
    const more = /more water/i.test(move);
    return { grindSteps: 0, ratio: more ? 0.5 : -0.5, lever, instruction: `Use slightly ${more ? 'more' : 'less'} water than last time.` };
  }
  if (lever === 'temp') return { grindSteps: 0, ratio: 0, tempC: -2, lever, instruction: 'Drop the water 2°C from last time.' };
  if (lever) return { grindSteps: 0, ratio: 0, lever, instruction: `${move.charAt(0).toUpperCase()}${move.slice(1)}.` };
  return { grindSteps: 0, ratio: 0, instruction: 'Start from last time\'s settings.' };
}

export function findCarryover(session: CarrySession, brews: SavedBrew[]): LearnedAdjustment | null {
  const usable = brews.filter((b) => b.diagnosis && sameGear(session, b)).sort((a, b) => b.ts - a.ts);

  const last = usable.find((b) => sameCoffee(session, b));
  if (last) {
    const change = changeFrom(last.diagnosis!.lever, last.diagnosis!.move);
    return {
      scope: 'same-coffee', source: last.coffee, ts: last.ts, cause: last.diagnosis!.cause,
      instruction: change.instruction, lever: change.lever,
      grindSteps: clamp((last.offset?.grindSteps ?? 0) + change.grindSteps, 3),
      ratio: clamp((last.offset?.ratio ?? 0) + change.ratio, 1.5),
      tempC: clamp((last.offset?.tempC ?? 0) + (change.tempC ?? 0), 4),
      cafe: last.cafe, lastGrindSteps: last.grindSteps,
    };
  }

  const overlap = (b: SavedBrew) =>
    (b.flavours ?? []).filter((f) => (session.flavours ?? []).some((g) => same(f, g))).length + (same(b.origin, session.origin) ? 0.5 : 0);
  const similar = usable
    .filter((b) => isGoodCup(b.diagnosis!.cause) && same(session.process, b.process) && same(session.roast, b.roast))
    .sort((a, b) => overlap(b) - overlap(a) || b.ts - a.ts)[0];
  if (!similar) return null;
  const grindSteps = clamp(similar.offset?.grindSteps ?? 0, 3);
  const ratio = clamp(similar.offset?.ratio ?? 0, 1.5);
  const tempC = clamp(similar.offset?.tempC ?? 0, 4);
  const moves = [
    grindSteps ? `grind ${Math.abs(grindSteps)} step${Math.abs(grindSteps) === 1 ? '' : 's'} ${grindSteps < 0 ? 'finer' : 'coarser'}` : '',
    ratio ? `use slightly ${ratio < 0 ? 'less' : 'more'} water` : '',
    tempC ? `drop the water ${Math.abs(tempC)}°C` : '',
  ].filter(Boolean).join(' and ');
  return {
    scope: 'similar-coffee', source: similar.coffee, ts: similar.ts, cause: 'good cup',
    instruction: moves ? `${moves.charAt(0).toUpperCase()}${moves.slice(1)}.` : 'Start with this plan as it stands.',
    lever: grindSteps ? 'grind' : ratio ? 'ratio' : tempC ? 'temp' : undefined, grindSteps, ratio, tempC,
  };
}

/** Rest curve from Extraction-Model.json `read.age`: settle, peak, then fade. */
export function bagAge(days: number, roast = ''): { stage: string; tempC: number; grindSteps: number; note: string } {
  if (days <= 7) return { stage: 'Still resting', tempC: 0, grindSteps: 0, note: 'Still releasing gas, so do not rush the bloom.' };
  if (days <= 21) return { stage: 'Peak', tempC: 0, grindSteps: 0, note: '' };
  // Dark roasts turn bitter with extra heat, so they only get the finer grind.
  const dark = /dark/i.test(roast);
  const heat = (c: number) => (dark ? '' : ` The water runs ${c}°C hotter to compensate.`);
  if (days <= 30) return { stage: 'Fading', tempC: dark ? 0 : 1, grindSteps: -1, note: `Aromatics are starting to fade.${heat(1)}` };
  return { stage: 'Past peak', tempC: dark ? 0 : 2, grindSteps: -1, note: `Past its peak, so expect a quieter cup.${heat(2)}` };
}

const steps = (n: number) => `${Math.abs(n)} step${Math.abs(n) === 1 ? '' : 's'} ${n < 0 ? 'finer' : 'coarser'}`;

/**
 * The one grind instruction a plan may show. Saved brews, bag age and the cup asked for can all move the
 * grind, so they are added up here and never shown as separate, competing moves.
 * `text` is empty when nothing moved. `change` is measured from last time, or from the target.
 */
export function finalGrind(ageSteps: number, learned?: LearnedAdjustment | null, cupSteps = 0): { total: number; change: number; text: string; why: string } {
  const total = ageSteps + cupSteps + (learned?.grindSteps ?? 0);
  if (learned?.scope !== 'same-coffee') {
    const why = [learned?.grindSteps ? `${steps(learned.grindSteps)} from ${learned.source}` : '', ageSteps ? `${steps(ageSteps)} for the older bag` : '', cupSteps ? `${steps(cupSteps)} for the cup you want` : ''].filter(Boolean);
    if (!total) return { total, change: 0, text: '', why: '' };
    return { total, change: total, text: `Grind ${steps(total)} than the target.`, why: why.length > 1 ? `Adds up ${why.join(' and ')}.` : `That is ${why[0]}.` };
  }
  const asked = learned.lever === 'grind' ? (/finer/i.test(learned.instruction) ? -1 : 1) : 0;
  // Older records did not store the total; assume the bag was in the same stage then.
  const change = total - (learned.lastGrindSteps ?? learned.grindSteps - asked + ageSteps + cupSteps);
  // Whatever the last cup did not ask for came from the bag ageing, a different cup target, or both.
  const aged = change - asked;
  const cause = aged === ageSteps || (!cupSteps && ageSteps) ? 'bag\u2019s age' : ageSteps ? 'bag\u2019s age and the cup you want' : 'cup you want';
  if (!change && !asked) return { total, change, text: '', why: '' };
  const text = change ? `Grind ${steps(change)} than last time.` : 'Keep the same grind as last time.';
  const why = asked && aged ? `Your last cup asked for ${steps(asked)} and the ${cause} for ${steps(aged)}${change ? ". This is both added up" : ". They cancel out"}.`
    : asked ? `Your last cup pointed to ${learned.cause}.` : cause === 'bag\u2019s age' ? 'The bag is older than last time.' : `This follows the ${cause}.`;
  return { total, change, text, why };
}
