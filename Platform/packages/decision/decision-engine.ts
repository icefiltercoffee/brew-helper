/** Brew Helper 2.0 — selects one context-specific brewing decision, never a recipe match. */
import { bagAge, finalGrind, isGoodCup } from '../learning/carryover';
import { cupTarget } from '../recipe/cup-target';
import type { DecisionRecommendation, EvidenceBundle, EvidenceLevel, Observation, Strategy } from '../contracts';

type Candidate = DecisionRecommendation['next'] & { score: number };
const impacts = (up: string, down?: string) => [up, ...(down ? [down] : [])];
const age = (n?: number) => n ?? 14;
function grinderTarget(grinder: string, roast: string, process: string) {
  const g = grinder.toLowerCase();
  const delicate = /washed|anaerobic|carbonic/.test(process) || roast.includes('light');
  if (g.includes('comandante')) return delicate ? 'Comandante C40: 24 clicks' : 'Comandante C40: 26 clicks';
  if (g.includes('ek43') || g.includes('mahlkönig')) return delicate ? 'EK43: ~850 µm' : 'EK43: ~900 µm';
  if (g.includes('ode')) return delicate ? 'Fellow Ode Gen 2: 5.2' : 'Fellow Ode Gen 2: 6.0';
  if (g.includes('encore')) return delicate ? 'Baratza Encore: 18' : 'Baratza Encore: 22';
  if (g.includes('j-max')) return delicate ? '1Zpresso J-Max: 1.5 rotations' : '1Zpresso J-Max: 1.75 rotations';
  if (g.includes('niche')) return delicate ? 'Niche Zero: 20' : 'Niche Zero: 24';
  return 'Assume Hario V60 + Comandante C40: 24 clicks';
}

function evidenceIds(strategy: Strategy) { return strategy.appliedPrincipleIds ?? []; }

export function buildDecision(strategy: Strategy, observation: Observation, evidence: EvidenceBundle): DecisionRecommendation {
  const process = (observation.coffee.process ?? '').toLowerCase();
  const roast = (observation.coffee.roastLevel ?? '').toLowerCase();
  const grinder = observation.setup.grinder ?? '';
  const days = observation.coffee.roastAgeDays;
  const aged = days === undefined ? undefined : bagAge(days, roast);
  const learned = observation.brewContext?.learned;
  const cup = cupTarget(strategy, observation);
  const grind = finalGrind(aged?.grindSteps ?? 0, learned, cup?.grindSteps);
  // Any dial setting quoted here must agree with the plan's final grind.
  const target = grinderTarget(grinder, roast, process)
    + (grind.total ? `, then ${Math.abs(grind.total)} step${Math.abs(grind.total) === 1 ? '' : 's'} ${grind.total < 0 ? 'finer' : 'coarser'}` : '');
  const altitude = Number(String(observation.coffee.altitude ?? '').match(/\d[\d,]*/)?.[0]?.replace(',', '') ?? 0);
  const ids = evidenceIds(strategy);
  const confidence: EvidenceLevel = evidence.state === 'Highly Supported' ? 'High' : evidence.state === 'Well Supported' ? 'Moderate' : 'Limited';
  const candidates: Candidate[] = [];
  const add = (c: Omit<Candidate, 'evidenceIds'>) => candidates.push({ ...c, evidenceIds: ids });

  const hotter = aged?.tempC ?? 0;
  if (observation.brewContext?.cafe) add({
    score: 15, lever: 'ratio', decision: 'Brew the adapted café recipe once, then taste.',
    why: 'Start from the café cup and change one thing only if it misses.',
    expected: impacts('Close to the café cup'), tradeoffs: ['Your water and grinder differ from theirs.'],
  });
  if (learned?.scope === 'same-coffee') add({
    score: 20, lever: learned.lever ?? 'pour', decision: (learned.lever === 'grind' && grind.text) || learned.instruction,
    why: isGoodCup(learned.cause) ? 'Your last cup of this coffee was a good one to build on.'
      : `Your last cup of this coffee pointed to ${learned.cause}. Change only this, then taste again.`,
    expected: learned.lever === 'grind' ? (grind.change < 0 ? impacts('↑ Sweetness', '↓ Sourness') : !grind.change ? impacts('Close to last time') : impacts('↑ Clarity', '↓ Bitterness'))
      : learned.lever === 'ratio' ? (/more/.test(learned.instruction) ? impacts('↓ Strength', '↑ Flavour separation') : impacts('↑ Body', '↑ Strength'))
        : learned.lever === 'temp' ? impacts('↓ Ferment character', '↑ Clarity')
        : learned.lever === 'agitation' ? impacts('↑ Clarity', '↓ Dryness')
          : learned.lever === 'water' ? impacts('↑ Liveliness') : impacts('Close to last time'),
    tradeoffs: ['One change per brew, so the next cup tells you whether it worked.'],
  });
  if (age(observation.coffee.roastAgeDays) <= 7) add({
    score: 9, lever: 'bloom', decision: 'Use a 3× dose bloom for 40–45 seconds.',
    why: 'Fresh coffee releases enough CO₂ to block even wetting unless the bloom finishes first.',
    expected: impacts('↑ Evenness', '↑ Sweetness'), tradeoffs: ['Adds time before the first pour.'],
  });
  if (roast.includes('dark')) add({
    score: 10, lever: 'temp', decision: 'Set water to 89–90°C.',
    why: 'This roast dissolves quickly; more heat pushes the finish bitter before it improves sweetness.',
    expected: impacts('↓ Bitterness', '↑ Clean finish'), tradeoffs: ['Less heat can reduce intensity.'],
  });
  if (roast.includes('light') && altitude >= 1700) add({
    score: 10, lever: 'grind', decision: `Set ${target} and brew at ${94 + hotter}°C.`,
    why: 'A dense light roast needs a concrete surface-area target before adding agitation or extra heat.',
    expected: impacts('↑ Sweetness', '↓ Sourness'), tradeoffs: ['Stop if drawdown runs past the plan.'],
  });
  if (/natural|anaerobic|carbonic/.test(process)) add({
    score: 8, lever: 'agitation', decision: 'Keep every pour centred and do not swirl after bloom.',
    why: 'This coffee is more likely to carry fines into the late brew, which makes fruit taste muddy or drying.',
    expected: impacts('↑ Clarity', '↓ Dryness'), tradeoffs: ['Too little saturation can leave the centre under-extracted.'],
  });
  if (/washed|nitro/.test(process) && (strategy.primary === 'clarity' || strategy.primary === 'floral')) add({
    score: 8, lever: 'agitation', decision: 'Use low, centred pours and one gentle bloom swirl only.',
    why: 'The cup has a high clarity ceiling, but excess bed movement will pull astringency ahead of flavour.',
    expected: impacts('↑ Clarity', '↑ Aromatic definition'), tradeoffs: ['Sweetness falls if the bed is not fully saturated.'],
  });
  if (cup) {
    // A ratio is quoted only when it is the one on the plan: ice and past brews both move it.
    const strength = observation.setup.format === 'iced' || learned?.ratio ? 'Brew at the plan’s strength' : `Brew at 1:${cup.ratio}`;
    const grindMove = grind.total ? ` and grind ${Math.abs(grind.total)} step${Math.abs(grind.total) === 1 ? '' : 's'} ${grind.total < 0 ? 'finer' : 'coarser'}` : '';
    const say: Record<string, Pick<Candidate, 'why' | 'expected' | 'tradeoffs'>> = {
      sweetness: { why: 'A stronger cup usually tastes sweeter, but it depends on the coffee. If this one tastes heavy, use more water next time.', expected: impacts('↑ Sweetness', '↑ Body'), tradeoffs: ['Flavours sit closer together.'] },
      body: { why: 'More strength thickens the cup without extracting more from the coffee.', expected: impacts('↑ Body', '↓ Clarity'), tradeoffs: ['The cup will feel heavier.'] },
      acidity: { why: 'Acidity is highest in a strong cup that is extracted a little less. Cooler water is not needed.', expected: impacts('↑ Acidity', '↓ Roasty notes'), tradeoffs: ['If it turns sour, go back one step finer.'] },
      clarity: { why: 'A lighter cup keeps flavours separate.', expected: impacts('↑ Clarity', '↓ Body'), tradeoffs: ['The cup will feel lighter.'] },
      floral: { why: 'Tea-like, floral notes show best in a lighter, well-extracted cup.', expected: impacts('↑ Floral definition', '↓ Body'), tradeoffs: ['The cup will feel lighter.'] },
    };
    add({ score: 7, lever: 'ratio', decision: `${strength}${grindMove}.`, ...say[strategy.primary] });
  }
  add({
    score: 1, lever: 'pour', decision: 'Use two centred pours and keep the bed level.',
    why: 'Even flow is the safest first-brew control when the coffee has not been brewed on this setup.',
    expected: impacts('↑ Evenness', '↑ Clarity'), tradeoffs: ['This is a probe, not a locked baseline.'],
  });

  const next = candidates.sort((a, b) => b.score - a.score)[0];
  const diagnosis = next.lever === 'bloom' ? { label: 'Uneven wetting risk', because: 'Fresh coffee can resist water during the first stage.', confidence }
    : next.lever === 'agitation' ? { label: 'Fines and flow risk', because: 'The cup is more likely to lose clarity through bed movement than lack of energy.', confidence }
      : next.lever === 'grind' ? { label: 'Extraction energy target', because: 'The coffee needs a precise change in surface area before a broader change in heat or agitation.', confidence }
        : { label: 'Extraction target', because: `The first brew is set to protect ${strategy.primary} without hiding the trade-off.`, confidence };

  return {
    diagnosis, next,
    counterfactuals: [
      { variable: 'dose', change: 'Increase dose by 1 g', mechanism: 'Raises concentration at the same water volume.', sensoryImpact: impacts('↑ Body', '↓ Clarity') },
      { variable: 'grind', change: 'Grind one step finer', mechanism: 'Adds surface area and slows flow.', sensoryImpact: impacts('↑ Sweetness', '↑ Bitterness risk') },
      { variable: 'temp', change: 'Raise water by 2°C', mechanism: 'Increases dissolution rate.', sensoryImpact: impacts('↑ Extraction') },
      { variable: 'bloom', change: 'Extend bloom by 15 seconds', mechanism: 'Releases more CO₂ before the main brew.', sensoryImpact: impacts('↑ Evenness', '↑ Sweetness') },
      { variable: 'agitation', change: 'Add a swirl', mechanism: 'Increases bed movement and fines migration.', sensoryImpact: impacts('↑ Extraction', '↓ Clarity') },
      { variable: 'pour', change: 'Pour faster', mechanism: 'Raises slurry depth and changes flow through the bed.', sensoryImpact: impacts('↑ Body', '↑ Channeling risk') },
      { variable: 'bypass', change: 'Add 20 g bypass', mechanism: 'Dilutes after extraction instead of extracting longer.', sensoryImpact: impacts('↓ Body', '↑ Clarity') },
      { variable: 'water', change: 'Use harder water', mechanism: 'Raises extraction capacity.', sensoryImpact: impacts('↑ Sweetness', '↑ Harshness risk') },
      { variable: 'drawdown', change: 'Extend drawdown by 20 seconds', mechanism: 'Extends late-stage contact.', sensoryImpact: impacts('↑ Body', '↑ Bitterness risk') },
    ],
  };
}
