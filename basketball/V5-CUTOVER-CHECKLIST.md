# Boys basketball V5 site cutover — staging checklist

Status: **NOT READY TO MERGE**. This document is preparation only, not a deployed feed switch.

## Verified sources
- Boys Google workbook: `Power Rankings V5` exists and has calculated rows. Header at row 4; state rank col B, team D, class E, GP F, W G, L H, V5 rating I, class rank J, V4 rating P, V4 state rank Q, delta R.
- Boys V5 weighting: Utah 100%; out-of-state 75/50/25% depending on evidence; unrated games in records only.
- V5 sheet explicitly says **predictions use V4**.
- Girls workbook has `Power Rankings V4`, not a verified V5 tab.
- `basketball/index.html` is a large generated/static HTML file with embedded ranking values and many V4 labels. Do not globally replace "V4": girls and predictions must remain V4.

## Required code changes before merge
1. Identify the canonical build pipeline/source that produces `basketball/index.html`. Do not edit generated HTML in isolation if the build would overwrite it.
2. Add a **read-only** boys V5 feed export from the authoritative workbook; expose version, generated timestamp, complete team coverage, and stable team keys. Never put private spreadsheet credentials or writable endpoints in client code.
3. Replace boys statewide and class ranking inputs with the V5 feed; update team details, movement/trends and home preview to use the same versioned dataset. Keep boys records and standings unchanged.
4. Scope label changes to **boys rankings** only; leave girls V4, predictions, simulator, archived picks and rating formulas unchanged.
5. Implement fail-closed validation: duplicate/missing teams, nonnumeric ratings, invalid ranks, stale timestamps, incomplete classes or feed errors must block publication rather than silently show V4 as V5.
6. Test desktop/mobile, team deep links, class filters, search, trend arrows, rank consistency, cache refresh and page reload.

## Release gate
- [ ] Feed export implemented and read back
- [ ] All eligible boys teams covered, unique stable keys, six classes verified
- [ ] Top teams cross-check workbook (snapshot at test time)
- [ ] All boys V5 UI surfaces consistent
- [ ] Girls and predictions verified unchanged
- [ ] CI/site tests pass and manual mobile smoke test
- [ ] Explicit approval to merge/deploy

No production data, formulas, or live site are changed by this preparation document.
