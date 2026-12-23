/**
 * Brew Helper — Brew rescue. One move, mid-brew, chosen by brewer and by whether
 * there is still water to pour. Basis: Interpretation-Heuristics §1 (levers) and
 * its stalled-drawdown row (coarser + less agitation next time).
 */
export interface RescueInput {
  problem: 'fast' | 'slow'; brewer?: string;
  elapsed: number; firstPourAt: number; waterLeftG: number;
  valveClosed?: boolean; finishBy?: number;
}
export interface RescueAdvice { move: string; why: string; nextTime: string; }

export function rescue({ problem, brewer = '', elapsed, firstPourAt, waterLeftG, valveClosed, finishBy = 210 }: RescueInput): RescueAdvice {
  const b = brewer.toLowerCase();
  const nextTime = problem === 'slow' ? 'Next time, grind 1 step coarser.' : 'If it tastes thin or sour, grind 1 step finer next time.';
  const say = (move: string, why: string): RescueAdvice => ({ move, why, nextTime });

  if (b === 'aeropress') return problem === 'fast'
    ? say('Fit the plunger now and lift it slightly.', 'The seal holds the water in, so it steeps instead of dripping through.')
    : say('Press with steady, light weight. Stop if it fights back.', 'Forcing it pushes fine grounds and bitterness into the cup.');
  if (elapsed < firstPourAt) return problem === 'fast'
    ? say('Leave it. Start the next pour on time.', 'Fast drips during the bloom are normal and change very little.')
    : say('Give it one gentle swirl.', 'Dry clumps are holding water back, and wetting them opens the bed.');
  if (b === 'switch' && valveClosed && problem === 'slow') return { move: 'Leave it. The valve is closed, so it should not drain yet.', why: 'It drains when you open the valve on the next step.', nextTime: '' };
  if (b === 'switch') return problem === 'fast'
    ? say(waterLeftG > 0 ? `Close the valve, then pour the last ${waterLeftG}g.` : 'Close the valve for 30 seconds.', 'Steeping replaces the contact time you lost.')
    : say(waterLeftG > 0 ? 'Close the valve, finish pouring, then open it and leave it still.' : 'Open the valve fully and leave it still.', 'Stirring now packs fine grounds into the paper and slows it further.');
  if (problem === 'fast') return waterLeftG > 0
    ? say(`Split the last ${waterLeftG}g into two slow, centred pours.`, 'More small pours keep water on the coffee for longer.')
    : say('Give it one gentle swirl now.', 'It settles fine grounds and slows the last of the water.');
  if (b === 'chemex') return say('Lift the paper slightly at the spout.', 'The thick paper seals to the glass. Letting air out gets it moving.');
  return waterLeftG > 0
    ? say(`Pour the last ${waterLeftG}g in one gentle, centred pour. No swirling.`, 'Extra movement packs fine grounds into the paper and slows it further.')
    : say(elapsed >= finishBy ? 'Lift the brewer off now, even if it is dripping.' : `Leave it still, and lift the brewer off at ${Math.floor(finishBy / 60)}:${String(finishBy % 60).padStart(2, '0')} even if it is dripping.`, 'The last slow drips carry the bitter, drying flavours.');
}
