import { shapePours, flavourLean } from '../packages/recipe/shape.ts';
import { readFileSync } from 'node:fs';
let pass = 0, total = 0;
const check = (label, ok) => { total++; if (ok) pass++; else process.exitCode = 1; if (!ok) console.log(`❌ ${label}`); };
const raw = readFileSync(new URL('../../brew-helper-site/brew-data.js', import.meta.url), 'utf8');
const lib = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)).recipes, by = id => lib.find(r => r.id === id);
const g = s => +(/to ([\d.]+)g|— ([\d.]+)g/.exec(s.t)?.slice(1).find(Boolean) ?? 0), at = s => { const m = /(\d+):(\d\d)/.exec(s.m); return m[1] * 60 + +m[2]; };

let shaped = 0;
for (const r of lib) for (const plan of [{ dose: 15, water: 255 }, { dose: 20, water: 300 }, { dose: 12, water: 180 }, { dose: 15, water: 160, ice: 110 }]) {
  const x = shapePours(r, plan), name = `${r.id} ${plan.dose}/${plan.water}${plan.ice ? ' iced' : ''}`;
  if (!x) continue; shaped++;
  const pours = x.steps.filter(g);
  check(`${name} ends on the plan's water`, g(pours.at(-1)) === plan.water);
  check(`${name} bloom is 2 to 3 times the dose`, g(pours[0]) >= 2 * plan.dose && g(pours[0]) <= Math.ceil(3 * plan.dose / 5) * 5);
  check(`${name} uses 5 g targets that rise`, pours.every((s, i) => g(s) % 5 === 0 && (!i || g(s) > g(pours[i - 1]))));
  check(`${name} leaves time to pour each step`, pours.every((s, i) => !i || at(s) >= at(pours[i - 1]) + (g(pours[i - 1]) - (i > 1 ? g(pours[i - 2]) : 0)) / 5));
  check(`${name} steps run in order`, x.steps.every((s, i) => !i || at(s) > at(x.steps[i - 1]) || s.t === 'Drawdown'));
  if (x.finish) check(`${name} finishes after the last pour`, x.finish[1] >= at(pours.at(-1)) + 20 && (x.finish[0] ?? 0) < x.finish[1]);
}
for (const r of lib) { // at the source's own dose and water, the plan must end when the source says it does
  const x = shapePours(r, { dose: +r.dose, water: Math.ceil(+r.water / 5) * 5 });
  if (x) check(`${r.id} ends within 10 s of its stated finish`, Math.abs(x.finish[1] - r.total) <= 10);
}
check('no stated finish, no shape', shapePours({ ...by('RCP-0020'), total: null }, { dose: 15, water: 255 }) === null);
check('Winton keeps his 2:40 finish', shapePours(by('RCP-0020'), { dose: 15, water: 255 }).finish[1] === 160);
for (const r of lib.filter(r => !/switch/i.test(r.brewer))) { // no long empty wait after the last pour
  const x = shapePours(r, { dose: 15, water: 255 }); if (!x) continue;
  const p = x.steps.filter(g), last = g(p.at(-1)) - g(p.at(-2)), drain = x.finish[1] - at(p.at(-1)) - last / 5;
  check(`${r.id} drains ${Math.round(drain)} s after a ${last} g pour`, drain <= 80);
}
check('Apartment Coffee waits 30 s between pours', shapePours(by('RCP-0005'), { dose: 15, water: 255 }).steps.slice(1, 4).map(at).join() === '45,90,135');
check('a hot brew under 2:00 is turned down', shapePours(by('RCP-0019'), { dose: 15, water: 255 }) === null);
check('several library recipes can shape a plan', shaped > 40);
const kasuya = shapePours(by('RCP-0016'), { dose: 20, water: 300 });
check('Kasuya at his own dose and water keeps his pours and times', kasuya.timed && kasuya.steps.slice(1, 5).map(s => `${at(s)}:${g(s)}`).join() === '45:120,90:180,130:240,160:300');
check('his stated finish is kept', kasuya.finish[1] === 210);
check('Winton gives no times, and the plan says so', shapePours(by('RCP-0020'), { dose: 15, water: 255 }).timed === false);
const devil = shapePours(by('RCP-0022'), { dose: 20, water: 280 });
check('the Devil hybrid closes, steeps and opens', devil.steps.map(s => s.t.split(' —')[0]).slice(-2).join() === 'Close valve,Open valve');
check('a Switch recipe with no valve moves is turned down', shapePours(by('RCP-0007'), { dose: 15, water: 255 }) === null);
check('a bloom beyond 4 times the dose is turned down', shapePours(by('RCP-0028'), { dose: 15, water: 255 }) === null && shapePours(by('RCP-0015'), { dose: 15, water: 255 }) === null);
check('a far stronger recipe is turned down', shapePours(by('RCP-0030'), { dose: 15, water: 255 }) === null);
check('extra water adds only its pour time', shapePours(by('RCP-0025'), { dose: 15, water: 255 }).finish[1] === 150);
check('one continuous pour is turned down', shapePours(by('RCP-0017'), { dose: 15, water: 255 }) === null);
check('floral notes lean floral, cocoa leans to body', flavourLean(['Floral'])[1] > .9 && flavourLean(['Cocoa'])[4] > .8);
check('no known notes, no lean', flavourLean([]) === null && flavourLean(['Roasted / Savory']) === null);
console.log(`${pass}/${total} recipe shape checks passed.`);
