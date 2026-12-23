# Vietnamese and French

The public selector uses native language names. Browser settings apply on a first visit, and a manual selection is saved. Explicit language links and the static editions take precedence on arrival. A shared link never overwrites the saved language on its own.

The JSON sources in this directory use the English text as a key and store Vietnamese followed by French. Keep named and numbered placeholders intact. The shared file includes short labels and the compact interface overrides in `ui.json`. The remaining text is grouped by page family. Update the sources and build the generated files under `locales/`.

```
node scripts/build-language-packs.cjs
node generate_seo_pages.cjs
node scripts/generate-language-pages.cjs
node validate_site.cjs
```

Use `node scripts/preview-languages.cjs` for a loopback preview on port 4187. Try [Tiếng Việt](http://127.0.0.1:4187/vi/) and [Français](http://127.0.0.1:4187/fr/). Other pages accept `?lang=vi` and `?lang=fr`.

With the project's Chrome and Playwright dependencies, run the browser checks below in PowerShell. The extended scan checks 43 main routes plus 11 observation and flight pages and two additional map views. The edition test covers static documents and cross-language navigation. The interaction tests exercise the sandbox, star clusters, homepage, gallery and compact toolbar. Set `CAPTURE_DIR` to an existing directory for local screenshots.

```powershell
node scripts/check-editions.cjs
node scripts/check-language-pilot.cjs
node scripts/check-compact-explorer.cjs
node scripts/check-latin.cjs
$env:EXTENDED='1'
node scripts/check-latin.cjs
```
