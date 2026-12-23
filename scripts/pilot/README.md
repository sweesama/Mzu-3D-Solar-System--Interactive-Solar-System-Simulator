# Vietnamese and French preview

Use `node scripts/preview-languages.cjs` from the project root and open [Vietnamese](http://127.0.0.1:4187/?lang=vi) or [French](http://127.0.0.1:4187/?lang=fr). Stop the local process with Ctrl+C. Only the explorer (including the deep sky gallery), gravity sandbox and star cluster pages load the pilot bundle. Links outside these pages use the public language set. This preview has no separate indexable edition.

Each JSON file maps a normalized English source to a Vietnamese and a French translation, in that order. Keep numbered placeholders intact. `format.js` covers runtime messages. `ui.json` contains shared wording and deliberate compact UI overrides. The server loads files in sorted order so the latter takes precedence. Restart after editing translations.

Run `node scripts/check-language-pilot.cjs` with the project's browser dependencies to check detection, explicit and stored choices, a temporary override, language changes, the launch experiment, the share card, the gallery, travel to the sandbox and the four-language production menu. Set `CAPTURE_DIR` to an existing folder for screenshots. Local analytics stay disabled.

Before general release, check each remaining article, expedition, lesson, calendar, live calculation, flight and accessibility label in both languages. Review technical wording and compact labels in context. Keep dates, localization of numbers, alternate URLs, the sitemap and structured metadata aligned with any future static editions. The current test covers selected routes and viewport sizes. It does not measure full-site translation coverage.
