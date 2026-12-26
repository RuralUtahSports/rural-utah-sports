# Boys basketball V5 rankings

The page reads boys-v5.json alongside the scoreboard on each successful refresh. A versioned boysV5 object in the scoreboard response can also supply the rankings. The scoreboard continues to provide V4 projections, simulator inputs, records and archived history. Girls data stays separate.

## Release format

The release date is the Mountain date when the rankings were read. It does not certify that every score was reported. Each row contains team name, state rank, classification, wins, losses, V5 rating and class rank. The source is Power Rankings V5, rows 5 through 150, columns D, B, E, G, H, I and J. Column Q compares models and must never be used as weekly movement.

## Refreshing the release

Until a publisher is connected, export the complete Power Rankings V5 tab as CSV and run from the repository root.

```sh
python scripts/export-boys-v5.py < "$CSV_PATH" > basketball/boys-v5.json.tmp &&
mv basketball/boys-v5.json.tmp basketball/boys-v5.json
```

Review the changed JSON and publish it with the site. Keep the CSV and spreadsheet ID out of Git. The exporter preserves previous release ranks for same-model seven-day comparisons. Earlier V4 history remains explicitly labeled. The browser retains the last validated release in memory on errors, with an embedded Dec 26 release for cold starts. Compare the displayed date with the intended release before publishing.

## Checks

Run python scripts/test-boys-v5.py with Playwright and Chromium installed. The test uses the page's stored scoreboard as an isolated response. It checks all rows, six classifications, search, Juab, the home preview and simulator, including invalid and offline responses. It does not certify live Google data or deploy the site.
