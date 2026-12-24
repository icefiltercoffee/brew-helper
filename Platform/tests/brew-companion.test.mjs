import { findCarryover, bagAge, finalGrind } from '../packages/learning/carryover.ts';
import { parseCafeRecipe, cafeNotes } from '../packages/recipe/cafe-adapter.ts';
import { rescue } from '../packages/diagnosis/rescue.ts';
import { recommend } from '../packages/engine/orchestrator.ts';
import { composeEngineStatic } from '../packages/engine/compose-static.ts';
import { readFileSync } from 'node:fs';

let pass = 0, total = 0;
function check(label, condition) { total++; if (condition) pass++; console.log(`${condition ? '✅' : '❌'} ${label}`); }

// ---- carry-over scope ----
const now = { coffee: 'Kenya Handege', process: 'Washed', roast: 'Light', brewer: 'v60', grinder: 'Comandante C40', format: 'hot', flavours: ['Blackcurrant'] };
const under = { cause: 'under-extraction', lever: 'grind', move: 'grind 1–2 steps finer' };
const ok = { cause: 'good cup' };
const brew = (o) => ({ ts: 1, ...now, diagnosis: under, ...o });
check('same coffee continues with exactly one change', (() => { const c = findCarryover(now, [brew({ offset: { grindSteps: -1, ratio: 0 } })]); return c.scope === 'same-coffee' && c.grindSteps === -2 && c.ratio === 0; })());
check('the latest cup wins', findCarryover(now, [brew({ ts: 1 }), brew({ ts: 2, diagnosis: ok })]).cause === 'good cup');
check('older saved cups still carry over', findCarryover(now, [brew({ diagnosis: { cause: 'on target' } })]).grindSteps === 0);
check('an unreflected brew teaches nothing', findCarryover(now, [brew({ diagnosis: undefined })]) === null);
check('a new bag of the same coffee still continues', findCarryover({ ...now, beanId: 'b2' }, [brew({ beanId: 'b1' })]).scope === 'same-coffee');
check('other gear never carries over', findCarryover(now, [brew({ grinder: 'Niche Zero' }), brew({ brewer: 'switch' }), brew({ format: 'iced' })]) === null);
const other = { coffee: 'Kenya Kieni', diagnosis: ok, offset: { grindSteps: 1, ratio: 0 } };
check('a similar on-target coffee transfers its offset', (() => { const c = findCarryover(now, [brew(other)]); return c.scope === 'similar-coffee' && c.source === 'Kenya Kieni' && c.grindSteps === 1; })());
check('a different process or roast does not transfer', findCarryover(now, [brew({ ...other, process: 'Natural' }), brew({ ...other, roast: 'Dark' })]) === null);
check('missing process or roast never counts as a match', findCarryover({ ...now, process: '' }, [brew({ ...other, process: '' })]) === null);
check('a similar coffee that missed does not transfer', findCarryover(now, [brew({ ...other, diagnosis: under })]) === null);
check('repeated moves stay bounded', findCarryover(now, [brew({ offset: { grindSteps: -3, ratio: 0 } })]).grindSteps === -3);

check('strength moves water both ways', findCarryover(now, [brew({ diagnosis: { cause: 'high strength', lever: 'ratio', move: 'open the ratio (a little more water)' } })]).ratio === 0.5
  && findCarryover(now, [brew({ diagnosis: { cause: 'low strength', lever: 'ratio', move: 'tighten the ratio (a little less water)' } })]).ratio === -0.5);
check('a heat lesson reaches the next plan', findCarryover(now, [brew({ diagnosis: { cause: 'x', lever: 'temp', move: 'drop the water 2°C' } })]).tempC === -2);

// ---- one final grind instruction ----
const lesson = (o) => findCarryover(now, [brew(o)]);
const coarser = { cause: 'over-extraction', lever: 'grind', move: 'grind 1 step coarser' };
check('same bag stage: the cup decides', finalGrind(-1, lesson({ diagnosis: coarser, grindSteps: -1 })).text === 'Grind 1 step coarser than last time.');
check('cup and a newly fading bag cancel out loud', (() => { const g = finalGrind(-1, lesson({ diagnosis: coarser, grindSteps: 0 })); return g.text === 'Keep the same grind as last time.' && /cancel out/.test(g.why); })());
check('cup and a newly fading bag add up', finalGrind(-1, lesson({ grindSteps: 0 })).text === 'Grind 2 steps finer than last time.');
check('older saves without a total still work', finalGrind(-1, lesson({})).change === -1);
check('good cup and unchanged says nothing', finalGrind(0, lesson({ diagnosis: ok, grindSteps: 0 })).text === '');
check('bag age alone is measured from the target', finalGrind(-1, null).text === 'Grind 1 step finer than the target.');

// ---- café parser ----
const totals = parseCafeRecipe('V60, 15g coffee, 250g water, 92°C. Bloom 50g, pour to 150g at 0:45, to 250g at 1:30. Comandante 24 clicks');
check('reads dose, water, temperature and brewer', totals.dose === 15 && totals.water === 250 && totals.temp === 92 && totals.brewer === 'v60');
check('reads running totals', totals.pours.join() === '0.2,0.6,1');
check('reads separate pours that add up', parseCafeRecipe('Dose: 20g, water 300g. Pours of 60g, 60g, 90g, 90g').pours.join() === '0.2,0.4,0.7,1');
check('works from a ratio alone', parseCafeRecipe('18g coffee at 1:15, 94C').water === 270);
check('prose without numbers invents nothing', (() => { const c = parseCafeRecipe('It was lovely and fruity'); return !c.dose && !c.water && !c.temp && !c.pours; })());
check('grinder settings are never carried', cafeNotes(totals, 'kalita', 'Niche Zero').some((n) => n.includes('does not transfer')));

// ---- rescue ----
const r = (o) => rescue({ problem: 'slow', brewer: 'v60', elapsed: 100, firstPourAt: 45, waterLeftG: 0, ...o }).move;
check('rescue uses only the brewer in hand', /valve/.test(r({ brewer: 'switch', problem: 'fast' })) && !/valve/.test(r({ problem: 'fast' })));
check('rescue knows whether water is left', r({ waterLeftG: 100 }).includes('100g') && r({}).includes('3:30'));

// ---- through the real engine and science gate ----
const deps = composeEngineStatic(JSON.parse(readFileSync(new URL('../data/principles.json', import.meta.url))));
const run = (coffee, brewContext) => recommend({ coffee: { process: 'Washed', roastLevel: 'Light', ...coffee }, setup: { brewer: 'v60', grinder: 'Comandante C40' },
  intent: { sweetness: .6, clarity: .6, body: .5, acidity: .5, floral: .5, juiciness: .5 }, unknowns: [], fingerprint: 'x', brewContext }, deps);
const p = (res, name) => res.recipe.params.find((x) => x.name === name).value;
const peak = await run({ roastAgeDays: 14 }), faded = await run({ roastAgeDays: 25 });
check('a fading bag runs hotter and finer', parseFloat(p(faded, 'temp')) === parseFloat(p(peak, 'temp')) + 1 && faded.recipe.grindSteps === -1 && peak.recipe.grindSteps === 0);
const dark = await run({ roastLevel: 'Dark', roastAgeDays: 40 });
check('an old dark roast gets a finer grind, never more heat', parseFloat(p(dark, 'temp')) === 90 && dark.recipe.grindSteps === -1 && !/hotter/.test(bagAge(40, 'Dark').note));
const cafe = await run({}, { cafe: totals });
check('the café strength and heat reach the plan', p(cafe, 'ratio') === '1:16.7' && p(cafe, 'temp') === '92°C' && cafe.recipe.steps.some((s) => s.targetWaterG === 250));
check('the science gate still caps a scalding café recipe', parseFloat(p(await run({}, { cafe: { temp: 100 } }), 'temp')) === 96);
const learned = await run({}, { learned: findCarryover(now, [brew({})]) });
check('the lesson leads the decision', learned.decision.next.decision === 'Grind 1 step finer than last time.' && learned.recipe.grindSteps === -1);
check('bag stages follow the rest curve', [3, 14, 25, 40].map((d) => bagAge(d).stage).join() === 'Still resting,Peak,Fading,Past peak');

check('coach dial and plan agree on an old bag', /then 1 step finer/.test((await run({ roastAgeDays: 25, altitude: '1,700–2,000 masl' })).decision.next.decision));

console.log(`\n${pass}/${total} brew companion checks passed.`);
if (pass !== total) process.exit(1);
