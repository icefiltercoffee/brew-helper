/**
 * Brew Helper — Diagnosis Engine (M4) — Stage 6a.
 * Compares the expected cup to what was tasted (sliders + notes), names the mechanism
 * (extraction curve, Interpretation-Heuristics §6), and prescribes the smallest effective move.
 * "One change at a time" — leads with a single primary adjustment.
 */
import type {
  DiagnosisEngine, RadarPriorities, BrewOutcome, Strategy, Diagnosis, Lever,
  PalateCalibration, EvidenceLevel, LexiconMapping,
} from '../contracts';
import { createPalateEngine } from '../palate/palate-engine';

type Axis = keyof RadarPriorities;
// Whole words only: "something" is not "thin", and "bittersweet" is not "bitter".
const has = (s: string, ...w: string[]) => new RegExp(`\\b(?:${w.join('|')})(?:ness|ish|er)?\\b`).test(s);
const POSITIVE = ['sweet', 'sweetness', 'juicy', 'clean', 'balanced', 'delicious', 'lovely', 'great', 'excellent', 'perfect', 'good', 'nice', 'beautiful', 'syrupy', 'silky', 'vibrant', 'love', 'loved'];
const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;

export function createDiagnosisEngine(): DiagnosisEngine {
  return {
    diagnose(expected: RadarPriorities, outcome: BrewOutcome, s: Strategy, cal?: PalateCalibration): Diagnosis {
      // ---- System 6: calibrate the instrument before reading it ----
      // Descriptors are translated into panel vocabulary and intensities are either
      // champion-overridden (calibrator tasted this cup) or bias-corrected (solo brew).
      let sensoryConfidence: EvidenceLevel | undefined;
      let calibrationNote: string | undefined;
      let translated: LexiconMapping[] | undefined;
      let obs = outcome.observed;
      let noteTerms = outcome.descriptors ?? outcome.notes ?? [];

      if (cal) {
        const r = createPalateEngine().resolve(outcome, cal);
        obs = r.radar;
        noteTerms = r.descriptors;
        sensoryConfidence = r.sensoryConfidence;
        calibrationNote = r.note;
        translated = r.used;
      }

      // "not bitter" or "no longer sour" must not count as a complaint.
      const notes = noteTerms.join(' ').toLowerCase()
        .replace(/\b(?:not|no|never|without|isn['’]t|wasn['’]t)\s+(?:(?:at all|too|very|any|so|longer|really|a bit)\s+)?[a-z]+/g, ' ')
        // Flavour names, not faults.
        .replace(/\b(?:sour (?:cherry|cherries|plum|candy|sweets)|bitter (?:orange|chocolate|cocoa))\b/g, ' ');
      const gap = (a: Axis) => (obs[a] ?? expected[a]) - expected[a];   // negative = fell short
      const drained = outcome.execution?.drawdownSeconds;
      const target = outcome.execution?.targetSeconds;
      // Judged against the plan's own window: a five-pour brew is meant to finish later than a two-pour.
      const slow = Boolean(drained && drained > (target ? target + 30 : 210));
      const saidStalled = /\bstall|slow drawdown|\bclog|\bchok/.test(notes);
      const mixed = (has(notes, 'sour', 'hollow', 'thin') && has(notes, 'bitter', 'dry', 'astringent'));

      let cause = '', because = '';
      const adjustments: { lever: Lever; move: string; loopsTo: string }[] = [];
      const loop = s.id;

      const praised = has(notes, ...POSITIVE);
      const fault = has(notes, 'bitter', 'harsh', 'ashy', 'astringent', 'astringency', 'dry', 'drying', 'muddy', 'unclear', 'silty', 'sour', 'sharp', 'hollow', 'empty', 'thin', 'salty', 'short finish', 'weak', 'watery', 'flat', 'dull', 'lifeless', 'boozy', 'fermenty', 'too strong', 'too intense', 'too heavy');

      if (mixed || saidStalled) {
        cause = 'uneven extraction / fines-heavy drawdown';
        because = mixed ? 'the cup shows both early sourness and late dryness, so different parts of the bed are extracting at different rates.'
          : 'the bed stalled, which points to fines clogging the paper.';
        adjustments.push({ lever: 'grind', move: 'grind 1 step coarser', loopsTo: loop });
      } else if (slow && (fault || !praised) && !has(notes, 'too strong', 'weak', 'watery', 'boozy', 'fermenty')) {
        // A sour cup from a slow bed is channelling or clogging. Finer would slow it further.
        cause = 'slow drawdown';
        because = `it drained at ${clock(drained!)}${target ? ` against a ${clock(target)} finish` : ''}. Fines are likely blocking the paper, and grinding finer would slow it further.`;
        adjustments.push({ lever: 'grind', move: 'grind 1 step coarser', loopsTo: loop });
      } else if (has(notes, 'bitter', 'harsh', 'ashy')) {
        cause = 'over-extraction';
        because = "the bitter, drying compounds dissolve last — you've gone past sweetness into the harsh tail.";
        adjustments.push({ lever: 'grind', move: 'grind 1 step coarser', loopsTo: loop });
      } else if (has(notes, 'astringent', 'astringency', 'dry', 'drying')) {
        cause = 'over-agitation (fines)';
        because = 'too much agitation or too many fines pulls a drying, astringent edge.';
        adjustments.push({ lever: 'agitation', move: 'pour more gently, fewer agitations', loopsTo: loop });
      } else if (has(notes, 'muddy', 'unclear', 'silty')) {
        cause = 'unclear extraction (fines / uneven bed)';
        because = 'fines and an uneven bed blur flavour separation.';
        adjustments.push({ lever: 'grind', move: 'grind slightly coarser', loopsTo: loop });
      } else if (has(notes, 'sour', 'sharp', 'hollow', 'empty', 'thin', 'salty', 'short finish')) {
        cause = 'under-extraction';
        because = "the sweetness hasn't developed yet — that hollow/sour edge means you stopped short of the mid-curve.";
        adjustments.push({ lever: 'grind', move: 'grind 1 step finer', loopsTo: loop });
      } else if (has(notes, 'weak', 'watery')) {
        cause = 'low strength (fine, but dilute)';
        because = 'extraction is roughly right; the cup is just thin — concentration, not extraction.';
        adjustments.push({ lever: 'ratio', move: 'tighten the ratio (a little less water)', loopsTo: loop });
      } else if (has(notes, 'too strong', 'too intense', 'too heavy')) {
        // Strength and extraction are separate axes on the brewing control chart.
        cause = 'high strength';
        because = 'it is concentrated, not over-extracted, so dilute it and leave the grind alone.';
        adjustments.push({ lever: 'ratio', move: 'open the ratio (a little more water)', loopsTo: loop });
      } else if (has(notes, 'boozy', 'fermenty')) {
        cause = 'ferment notes too concentrated';
        because = 'fermented flavour rises with strength, so a little more water softens it.';
        adjustments.push({ lever: 'ratio', move: 'open the ratio (a little more water)', loopsTo: loop });
      } else if (has(notes, 'flat', 'dull', 'lifeless')) {
        cause = 'muted (water or stale coffee)';
        because = 'flatness usually points to over-buffered water or aged coffee, not technique.';
        adjustments.push({ lever: 'water', move: 'try lower-alkalinity water; check roast age', loopsTo: loop });
      // Sliders only decide when the words name no fault: what was tasted and written comes first.
      } else if (gap('clarity') < -0.2) {
        cause = 'unclear extraction (fines / uneven bed)';
        because = 'fines and an uneven bed blur flavour separation.';
        adjustments.push({ lever: 'grind', move: 'grind slightly coarser', loopsTo: loop });
      } else if (gap('sweetness') < -0.15) {
        cause = 'under-extraction';
        because = "the sweetness came in below plan, which means you stopped short of the mid-curve.";
        adjustments.push({ lever: 'grind', move: 'grind 1 step finer', loopsTo: loop });
      } else if (outcome.rated === false && !praised) {
        cause = 'not enough to go on';
        because = 'nothing you wrote names a fault, and no slider was rated.';
      } else {
        // No recipe is finished. Offer one direction and leave the choice to the brewer (PRN-0010).
        cause = 'good cup';
        because = /clarity|floral|acidity/i.test(s.primary)
          ? 'to push it further, a little more water opens up the separation.'
          : 'to push it further, a little less water builds sweetness and body.';
      }

      // An uncalibrated or poorly-tracking palate must not produce a confident lever call.
      if (cause !== 'good cup' && (sensoryConfidence === 'None' || sensoryConfidence === 'Limited')) {
        if (adjustments.length > 1) adjustments.length = 1;   // one lever only when the read is shaky
        because += sensoryConfidence === 'None'
          ? ' Treat this as provisional — your palate is not yet calibrated against the panel.'
          : ' Your palate tracks the panel loosely on this kind of cup, so this is a probe, not a verdict.';
      }

      return { cause, because, adjustments, sensoryConfidence, calibrationNote, translated };
    },
  };
}
