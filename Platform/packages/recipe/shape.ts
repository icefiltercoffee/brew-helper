/**
 * Lets a published recipe shape a plan's pours. Dose, water, ratio, temperature and grind stay with the plan:
 * only the pour pattern, its valve moves and, where the source states them, its times carry over.
 *
 * A recipe is turned down (null) when its method cannot survive that: a bloom beyond 4x the dose, a far
 * stronger brew, or a valve
 * brewer whose valve moves or times are not stated, or no stated finish. The plan ends when the recipe says it
 * ends, plus the seconds any extra water takes to pour. When a cone or flat recipe gives no complete set of
 * times, its pours are spaced evenly inside that finish and `timed` is false.
 */
export interface SourceStep { t?: string; m?: string; w?: string }
export interface SourceRecipe { brewer?: string; dose?: string | number; water?: string | number; total?: number | null; steps?: SourceStep[] }
export interface ShapedStep { t: string; m: string; w: string }
export interface Shape { steps: ShapedStep[]; pours: number; timed: boolean; finish: [number | null, number] | null }

const BLOOM_MIN = 2, BLOOM_MAX = 3, BLOOM_LIMIT = 4;  // times the dose; past the limit it is a different method
const RATIO_LIMIT = 1.5;
const FASTEST = 120;                                  // s; a shorter hot brew relies on a far coarser grind than the plan's
const POUR_RATE = 5, SETTLE = 5, SMALLEST = 20;       // g/s, s between pours, g
const up5 = (n: number) => Math.ceil(n / 5 - 1e-9) * 5;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const secs = (m: RegExpExecArray | null) => (m ? +m[1] * 60 + +m[2] : null);

function startOf(s: SourceStep, previous: number | null): number | null {
  const stated = secs(/(\d+):(\d\d)/.exec((s.m ?? '').replace(/→\s*\d+:\d\d/g, ''))) ?? secs(/^\s*(\d+):(\d\d)/.exec(s.w ?? ''));
  if (stated != null) return stated;
  const gap = /^\s*(\d+)\s*s interval/.exec(s.w ?? '');
  if (gap) return previous == null ? null : previous + +gap[1];
  const plain = /^\s*(\d+)\s*s\b/.exec(s.w ?? '');
  return plain ? +plain[1] : null;
}
function valveOf(text: string): 'open' | 'closed' | null {
  const m = /\b(open|close)d?\s+(?:the\s+)?(?:valve|switch)\b|\b(?:valve|switch)\s+(open|close)d?\b/i.exec(text);
  return m ? ((m[1] ?? m[2]).toLowerCase() === 'open' ? 'open' : 'closed') : null;
}

export function shapePours(source: SourceRecipe, plan: { dose: number; water: number; ice?: number }): Shape | null {
  const srcDose = parseFloat(String(source.dose)), srcWater = parseFloat(String(source.water)), all = source.steps ?? [];
  const valve = /switch/i.test(source.brewer ?? '');
  if (!(srcDose > 0) || !(srcWater > 0) || (valve && plan.ice)) return null;
  // A far stronger recipe is timed for far less water per gram; its clock would under-extract this plan.
  if (!plan.ice && (plan.water / plan.dose) / (srcWater / srcDose) > RATIO_LIMIT) return null;

  if (!source.total) return null;
  const ends = up5(source.total + Math.max(0, plan.water - srcWater) / POUR_RATE);

  type Event = { to: number; at: number | null; valve: 'open' | 'closed' | null };
  const events: Event[] = [];
  let reached = 0, previous: number | null = null;
  for (const s of all) {
    const to = +(/ to ([\d.]+)g/.exec(s.t ?? '')?.[1] ?? 0), state = valveOf(`${s.t ?? ''} ${s.w ?? ''}`), more = to > reached;
    if (!more && !state) continue;
    const at: number | null = startOf(s, previous) ?? (events.length ? null : 0);
    events.push({ to: more ? to : 0, at, valve: state });
    previous = at; if (more) reached = to;
  }
  const bloom = events[0];
  if (!bloom?.to || events.filter(e => e.to).length < 2 || Math.abs(reached - srcWater) > 5 || bloom.to / srcDose > BLOOM_LIMIT) return null;
  const timed = events.every((e, i) => e.at != null && (!i || e.at > (events[i - 1].at ?? Infinity)));
  const lastValve = events.filter(e => e.valve).pop()?.valve;
  if (valve && (!timed || !bloom.valve || lastValve !== 'open')) return null;

  // Same share of the water after the bloom, on this plan's water. Pours too small to matter join the next one.
  const wet = up5(Math.min(BLOOM_MAX, Math.max(BLOOM_MIN, bloom.to / srcDose)) * plan.dose);
  const scaled = events.map((e, i) => ({ ...e, g: !e.to ? 0 : i ? up5(wet + (plan.water - wet) * (e.to - bloom.to) / (reached - bloom.to)) : wet }));
  const last = scaled.filter(e => e.g).pop()!; last.g = plan.water;
  let had = 0;
  const kept = scaled.filter(e => {
    if (!e.g) return true;
    if (e !== last && (e.g - had < SMALLEST || plan.water - e.g < SMALLEST) && !e.valve) return false;
    had = e.g; return true;
  });

  // Each pour gets the time it needs at 5 g/s before the next begins; anything later moves with it.
  let late = 0, free = 0, filled = 0, n = 0, state = bloom.valve;
  const count = kept.filter(e => e.g).length, steps: ShapedStep[] = [];
  // Untimed pours: the recipe's own interval, counted from the end of one pour to the start of the next, or an even beat that leaves the last pour as long to drain as the others.
  const beat = /(\d+)(?:–(\d+))?\s*s intervals/.exec(all.map(s => s.w ?? '').join(' ; '));
  const rest = beat ? +(beat[2] ?? beat[1]) : null;
  const gap = Math.min(35, Math.floor((ends - 45) / Math.max(1, count - 1) / 5) * 5);
  let at = 0;
  kept.forEach((e, i) => {
    const own = !i ? 0 : i > 1 && rest != null ? free - SETTLE + rest : 45 + gap * (i - 1);
    const want = (timed ? e.at! : own) + late;
    at = Math.max(want, free); late += at - want;
    if (e.g) { free = at + Math.ceil((e.g - filled) / POUR_RATE / 5) * 5 + SETTLE; filled = e.g; n++; }
    const turn = i && e.valve && e.valve !== state ? e.valve : null; state = e.valve ?? state;
    if (!e.g) { if (turn) steps.push({ t: turn === 'open' ? 'Open valve' : 'Close valve', m: clock(at), w: turn === 'open' ? 'Let it drain.' : 'Hold the water in.' }); return; }
    const final = e === last;
    if (!i) { steps.push({ t: `Bloom${valve ? `, valve ${state}` : ''} — ${e.g}g`, m: clock(0), w: valve ? `Valve ${state}; wet all grounds once.` : 'Wet all grounds; use one gentle swirl only.' }); return; }
    const name = turn === 'open' ? 'Open valve' : turn === 'closed' ? 'Close valve' : final ? 'Final pour' : count === 3 ? 'First pour' : `Pour ${n}`;
    steps.push({ t: `${name}${valve && !turn && state === 'closed' ? ', valve closed' : ''} — to ${e.g}g`, m: clock(at),
      w: final && plan.ice ? 'Finish steadily, draw down over ice, then swirl until almost all of it has melted.' : turn === 'closed' ? 'Add the water and let it steep.' : turn === 'open' ? 'Open the valve, then pour low and centred.' : 'Low, centred pour; keep the bed level.' });
  });
  const second = kept[1]; if (second && steps[1]) steps[0].m = `0:00–${steps[1].m}`;
  if (plan.ice) return { steps, pours: count, timed, finish: null };

  const end = Math.max(ends + late, free + 20);
  if (end < FASTEST || end - ends > 10) return null;  // too fast for this grind, or its finish cannot be met at 5 g/s
  const tail = steps[steps.length - 1];
  if (valve && !kept[kept.length - 1].g) { tail.w = `Let it drain; stop at ${clock(end)}.`; return { steps, pours: count, timed, finish: [null, end] }; }
  const from = Math.max(free, end - 30);
  steps.push({ t: 'Drawdown', m: `${clock(from)}–${clock(end)}`, w: 'Remove the brewer when the bed is flat.' });
  return { steps, pours: count, timed, finish: [from, end] };
}

/**
 * The cup a set of tasting-note families points to, in radar order: sweetness, floral, acidity, juiciness, body, clarity.
 * A judgement drawn from what the words mean, used only to rank recipes. It never moves the brewer's radar.
 */
const LEAN: Record<string, number[]> = {
  Floral: [.5, .95, .6, .5, .3, .85], Citrus: [.5, .5, .95, .7, .3, .8], Berry: [.75, .5, .7, .9, .55, .55],
  'Stone Fruit': [.75, .6, .6, .85, .5, .65], Tropical: [.8, .5, .65, .95, .6, .5], 'Other Fruit': [.75, .45, .65, .85, .5, .6],
  Sweet: [.95, .4, .4, .55, .7, .5], Cocoa: [.8, .3, .3, .4, .9, .45], Nutty: [.75, .3, .3, .35, .85, .5],
  Spice: [.6, .5, .4, .4, .8, .5], 'Winey / Fermented': [.75, .45, .6, .85, .8, .35],
};
export function flavourLean(families: string[]): number[] | null {
  const found = [...new Set(families)].map(f => LEAN[f]).filter(Boolean);
  return found.length ? found[0].map((_, i) => found.reduce((s, x) => s + x[i], 0) / found.length) : null;
}
