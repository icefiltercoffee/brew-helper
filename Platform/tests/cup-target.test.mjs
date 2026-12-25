import { recommend } from '../packages/engine/orchestrator.ts';
import { composeEngineStatic } from '../packages/engine/compose-static.ts';
import { finalGrind } from '../packages/learning/carryover.ts';
import { readFileSync } from 'node:fs';
let pass = 0, total = 0;
const check = (label, ok) => { total++; if (ok) pass++; console.log(`${ok ? '✅' : '❌'} ${label}`); };
const deps = composeEngineStatic(JSON.parse(readFileSync(new URL('../data/principles.json', import.meta.url))));
const run = (want, o = {}) => {
  const intent = { sweetness: .5, clarity: .5, body: .5, acidity: .5, floral: .5, juiciness: .5 };
  if (want) intent[want] = .95;
  return recommend({ coffee: { roastLevel: 'medium', process: 'honey', ...o.coffee }, setup: { brewer: 'v60', grinder: 'Comandante C40', format: o.format }, intent, unknowns: [], fingerprint: want ?? 'balanced', brewContext: o.context }, deps, { equipment: {} });
};
const get = (r, n) => r.recipe.params.find((p) => p.name === n).value;
const expected = { sweetness: ['1:15', 0], body: ['1:15', 0], acidity: ['1:15.5', 1], clarity: ['1:17', 0], floral: ['1:17', 0] };

for (const roastLevel of ['light', 'medium', 'dark']) {
  const plain = await run(null, { coffee: { roastLevel } });
  check(`${roastLevel}: a balanced cup keeps the baseline`, get(plain, 'ratio') === '1:16.5' && !plain.recipe.grindSteps);
  for (const [want, [ratio, steps]] of Object.entries(expected)) {
    const r = await run(want, { coffee: { roastLevel } }), water = 15 * Number(ratio.slice(2));
    check(`${roastLevel} ${want}: plan carries ${ratio}`, get(r, 'ratio') === ratio && r.recipe.grindSteps === steps && r.recipe.steps.some((s) => s.targetWaterG === Math.ceil(water / 5) * 5));
    check(`${roastLevel} ${want}: heat follows the roast, not the cup`, get(r, 'temp') === get(plain, 'temp'));
    const quoted = r.decision.next.decision.match(/1:[\d.]*\d/)?.[0];
    check(`${roastLevel} ${want}: advice never contradicts the plan`, !quoted || quoted === ratio);
  }
}
for (const [want, ids] of Object.entries({ sweetness: ['PRN-0010'], body: ['PRN-0010', 'PRN-0017'], acidity: ['PRN-0016'], clarity: ['PRN-0010', 'PRN-0018'], floral: ['PRN-0018'] })) {
  const used = (await run(want)).strategy.appliedPrincipleIds;
  check(`${want}: support names the principles behind the plan, never a heat rule`, ids.every((id) => used.includes(id)) && !used.includes('PRN-0005') && !used.includes('PRN-0009'));
}
const acid = await run('acidity');
check('acidity advice names both moves', acid.decision.next.decision === 'Brew at 1:15.5 and grind 1 step coarser.');
const oldBag = await run('acidity', { coffee: { roastAgeDays: 25 } });
check('an older bag cancels the coarser step in plan and advice', oldBag.recipe.grindSteps === 0 && !/coarser|finer/.test(oldBag.decision.next.decision));
const cafe = await run('body', { context: { cafe: { dose: 15, water: 250 } } });
check('a café cup keeps its own strength', get(cafe, 'ratio') === '1:16.7' && !cafe.recipe.cupGrindSteps);
const similar = await run('body', { context: { learned: { scope: 'similar-coffee', source: 'x', ts: 1, cause: 'good cup', instruction: '', lever: 'ratio', grindSteps: 0, ratio: .5 } } });
check('a past lesson moves the plan and the advice quotes no stale ratio', get(similar, 'ratio') === '1:15.5' && !/1:\d/.test(similar.decision.next.decision));
const faulty = await run('body', { context: { currentCup: { sweetness: .3, defects: ['hollow'] } } });
check('a reported fault is fixed before the cup is steered', get(faulty, 'ratio') === '1:16.5');
const last = { scope: 'same-coffee', source: 'x', ts: 1, cause: 'good cup', instruction: '', grindSteps: 0, ratio: 0, lastGrindSteps: 0 };
check('switching to acidity explains the grind move', finalGrind(0, last, 1).text === 'Grind 1 step coarser than last time.' && /cup you want/.test(finalGrind(0, last, 1).why));
check('switching away from acidity does too', /finer/.test(finalGrind(0, { ...last, lastGrindSteps: 1 }, 0).text) && /cup you want/.test(finalGrind(0, { ...last, lastGrindSteps: 1 }, 0).why));
check('the bag still gets the blame when it is the bag', finalGrind(-1, last, 0).why === 'The bag is older than last time.');

console.log(`\n${pass}/${total} cup target checks passed.`);
if (pass !== total) process.exit(1);
