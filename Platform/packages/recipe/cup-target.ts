/**
 * How the cup asked for changes a plan. The recipe and the advice both read this table, so they cannot disagree.
 * Directions come from PRN-0015 to PRN-0018 and PRN-0010; the exact numbers are starting points to taste.
 * Water temperature is deliberately absent: roast and bag age set it.
 */
import type { Observation, Strategy } from '../contracts';

export interface CupTarget { ratio: number; grindSteps: number; principles: string[]; because: string }

const TARGETS: Record<string, CupTarget> = {
  sweetness: { ratio: 15, grindSteps: 0, principles: ['PRN-0010'], because: 'a stronger cup makes sweetness easier to taste; how much depends on the coffee' },
  body: { ratio: 15, grindSteps: 0, principles: ['PRN-0010', 'PRN-0017'], because: 'strength builds texture without extracting more; stop if the cup turns muddy' },
  acidity: { ratio: 15.5, grindSteps: 1, principles: ['PRN-0016'], because: 'acidity is highest in a strong cup that is extracted a little less' },
  clarity: { ratio: 17, grindSteps: 0, principles: ['PRN-0010', 'PRN-0018'], because: 'a lighter cup keeps flavours separate' },
  floral: { ratio: 17, grindSteps: 0, principles: ['PRN-0018'], because: 'tea-like, floral notes show best in a lighter, well-extracted cup' },
};

/** Null when a café cup, a supplied recipe or a reported fault already decides the direction. */
export function cupTarget(strategy: Pick<Strategy, 'primary'>, o?: Observation): CupTarget | null {
  const context = o?.brewContext;
  if (context?.cafe || context?.currentRecipe?.ratio || context?.currentCup?.defects?.length) return null;
  return TARGETS[strategy.primary] ?? null;
}
