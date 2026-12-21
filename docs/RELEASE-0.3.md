# Umbral 0.3 RC — narrative and interaction
Scope: no expanded plot or new artwork. Existing licensed content is presented with state-dependent dialogue, descriptions and outcomes. See NOTICE and PLAN-0.3.

| Phase | Local validation | Browser coverage |
| --- | --- | --- |
| 01 | 168 tests + build; arrival and discovery projections | existing rescue routes, clock, danger, persistence |
| 02 | 169 tests + build; motivation persists | existing rescue paths and character creation |
| 03 | 171 tests + build; Rusal and Jhel conditional replies | existing rescue paths; new restoration route in final phase |
| 04 | 173 tests + build; investigation questions and evidence-gated affordances | existing rescue paths, diary |
| 05 | 175 tests + build; natural language and target selection | existing routes, new hybrid smoke in final phase |
| 06 | Full check; new partial/complete ending assertions and seeded restoration route | new immersion-smoke: 390/1440, no network, purpose, journal, sensory parser, inline interactions, blind tool choice, creature, Rusal revisit, partial ending, reload |

All phases preserve the same Cairn-derived rules and seed semantics. CI includes six equivalent full rescue paths and both death settings; one production merge only after final CI. The release-smoke now checks saved clock and outcome after each action so it fails at the actual divergence rather than timing out downstream.

## Limits
Automated playthroughs demonstrate behavior, not human emotional attachment. The local Chromium executable is unavailable in this session; the GitHub CI runner executes browser suites. No physical-device or blind human tests were conducted. Story depth still depends on supplied authored campaign content; this release does not invent histories or introduce new plot content.
