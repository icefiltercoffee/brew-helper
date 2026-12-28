# Brew Helper — Product Contracts

**Purpose:** The stable truths that keep the dashboard, engine, and future persistence aligned. A contract is not an API specification; it is the answer to what a section may show, change, and hand to the next section.

## 1. Brew Session

**Lifecycle:** draft → coffee understood → strategy set → plan generated → brewed → reflected → saved.

- The progress rail reflects this state, not mere scroll position.
- New Brew owns the draft; Coffee and Radar are unavailable until a coffee exists.
- Recipe is a committed plan, not an independent browsing surface.
- Reflection is available only after a plan has been brewed or deliberately logged as brewed.

## 2. Setup & Capability

**Truth:** a recommendation may only use the gear the brewer says they own.

- New Brew captures the relevant brewer, grinder, filter, water, and batch context; unknowns remain visible assumptions.
- Recipe shows the assumed equipment beside the plan.
- An incompatible technique is never rendered as the plan. It may appear as a future suggestion: “Try this if you add a Hario Switch.”

## 3. Recommendation

**Truth:** one session receives one confident, equipment-compatible, science-gated plan.

- Recipe leads with judgement → strategy → expected cup → plan → per-step why → trade-off → adjustment.
- It is not a three-card comparison or a generic recipe catalogue.
- “Why this plan?” expands the strategy and evidence; it does not ask the brewer to choose between simulated alternatives.
- A later “Explore approaches” mode may exist only when the engine genuinely produces distinct, valid strategies.

## 4. Learning

**Truth:** reflection produces a scoped learning record — coffee, equipment, or preference — and says when it changes future advice.

- Reflection captures observed cup and notes; Diagnosis returns the smallest useful adjustment.
- Until durable M4 storage exists, the UI calls this a session adjustment, not saved history.
- Community and Library surface durable history only after it is actually persisted.
- **Same coffee:** a debriefed cup on the same confirmed brewer, grinder and hot/iced format sets the next plan's starting point, with one change to try.
- **Similar coffee (approved by Joseph, 2026-12):** a lesson may transfer only when process, roast level, brewer and grinder all match and that cup was good. It adjusts the new plan, never copies the old recipe, and names the brew it came from. The brewer can always start fresh.
- **One grind instruction:** when a past cup and bag age both move the grind, the plan shows only the combined move. In diagnosis, the words a brewer writes outrank the sliders.
- **No perfect recipe (Joseph, 2026-12).** The app never locks a recipe or calls one finished. A good cup is a starting point with one optional idea. Debriefs save by themselves. A slider counts only once moved, and with no fault or rating the coach asks instead of guessing.
- **Drain time is evidence.** The timer runs until the brewer taps Stop (Pressed on an AeroPress). That time is judged only against a plan that states a window.
- **Bag age:** a saved roast date keeps roast age current. After day 21 the plan runs slightly hotter (not for dark roasts) and one grind step finer. The size of that nudge is a judgement drawn from the model's "a touch hotter, a touch finer".
- **Café cup:** strength, water temperature and pour rhythm may carry over. Grinder settings and timing never do, and the science gate still applies.
- **Iced (Joseph, 2026-12):** every iced plan gets its ice from a heat balance, and its hot water is set so that coffee plus meltwater keeps the plan's strength. Iced library recipes are checked against the same balance. The assumptions sit in `Platform/packages/recipe/iced.ts`.
- **The plan follows the cup (Joseph, 2026-12):** the cup asked for sets the plan's ratio and, for acidity, one grind step. The plan and the advice read the same table, `Platform/packages/recipe/cup-target.ts`. Water temperature follows roast and bag age, never the cup. A café cup, a past lesson or a reported fault still comes first.
- **The cup leads (Joseph, 2026-12):** among recipes that fit the coffee and brewer, how well each suits the coffee (process, roast, country, tasting notes) counts most, then the cup asked for and evidence quality, equally. Each recipe shows what its source says is in the cup.
- **Recipes shape the pours (Joseph, 2026-12-27):** the first of the three recipes on show that was made for the brewer, and suits the coffee at least half way, sets the plan's pour pattern, valve moves and stated times. Dose, water, ratio, temperature and grind stay with the engine. Blooms stay at 2 to 3 times the dose. The plan finishes when the recipe says it does, plus only the seconds any extra water takes to pour; a recipe with no stated finish, one that cannot be met at 5 g/s, or a hot one under 2:00 is not used. Café-cup plans, which carry no finish time, drain in proportion to their last pour (100 g in 50 to 80 s) and sit pours closer together when there are more of them. When no recipe qualifies, the plan uses its standard pours and says so; it never says "inspired by" without using the recipe.
- **A new coffee starts clean:** values the page read from one coffee are cleared when another is typed. The brewer's own choices stay.
- **Brew rescue:** one move, using only the brewer in hand and the water left to pour.

### Taste Guide (approved by Joseph, 2026-12)

- A tasting reference for working baristas. It never reads or changes the session, the plan or saved history, and is not evidence for a recommendation.
- Causes are clues, not certainties: "strong clue", "possible" or "rule out first".
- Café picks are Joseph's alone. Countries without one say so. Blends are not tracked.

## 5. Decision Intelligence (Brew Helper 2.0)

> Merged on 2026-10-05 from `Intelligence/Decision-Intelligence-Contract.md`. This is the controlling product contract: where it conflicts with §1–4, this section wins.

### Purpose

Brew Helper explains the next best brewing decision and why it is the best decision. It is not a recipe database, chatbot, or recipe recommender.

Recipes, research, competition routines, expert observations, and saved user brews are evidence. They must never be presented as the product or copied as a recommendation.

### Mandatory reasoning loop

1. Observe the bean, recipe, water, equipment, environment, user goal, and relevant saved brews.
2. Diagnose the current extraction problem before proposing a change.
3. Generate the single highest-value decision, with purpose and mechanism.
4. Predict sensory impact, trade-offs, confidence, and uncertainty.
5. Learn relationships between coffee characteristics, decisions, and outcomes. Do not memorise recipes as instructions.

### Decision record

Every recommendation is assembled from decision evidence with: decision, purpose, mechanism, sensory impact, scientific support, competition support, recipe support, contradictory evidence, confidence, applicable coffee types, and trade-offs.

### Required reasoning surfaces

- Counterfactuals: predict the qualitative effect of dose, grind, temperature, bloom, agitation, pour structure, bypass, water chemistry, and drawdown, including mechanism.
- Brew replay: reconstruct likely extraction events after a brew and identify the highest-leverage correction.
- Evidence hierarchy: science → repeated competition observations → independent recipes → experienced brewers → user history. Surface material conflict.
- User-facing output: answer only What should I change? Why? What result should I expect? Everything else is expandable.

### Guardrail

No dashboard-facing change may be made without Joseph's explicit approval. This section supersedes conflicting internal Brew Helper architecture language and §1–4 above where they conflict.

## Design consequence

The dashboard is a guided coaching session: **log → understand → choose intent → receive one plan → brew → reflect → improve.** Each section is designed around the artifact it owns and hands forward; no card implies a capability the engine cannot provide.
