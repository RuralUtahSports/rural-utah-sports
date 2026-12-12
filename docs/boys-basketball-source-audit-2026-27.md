# Boys basketball schedule and region reconciliation (2026–27)

This is the boys-only **read-only** preflight to run from the existing RUS game-day check, before prediction verification and again after official finals. It never changes spreadsheets, rankings, archives, public data, or schedules itself. Don't add another writer or a separate cron for it.

```sh
node scripts/audit_boys_basketball_sources_2026_27.mjs --self-test
RUS_BOYS_SCOREBOARD_URL='<public Apps Script endpoint ending /exec?api=scoreboard>' \
  node scripts/audit_boys_basketball_sources_2026_27.mjs YYYY-MM-DD
```

Exit 0 means the chosen source and production snapshot matched under the contract; exit 2 emits review candidates and does **not** authorize a mutation; exit 1 means source, parse, or production feed was unavailable or out of season. Each endpoint has three bounded fetch attempts. A stale/invalid/failing input must not be mistaken for an empty slate. Same-day tournament slots or disagreement in team orientation must not be automatically dropped or flipped; consult current exact MaxPreps varsity game and the teams’ schedules/sanctioned event. If no matching result, time, or venue is independently verified, keep the item pending and don't generate a retrospective prediction.

## Review and write-back

- The UHSAA scoreboard is a useful cross-reference but cites MaxPreps as its source; matching the same listing there is not independent evidence when conflicts exist. Check the exact game, school/event schedule, or Deseret/other reporting as appropriate. TBA, non-varsity, ties/partial scores, duplicates, and conflicting fixture IDs are quarantined.
- Use ISO date and unordered normalized team pair as the lookup key; still preserve verified home and away orientation on writes. Don't confuse duplicate postings or reversed schedule display with a new game. Do not replace a completed result from a partial or blank source.
- For approved verified spreadsheet adjustments, write only the designated data cells in linked, spare WEEK rows; verify the V2 Game Log formula covers those row numbers before a write. Preserve score blanks for future games, original locked predictions, statuses/formulas, and history. Read back exact written values and derived V2 rows; confirm public feed after recalculation, and report unavailable or mismatched readback as a failure even if a write returned success.
- `basketball/boys-region-games.json` is an evidence ledger for the website. A game belongs in a verified region record only when the direct contest/school source marks it as conference, both programs are in the same official boys region, and no approved tournament/non-region evidence conflicts. Assign the key `YYYY-MM-DD|TEAM A|TEAM B` (sorted production names); include `regionGame`, `region`, `type`, and evidence URL. Set explicit false (not unknown) only with non-region/tournament evidence. Do not infer region from two schools sharing a region. Neutral sites belong in `venues` with exact game key, venue, and source; a designated home team in a neutral event is not home-court evidence.
- Maintain the ledger in the existing game-day follow-up, not a second production job. Recheck newly final, same-region candidate keys printed as `unprovenLeagueFlags`; append corroborated classifications only, don't rewrite verified records absent documented corrections. The site should label any remaining incomplete coverage provisional; dates not checked aren't certified by the prior snapshot. Compare matched region standings by counting each completed verified fixture once, assigning one W and one L; compare score totals where official finals agree.

## Dec. 12 incident

The existing WEEK source originated as a November schedule snapshot and lacked late tournament fixtures. The repository's static schedule refresh isn't the Sheets-backed production writer. Its same-team/day collision filters also deliberately hold fixtures less than five hours apart; that is a reason to investigate multi-game tournament days, not proof a tournament slot did not occur. The old repository refresh report checked Oct. 16 and contains no December 12 placement audit. The two newly verified Moqui Classic finals flow from WEEK 4 through V2 Game Log to the public API; unconfirmed scoreless or conflicting bracket slots are not represented as completed games.
