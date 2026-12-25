import { chill, chilledTo, icedPlan } from '../packages/recipe/iced.ts';
import { recommend } from '../packages/engine/orchestrator.ts';
import { composeEngineStatic } from '../packages/engine/compose-static.ts';
import { readFileSync } from 'node:fs';
let pass = 0, total = 0;
const check = (label, ok) => { total++; if (ok) pass++; console.log(`${ok ? '✅' : '❌'} ${label}`); };

for (const dose of [12, 15, 20, 30]) for (const ratio of [14.5, 15.5, 16.5, 17.5]) {
  const p = icedPlan(dose, ratio);
  check(`${dose}g at 1:${ratio} reaches serving temperature`, chilledTo(dose, p.water, p.ice) <= p.serveC);
  // Rounding the water up to 5 g moves strength by at most 5/dose of hot water plus its meltwater.
  check(`${dose}g at 1:${ratio} keeps its strength within rounding`, p.asHotRatio >= ratio - .1 && p.asHotRatio <= ratio + (5 / dose) * 1.9 + .1);
  check(`${dose}g at 1:${ratio} uses 5 g steps`, p.water % 5 === 0 && p.ice % 5 === 0);
}
check('60 g of ice leaves a 20 g / 240 g brew warm', chilledTo(20, 240, 60) === 43);
check('that brew needs far more ice', chill(20, 240).ice === 180);

const data = JSON.parse(readFileSync(new URL('../data/principles.json', import.meta.url)));
const intent = { sweetness: .6, clarity: .3, body: .95, acidity: .3, floral: .3, juiciness: .5 };
const plan = (format) => recommend({ coffee: { roastLevel: 'medium', process: 'honey' }, setup: { brewer: 'v60', format }, intent, unknowns: [], fingerprint: format }, composeEngineStatic(data), { equipment: {} });
const hot = await plan('hot'), iced = await plan('iced');
check('iced advice never quotes a hot ratio', /1:15/.test(hot.decision.next.decision) && !/1:\d/.test(iced.decision.next.decision));

console.log(`\n${pass}/${total} iced checks passed.`);
if (pass !== total) process.exit(1);
