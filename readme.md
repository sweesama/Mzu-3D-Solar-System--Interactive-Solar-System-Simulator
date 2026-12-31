# Mzu 3D Solar System

A free, browser-based 3D Solar System visualization built with Three.js.

- Live site: https://www.3dsolarsystem.net/
- Repository: https://github.com/sweesama/Mzu-3D-Solar-System--Interactive-Solar-System-Simulator

## Product scope

The project is an artistic educational visualization. It lets visitors rotate and zoom a 3D scene, select celestial objects, view basic reference data, follow a planet tour, share focused links, save a canvas snapshot, and copy an embed snippet.

The initial view compresses sizes, distances and time. Calendar uses the existing browser-side [JPL approximate planetary elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html) for the eight planets in J2000 ecliptic coordinates. Earth represents the Earth-Moon barycentre. Other bodies, the spin phase and parts of the scenery remain illustrative. Use a precision ephemeris for observation planning.

### Explorer controls

- Select a target to show Overview (O), Previous target and Unfollow. Closing the card leaves tracking active. Numbered rocks in the asteroid belt are deterministic generated examples. Links still work when the target lies outside the lower-quality mesh budget.
- Open Calendar or use `/?date=now`. Select a UTC date from years 1–3000, scrub within a year, or run forward and backward. Sharing captures an instant, for example `/?focus=Mars&date=2026-11-11T00:00:00Z`. Calendar temporarily pauses the illustrative clock. Exit Calendar restores it. Use Real distances or True scale to compare scene distances with the distance tools.
- The distance table and individual planet readouts can open today’s model with `/?focus=Mars&date=now`. In Calendar mode the seven other planets show their approximate distance from Earth on the object card. Both pages use the same orbital calculation and rounding, independent of the visual scale. The Moon and Pluto have separate distance estimates and illustrative 3D orbits.
- The short voyage visits Earth, Mars, the asteroid belt, Jupiter and Saturn. The full route covers all eight planets and the belt. Same-tab expeditions pause the voyage. Going back restores the station, playback rate and guide, with the recording position when the browser can seek. The route distance sums the approximate straight segments at departure. The countdown tracks playback time. Speech uses the browser's available voices on request. Captions are always visible.
- `experiments.html` contains gravity, light travel, solar mass, eclipse, season and volume models. `passport.html` shows local progress across eight expeditions and offers souvenir postcards.
- `today.html` groups Moon phases and planet distances with the 2026–2028 event calendar. Eclipse dates follow the [NASA solar](https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html) and [lunar](https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html) catalogs. Opposition dates use daily samples near maximum geocentric elongation. Links open a noon UTC snapshot. Visibility depends on location.
- `cosmic-journey.html` uses approximate distances and a logarithmic scale from Earth to Andromeda. Deep links select a stop with `?stop=proxima`.
- `orbit-progress.js` tracks activities in this browser. `orbit-missions.js` defines a 17-day rotation by local date. The passport combines activity records and existing field notes into nine badges. Sharing a sandbox system sends its snapshot in the link. Its optional name stays in the URL fragment.
- Sandbox motion remains planar in the optional tilted view. Browser saves and discovery progress are device and browser specific. Storage may be unavailable in private or restricted contexts.
- `site-language.js` checks the link’s `?lang=en|zh|pt|es|vi|fr`, then the linked static edition if present, then an explicit saved choice, then browser preferences in order. The picker supports English, Simplified Chinese, Brazilian Portuguese, Spanish, Vietnamese and French. Unmatched preferences fall back to English. Only an explicit switch saves a choice.
- `site-language.js` loads only the requested language pack for the current page family. Vietnamese and French have separate files. Portuguese and Spanish share a dictionary on pages that need it. The explorer also includes a small search index so names in all languages remain searchable. Follow the [Vietnamese and French build instructions](scripts/pilot/README.md) when updating translated text. Keep new labels, descriptions, dynamic messages and accessibility attributes in sync with the source. The switcher restores the original text when changing language and ignores code and elements with `translate="no"`.

### Maintenance

Serve the project root with the local `vendor/` directory, including the Draco decoder. Critical Three.js scripts and Tween.js no longer require an external CDN. See [dependency versions and licenses](vendor/README.md). Optional music and external links may need Internet access.

Edit `index.html` and `generate_seo_pages.cjs` together. Run `node generate_seo_pages.cjs` after template changes, then `node validate_site.cjs`. The checks include model calculations, public script paths, generated pages, repeatable belt IDs, six science experiments and a reference sample from [JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html). These tests run locally without API calls.

For browser acceptance, install `playwright-core` in your development environment and make Chrome available. Set `BROWSER_CHANNEL=chromium` for Playwright Chromium. Each script starts a temporary server bound to 127.0.0.1 and an isolated, headless browser. Run them one at a time, especially with software rendering.

```bash
node scripts/check-startup.cjs
node scripts/check-picking.cjs
node scripts/check-mobile.cjs
node scripts/check-today.cjs
node scripts/check-cosmic.cjs
node scripts/check-missions.cjs
node scripts/check-sandbox-share-card.cjs
node scripts/check-explorer.cjs
node scripts/check-expeditions.cjs
node scripts/check-sandbox.cjs
node scripts/check-languages.cjs
node scripts/check-latin.cjs
node scripts/check-planet-languages.cjs
node scripts/check-surfaces.cjs
```

Use `WEBKIT_BIN` to point the mobile and mission checks at a matching Playwright WebKit executable. The separate `node scripts/check-production.cjs '/?quality=low' '/today.html'` check requests the live site with third-party traffic blocked. Timing includes the test machine and network. Rebuild the compact overview maps with `node scripts/build-overview.cjs` after changing source textures.

### Quality gate

Run `node scripts/check-quality-gate.cjs` before opening a pull request. The default gate uses only Node.js built-ins and checks JavaScript syntax, internal HTML/CSS references, literal model and texture paths, generated SEO pages, language-pack parity, scientific data assertions, and the weak-network starter preview manifest. It never writes generated assets.

The starter preview is derived from the checked-in overview maps. After intentionally changing one of those maps, rebuild it with `node scripts/build-overview.cjs --starter`, review both `textures/system-starter.webp` and `textures/system-starter.manifest.json`, then rerun the gate. A stale source map fails the gate instead of silently serving an old preview.

For the optional desktop and mobile WebGL checks, install Playwright outside the repository and set `NODE_PATH`, then run `BROWSER_CHANNEL=chromium node scripts/check-quality-gate.cjs --browser-only`. These checks cover startup budgets, mobile rendering and detail release, touch/background recovery, shader comparison, and weak-link recovery. The repository itself has no npm runtime dependency.

The expedition test exposes a movement hook only in the in-memory copy sent to its test browser. It steers along route directions using the normal physics step and scene obstacles, presses the discovery controls, checks local journal entries and event counts, and downloads all eight postcards. It does not prefill the journal. These tests do not measure performance on physical phones or receipt of analytics by GA4.

### Field performance

The browser sends `solar_web_vital` through the existing GA4 tag. Split by `metric` and `rating`. CLS is in thousandths, while INP and LCP are in milliseconds. The foreground `solar_scene_ready` event measures navigation through the first Three.js render submission. It uses `load_ms` and marks interrupted starts separately. A good startup is at most 3 seconds, a poor one exceeds 8 seconds. These are site-specific targets.

On the production domain, 25% of document loads are eligible for `solar_runtime`. Each continuously rendering scene type can emit one sample. The scale iframe reuses the host. The monitor counts the first 10 seconds of eligible frame intervals. A page leaving or becoming hidden can flush after 2 seconds. Pauses break the timing chain. Gaps longer than 2.5 seconds are excluded as possible suspensions. Camera draws use animation timestamps, so the result measures application pacing and does not certify physical display refresh.

- Group by `scene_kind`, `quality` (initial, or unknown), device category and `rating`. Use the page path for individual expeditions. Separate `sandbox_2d` from `sandbox_3d`.
- `measured_fps` is interval count divided by eligible seconds. `slow_pct` is the percentage of intervals over 50 ms. For either GA4 custom metric, filter to `solar_runtime` and divide the sum by the event count. A sample is one observation, regardless of duration. The existing auto-adjustment event also contains FPS, so an event filter matters.
- A poor sample has fewer than 25 fps, at least 10% slow intervals, or a gap of 500 ms or more. A good sample has at least 50 fps, fewer than 2% slow intervals and no gap of 200 ms or more. Other samples need improvement. Treat small segments and the initial window as directional.
- No independent animation loop, device fingerprint, per-frame storage or new analytics destination. Do Not Track, Global Privacy Control and the GA disable flag suppress installation. Runtime samples use the canonical path without query, hash or referrer.

Run `node scripts/check-rum.cjs`, `node scripts/check-web-vitals.cjs` and `node scripts/check-rum-browser.cjs` before changing the monitor. The browser test routes production URLs to the local checkout, forces sample inclusion and stubs Google Tag. Do not send fabricated visits to the live property.

## Run locally

Serve the repository through a local HTTP server; opening the HTML files directly may prevent browser workers or assets from loading correctly.

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`.

## Useful URLs

- Focus a supported object: `/?focus=Earth`
- Use a lightweight embedded interface: `/?focus=Earth&embed=1`
- Let the site choose a profile and adapt after sustained low frame rates: `/?quality=auto`
- Force the balanced profile: `/?quality=balanced`
- Force reduced detail: `/?quality=low`
- Force full detail on a capable device: `/?quality=high`

The visible quality selector stores the visitor's preference locally. Auto mode uses available memory, CPU, viewport, pixel-density, and data-saving signals without treating every phone as low-end. It can reduce render resolution and procedural asteroid load if measured performance remains poor.

### Camera focus behavior

- Links, navigation and canvas selections all use the same camera flight. A planet page uses its default target unless the URL specifies a valid `?focus=` target.
- Up to 1024 CSS pixels wide, the guide opens from the bottom. The camera fits the available space above a detail card in portrait or to its left in landscape. Use the guide button or swipe up on it to open the drawer. Swipe down on its handle to close it.
- Before the first `animate()` frame, orbital positions have not been written yet, so initial focus runs `updateOrbitalPosition()` once over all bodies to place them before computing the camera destination.
- Flights follow the live position of a moving target. The usual distance is 2.5 times its world radius. The Sun and some ring systems use wider framing.
- Canvas clicks ignore orbit guide lines, ignore a planet's invisible click-helper sphere when the camera is inside it, and pick the candidate the ray passes closest to relative to its size. Moons also carry small click-helper spheres (capped at 35% of their orbit radius), so they can be clicked reliably even inside a planet's own helper zone. Belt particles are only a fallback when nothing else was aimed at.

## Generate planet pages

The eight planet pages are generated from `index.html` and factual page data:

```bash
node generate_seo_pages.cjs
```

Validate public output after generation:

```bash
node validate_site.cjs
node --check main.js
```

Never hand-edit `mercury.html` … `neptune.html`: change `index.html` or the data in `generate_seo_pages.cjs` (intro, quick facts, featured expedition card) and regenerate.

## Expedition About articles

- Each expedition page includes English and Simplified Chinese versions of its About article. The Portuguese, Spanish, Vietnamese and French versions use the English markup and translated text from the expedition locale file. The arrival card uses the same language preference.
- Search engines read both versions in the HTML, so the English text stays crawlable. Keep the two versions in step when facts change, since they are written by hand, not generated.

## Shared expedition modules

- `expedition-dust.js` (`ExpeditionDust.create`) holds the footstep and landing dust used by the Moon, Mars, Venus and Mercury expeditions. Each page passes in its own colour, opacity, gravity, terrain sampler and optional wind `drift`; the spawning, arc, ground contact, fading and disposal logic lives once. Load it before the engine script.
- `expedition-look.js` (`ExpeditionLook.applyDrag`) is the drag-to-look maths used by all eight expeditions: sensitivity, yaw wrap-around and pitch limits in one place. It is a pure function, so `node` can check it against the old formula (the maximum difference was 0).
- **Moon sun and horizon:** The Sun is a bright (4x) basic sphere, so the existing bloom pass makes its glow. The Moon no longer uses the screen-space lens flare (its halo ring read as a pasted sticker). The horizon glow is a vertically oriented plane with vertex-colour falloff, not a canvas texture.

## What the explorer depicts

- The default Sun is a false-colour 304 Å illustration inspired by [SDO](https://science.nasa.gov/photojournal/comparing-wavelengths/). Its card can switch to visible light. Both views are procedural. The overview keeps the full brightness of the Milky Way and only dims it near a large, unobstructed solar disk. Planetary irradiance varies with inverse squared distance in AU. The display compresses contrast and adapts exposure in close-ups. Cloud patterns, surface longitudes, shadows and the compressed belts are illustrative.
- Calendar positions use the J2000 ecliptic frame. Earth’s pole includes approximate mean precession, consistent with the sky planner. The other major planets use approximate fixed pole directions. The lunar orbit uses [JPL mean elements](https://ssd.jpl.nasa.gov/sats/elem/) at J2000. Satellite phases do not follow the calendar. Use the separate phase calculator for a dated lunar phase.
- The giant planets use [NAIF radii](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc). Main ring extents follow [PDS tables](https://pds-rings.seti.org/). Haumea uses an [occultation-based shape and narrow ring](https://www.nature.com/articles/nature24051). Uranus and Neptune open in close-up. Their shared colour control switches between the original enhanced texture and approximate natural colours. Display choices last until reload. The natural colours are informed by [Irwin et al.](https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0).
- Expand a target’s telescope image to load the observation on demand. Both the card and the enlarged view include the source and usage terms. The nine Hubble, Webb and ESO images have [CC BY 4.0 credits](textures/observations/credits.md). The Crab and Cassiopeia A images have separate [Chandra usage terms](https://chandra.si.edu/photo/image_use.html).

Run `node scripts/check-orbit-solver.cjs`, `node scripts/check-observation-photos.cjs` and `node scripts/check-expedition-facts.cjs` for numerical and source checks. Run `node scripts/check-realism.cjs` with the browser setup above to verify projected geometry, illumination, the Sun switch and the observation viewer.

## Continuous cosmic scale

Open [the journey](https://www.3dsolarsystem.net/cosmic-journey.html?view=zoom&from=gallery) from the home page, deep-sky gallery, Nearby Stars, Milky Way or Local Group. The default `cosmic-journey.html` page still includes the distance guide and passport activity. Both modes share a camera. Use the wheel, pinch or scrubber to zoom and drag to turn. Left and right arrows visit adjacent stops, Home and End go to the endpoints, Space toggles playback and Escape opens the distance guide. The info button explains the scale and credits.

- `zoom-atlas.js` uses orthographic projection of heliocentric Galactic coordinates in AU. Camera span changes exponentially between each pair of stops. The scale bar measures projected length. The guide shows rounded object distances, with distance from the Sun used for Neptune and the heliopause.
- `zoom-orbits.js` uses approximate JPL planetary elements and a simplified lunar orbit at a fixed Julian date. The Sun, Kuiper belt, heliopause and hypothetical Oort cloud are illustrated. Body sizes have a minimum on screen. Lighting is illustrative.
- `zoom-surfaces.js` caches hemispheres and image markers. Background BSC5 directions fade out as stars with known distances appear. Read the [HYG sample notes](textures/zoom-stars.md) for selection, rebuild and licence details. Star density reflects catalogue selection. The Milky Way uses the Gaia-based illustration from the galaxy map. The other galaxies use Earth-view imagery. At large scales the galaxy symbols are enlarged.
- `view=zoom` opens full view. Use `stop=earth|moon|sun|neptune|heliopause|proxima|center|andromeda|triangulum` or `progress=0..1`. The [M33 route](https://www.3dsolarsystem.net/cosmic-journey.html?view=zoom&stop=triangulum&from=gallery) uses Triangulum as the eighth stop. The default route ends at M31. Pausing preserves the frame, orientation, date and marker visibility in the URL. A direct link to the last stop does not earn a passport stamp.
- Run `node scripts/check-zoom-orbits.cjs`, `node scripts/check-continuous-zoom.cjs` and `node scripts/check-cosmic.cjs`. Browser checks use the project's Playwright setup.

## Deep space

[Deep space in 3D](deep-space.html) links seven flights and their sources. Start at `star-cluster.html?target=Hyades` or `star-cluster.html?target=Pleiades` for the two Gaia DR3 views. For selection, uncertainties, reproduction and the non-commercial data licence, see [cluster credits](models/clusters/credits.md). A shared link carries the target and viewing parameters. Use `node scripts/check-star-cluster.cjs` and `node scripts/check-deep-route.cjs` to verify selections, navigation and sharing. Rebuild the preview card with `node scripts/build-deep-card.cjs`.

Open `/?deep=1` or select **Deep space** from the explorer. Eighteen targets have telescope images and clickable star-map markers. Six cards open interactive scenes for three star-forming regions, two supernova remnants and one planetary nebula. The gallery loads WebP previews on demand. Maps also reuse selected thumbnails as markers. Run `node scripts/build-deep-sky-previews.cjs` after changing a source plate and `node scripts/check-deep-sky.cjs` to test the gallery, languages, map and deferred loading.

### Local Group

Open [the Local Group](https://www.3dsolarsystem.net/local-group.html?from=gallery) from Deep space, the Milky Way or the corresponding sky targets. Set `target` to `AndromedaGalaxy`, `TriangulumGalaxy`, `LMC`, `SMC` or `pair` to choose a route. Drag to turn the orthographic 3D map and use a pinch or the wheel for zoom. The gold segment joins the endpoints of the selected route. The dashed verticals project the markers onto the Galactic plane. The grid spacing changes from 500,000 light-years to 50,000 light-years on the Magellanic routes.

The five centres use `sky-catalog.js` distances and positions. The projection first rotates ICRS coordinates to the same axes as Nearby stars, then moves the origin from the Sun to the Galactic centre, 26,670 light-years along +X. The resulting galaxy-to-galaxy separations are approximate, especially for the Clouds, which have considerable depth and no unique centre. The flight time is compressed and no motion of the centres is assumed. The enlarged, camera-facing icons use [observations](textures/observations/credits.md) and the [ESA/Gaia illustration](textures/galactic-center/credits.md). Their apparent size and orientation do not encode physical extent or inclination.

For [Triangulum (M33)](https://www.3dsolarsystem.net/local-group.html?target=TriangulumGalaxy&from=gallery) the catalogue uses [SIMBAD ICRS coordinates](https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=M33) and a distance of [840 ± 11 kpc from Cepheids](https://arxiv.org/abs/2304.00037), rounded to 2.74 million light-years. The route starts at the centre of the Milky Way, so its length is about 2.76 million light-years. In the ESO image, select the NGC 604 marker to open the Webb near-infrared image. The fields have different orientations and scales.

Each destination has a wide-field image and a more detailed field. The different observations use separate zoom and pan settings. Run `node scripts/check-local-group.cjs` to compare the distances against an independent spherical calculation and exercise map controls, photos, navigation and failure recovery.

### Milky Way

Open [the Milky Way map](https://www.3dsolarsystem.net/nearby-stars.html?view=galaxy&from=gallery) from Deep space or from Nearby stars. The scale switch preserves the local camera and pauses any stellar journey. Use `stop=sun` for the projected nebulae, `stop=edge` for the side view, or `stop=center&band=chandra` for the X-ray field. A nebula's catalogue ID in `stop` restores its selected marker after a visit.

The face-on and edge-on views are separate ESA/Gaia illustrations. The top-down map spans approximately 40 kpc according to the distance circles in the labelled plate. The solar radius uses [GRAVITY's 2019 measurement](https://arxiv.org/abs/1904.05721), rounded to 26,670 light-years. Catalogue right ascension, declination and distance use the same Galactic rotation as Nearby stars. In this north-pole view, +X points up towards the centre from the Sun and +Y points left. The overlay omits height above the plane. The animated journey compresses time and shows projected distances only.

The telescope viewer keeps the same zoom and centre when switching between the Hubble, Spitzer and Chandra panoramas. The composite and Hubble core use separate fields. See [image sources and credits](textures/galactic-center/credits.md). To regenerate the optional detail level, run `node scripts/build-galaxy-map.cjs path/to/original.jpg` with the full 5000 × 5000 unlabelled ESA JPEG. Run `node scripts/check-galaxy.cjs` for browser coverage of the map, telescope views, languages, deep links and retry paths.

### Nearby stars

Open [the local stellar map](https://www.3dsolarsystem.net/nearby-stars.html?from=gallery) from Deep space, or select a nearby star in the Solar System explorer. A link such as `nearby-stars.html?lang=en&from=sky&focus=Sirius` preserves the original star on return. The new scripts, catalogue and chart styles load only on this route.

The 10, 20 and 30 light-year filters use distance from the Sun. Select a star and fly to it, then select a second destination to measure their separation. Rings are parallel to the Galactic plane and centred on the Sun. Star positions use catalogue coordinates and distances in a common Cartesian frame. A flight moves along a straight segment with compressed time. Marker size, spectral colour and the camera motion are illustrative. There is no proper-motion extrapolation. BSC5 directions and the existing Gaia background are visual references only.

The sample includes 132 catalogue entries selected from [David Nash’s HYG 4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT). The 30 light-year map combines Alpha Centauri A and B into a single marker at A. It also includes the Sun. The sample is selective and some multiple systems are represented by the primary. The generated [catalogue](nearby-catalog.js) includes translated names, a Gliese/Hipparcos selection and two revised distances. The data is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The parallax of Proxima Centauri is taken from [Gaia via SIMBAD](https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=Proxima+Centauri). Alpha Cen A and B share the orbital distance from [Akeson et al. 2021, Table 8](https://arxiv.org/abs/2104.10086).

Regenerate with `node scripts/build-nearby-catalog.cjs path/to/hygdata_v41.csv`. Run `node scripts/check-nearby-catalog.cjs` to verify cross-identifications and coordinates, then `node scripts/check-nearby-stars.cjs` for desktop, touch, language, search and flight tests.

### Pillars of Creation

[Explore M16](https://www.3dsolarsystem.net/pillars-of-creation.html?from=gallery) from the gallery, sky map or Milky Way. The first view is a Webb NIRCam photograph. MIRI loads on first selection. The slider compares the same patch of sky. Select **Orbit in 3D** to load the four-cloud model and drag to inspect it from any azimuth. Buttons 1–4 select the overview and three pillar groups. A tour visits their tips. Without WebGL 2 or gzip decompression, the two images, viewpoint controls and comparison remain available.

The model uses the base-free STScI positions mesh. A build step converts the triangular surface to a signed distance field. The renderer samples this field along each viewing ray and adds simulated gas, dust, illumination and background stars. The coordinates of the telescope pointing are measured. The model's depth and the colours of the rendered view are illustrative. See [sources and rebuild instructions](textures/observations/credits.md#pillars-of-creation).

### Ring Nebula

[Explore M57](https://www.3dsolarsystem.net/ring-nebula.html?from=gallery). The NIRCam and MIRI plates are registered to a common field. The 3D view shows why a nearly face-on annulus can hide the polar extent of the gas. Its shape follows the [Hubble interpretation of M57](https://science.nasa.gov/asset/hubble/mapping-the-ring-nebulas-structure/). The idealised gas distribution is generated by `ring-renderer.js`, with independent elliptical shell, central ellipsoid, radial filaments and faint arcs. The locations of individual knots and the colours of the simulated gas are illustrative. See the [image credits and field notes](textures/observations/credits.md#ring-nebula). Run `node scripts/check-nurseries.cjs` to test image registration and controls for all four dual-band viewers.

### Orion and the Cosmic Cliffs

Use `orion-nebula.html` to compare the [Hubble mosaic](https://esahubble.org/images/heic0601a/) with the [VISTA near-infrared view](https://www.eso.org/public/images/eso1006a/). In `cosmic-cliffs.html`, compare the [Webb NIRCam composite](https://esawebb.org/images/weic2205a/) with the [molecular hydrogen view](https://esawebb.org/images/carinanebula3/). The Cliffs in NGC 3324 have a distinct marker from the wide view of the Carina Nebula (NGC 3372).

The viewer loads one image on entry and fetches the second only when selected. A Web Worker builds an illustrative density field, and WebGL 2 renders a limited range of viewpoints through it. Depth, the surfaces of the clouds and the flight path are simulated. Photo mode and the comparison slider show the published images in a common frame, with no simulated depth. They also work without WebGL 2.

The coefficients in `nursery-viewer.js` map normalized top-left image coordinates into the second plate. They were fitted to matching stellar peaks within one pixel in the second image (1,185 for Orion, 2,620 for the Cliffs). Refit if framing changes. The fit is for visual comparison only. Run `node scripts/check-nurseries.cjs` to check alignment, gestures, languages, downloads and fallback.

### Cassiopeia A

Search for Cas A or open `/cassiopeia-a.html`. To rebuild the geometry, download the [NASA / T. Delaney GLB](https://science.nasa.gov/3d-resources/cassiopeia-a-supernova/) and run `node scripts/build-cassiopeia.cjs path/to/model.glb` from this directory. The script samples triangle area into 173,688 occupied cells, four bytes per cell. The orientation and registration are approximate. The [Chandra and Hubble composite](https://www.chandra.harvard.edu/photo/2019/firstlight/index.html) supplies the colour. X-ray credit goes to NASA/CXC/RIKEN/T. Sato et al. Optical credit goes to NASA/STScI. See the [3D study](https://chandra.harvard.edu/press/09_releases/press_010609.html) for the geometry and plumes.

The shared renderer distributes each sightline across model cells and adds an illustrative diffuse shell. The field edges fade into the star background. The observation button shows the source without those adjustments. Run `node scripts/check-crab.cjs --casa` for controls and failure paths. The reference test below covers both targets and compares only the central, bright regions.

### Crab Nebula

Search for M1, open `/?focus=CrabNebula`, or visit `/crab-nebula.html` directly. The main explorer never loads the 3D file. The preview uses [NASA’s original GLB](https://science.nasa.gov/3d-resources/crab-nebula/) by NASA / Francis J. Summers and NASA / Robert L. Hurt. The model covers the inner X-ray nebula. The wider optical and infrared filaments are outside this view.

The WebGL 2 renderer uses the native RGB values of the local [Chandra composite](https://chandra.harvard.edu/photo/2020/crab3d/more.html), credited to NASA/CXC/SAO. A worker estimates depth weights from the mesh and an illustrative disk and wind. It rounds cumulative weights so every column still sums to one after quantization. The shader looks up the measured colour along the reference sightline of each volume sample and integrates those contributions along the current camera ray. The overview uses the undisturbed field, without the extra star field or enlarged pulsar marker. Other angles add illustrative fine structure and compress overlapping highlights.

The observation button shows the original image aligned to the overview. Agreement at this angle is a calibration check. The image alone cannot determine depth or physical flux. If the image, worker or WebGL 2 is unavailable, the scene uses mesh particles with WebGL 1 or 2. Without WebGL the observation is still accessible.

[Target coordinates, field width and distance](https://chandra.harvard.edu/photo/2020/crab3d/) refer to the observation. Run `node scripts/check-crab.cjs` to exercise the preview and `node scripts/check-realism.cjs` to check its connection to the explorer. Run `node scripts/check-crab-reference.cjs` with WebGL 2 to compare the displayed colours and detail of the overview and observation at two viewport sizes.

## Speed control (main explorer)

- The **Speed** menu switches between *Artistic* (compressed, for easy viewing) and *Real* speeds at 1 hour / 1 day / 1 week / 1 month / 1 year per second. The choice is saved in `localStorage` (`mzu-time-scale`).
- Real mode uses true sidereal orbital and rotation periods from `REAL_PERIODS` in `main.js` (NASA fact sheets; tidally locked moons spin once per orbit). Bodies without table data (asteroids, comets, Kuiper objects) use Kepler's third law from their semi-major axis. Retrograde motion keeps its sign (Triton); Venus and Uranus get their backward/sideways spin from their axial tilt.
- In Real mode, planet orbits retain their full rate. Spin and satellite motion above 1.5 turns per second are progressively slowed to limit strobing.

## Scale control (main explorer)

- The **Scale** menu has four modes, saved in `localStorage` (`mzu-scale-mode`):
  - *Artistic*: the default, compressed for viewing.
  - *Real distances*: planets, dwarf planets, asteroids and comets orbit at their true semi-major axes, with 1 AU = `AU_SCENE` (40) scene units, so Neptune sits about 1,200 units out. Sizes stay enlarged.
  - *Real sizes*: the Sun, planets, dwarf planets and moons get their true relative radii, with distances still compressed.
  - *True scale*: both together. Moon orbits also switch to their real distances here (the Moon at 60 Earth radii).
- `applyScaleMode()` rescales orbit radii, orbit lines (scaled about the focus), body meshes (rings, clouds and atmospheres scale with their planet), the Sun and the Kuiper belt. Asteroids and comets keep their artistic size, or they would be invisible.
- When any real mode is on, each planet gets a fixed-size screen marker with its name (`*_marker` sprites). Clicking a marker focuses that planet, and the marker hides once you are within about 40 radii of the planet.
- The sky (real star catalogue + generated Milky Way, see "Real star sky and generated Milky Way" below) follows the camera, so they stay "at infinity" even with outer planets 1,200+ units away. In real-size modes the camera near plane shrinks with focus distance so tiny planets are not clipped.
- At true scale, `flyCameraToObject` uses the scaled mesh and adjusts the minimum orbit-control distance for close views of small bodies.

## Reference data and moon textures

Detail cards use `radiusMetric` in kilometres for comparisons with Earth. A moon's orbital semi-major axis is measured from its parent. The card shows the light time for that distance separately from sunlight travel to the parent orbit.

The overview starts with procedural moon surfaces. Visible moons at least 16 pixels across request WebP previews. A selected moon or one at least 120 pixels across can also request its full map. Low quality and Save-Data use previews only. Rebuild the checked-in previews after changing source maps with `python scripts/build_moon_previews.py` (requires Pillow). The validator checks for missing maps and stale planet HTML.

## Sandbox saves

`gravity-sandbox-state.js` stores up to 40 orbiting bodies plus the primary, including position, velocity, mass, colour, body type and view controls. Pause before sharing to compare the exact same instant. A running snapshot resumes on load unless the browser requests reduced motion. My systems holds up to 12 named snapshots with thumbnails in `mzu-gravity-systems`. It supports additive JSON imports (2 MB per file) and export. Edits are saved to `mzu-gravity-draft` after a short delay. Shared links take priority over automatic recovery. The older single slot `mzu-gravity-system` can be loaded separately and stays untouched. Legacy links can restore only the values they originally included.

The tilted view uses the same planar physics, star catalogue, galaxy shader and local maps. It loads Three.js on demand and falls back to a tilted canvas if WebGL fails. Tilt and zoom are preserved in saved snapshots and share links. A pointer press on the stage restores the flat canvas for a new launch.

`sandbox-surfaces.js` maps existing colour, mass and type fields to shared 2D and 2.5D skins. Surface radii, rings, illumination and comet tails are artistic and have no effect on forces. A small generated map handles loading or missing assets. Seven WebP maps in `textures/sandbox/` adapt [Solar System Scope](https://www.solarsystemscope.com/textures/) Sun and planet textures under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with resizing, custom colour ramps and clouds composited on the ocean map. The other four (sulfur, ice, violet and comet) use original deterministic spherical noise and crater fields from `scripts/sandbox-terrain.cjs`. Rebuild just these four with `node scripts/build-sandbox-maps.cjs --terrain-only`. See `scripts/build-sandbox-maps.cjs` for the source mapping and the original texture credits below. Rebuild with `node scripts/build-sandbox-maps.cjs` using the same browser dependencies as the checks. No external downloads are needed.

## Rendering notes (main explorer)

- **Shadows are analytic, not shadow maps.** `addEclipseShadows(material, occluders)` in `main.js` injects a shader test: from each pixel, a ray toward the Sun (world origin) is checked against up to four occluding spheres, with a soft penumbra sized by the Sun's apparent radius. Planets receive their moons' shadows, moons receive their planet's, and ring systems receive their planet's shadow. `updateEclipseShadows()` refreshes occluder positions every frame. The old point-light cube shadow map (jagged edges, six extra scene renders per frame) is disabled.
- **Stars are round.** The starfield uses a small custom `ShaderMaterial` that honours the per-star `size` attribute, clamps on-screen size (no giant squares up close), draws a soft disc via `gl_PointCoord`, and adds a gentle per-star twinkle. Kuiper-belt and comet-tail points use a shared soft-dot texture (`getSoftDotTexture()`); any new `PointsMaterial` should be given a `map`, or it will render squares.
- **The Sun** is styled after NASA SDO 304 Å imagery. The photosphere shader samples 3D noise on the sphere (no UV seam or pole pinching) with domain warping for a churning, fibrous chromosphere, bright plage regions, thin dark filaments, and limb brightening. Noise layers are kept to 2–4 octaves because stacking many full 6-octave `fbm` calls risks compile failures on some GPUs; note that `active` is a reserved GLSL word. The corona is a camera-facing plane (`sunGlowSprite`, kept by name for the occlusion logic) whose shader adds a bright inner rim, slowly outward-flowing streamers, a flickering spicule fringe at the limb, and occasional flame-like prominences.
- Planet spheres use 96×64 segments (48×48 on low quality) and moons 40×28, so silhouettes stay round when zoomed in; textures get up to 8× anisotropic filtering outside low-detail mode.

## SEO and sharing

- **Share images** live in `og/` (1200×630 JPEG): `home.jpg`, one per planet page (`og/<planet>.jpg`) and one per expedition (`og/<planet>-expedition.jpg`). Every page uses `summary_large_image` Twitter cards, `og:image:width/height/alt`, and the same URL as `image`/`screenshot` in its JSON-LD. To refresh an image, open the page at a 1200×630 viewport, enter photo mode (expeditions) or close the guide panel (planet pages), and screenshot.
- Each expedition includes a bilingual About article with quick facts, discovery sites and sources. `expedition-about.js` enables scrolling on arrival and returns to full screen on entry.
- Each planet page features its own expedition and links to the other seven. `generate_seo_pages.cjs` renders the English and Chinese guide from `articles` and `guideZh`. The English FAQ also appears in the structured data.
- **Breadcrumbs:** planet pages (Home → Planet) and expedition pages (Home → Planet → Expedition) include `BreadcrumbList` JSON-LD.
- **`llms.txt`** summarises every page with key facts for AI search engines; keep it in step with page content.
- `solar_scene_start`, `solar_scene_ready` and `solar_scene_slow` describe startup. The 15-second slow event can precede a successful load. `solar_scene_error` counts interruptions, even those that recover. Several separate interruptions may occur after a single successful start.
- Use `solar_fault_context_startup`, `solar_fault_context_runtime`, `solar_fault_webgl`, `solar_fault_render`, `solar_fault_initialization` and `solar_fault_dependency_*` to group incidents. These describe the same incidents as the error event. `solar_context_restored` requires an actual resumed frame. `solar_recovery_failed` counts visits to the fallback screen, including unavailable WebGL at startup. `solar_dependency_recovered` identifies successful script retries before startup.
- `sandbox_open` records a home shortcut click. `sandbox_home_ready` and `sandbox_home_launch` count a first rendered frame and a first launch per directly referred visit from any home link. Missing referrer information, reloads and history traversal are excluded. Compare these last two counts with each other. No URL, identifier or experiment data is attached to these events.
- For active selections, filter `solar_object_focus` by `interaction_source`. Exclude `url-focus` and `initial-page-focus` for automatic visits. `expedition_start` fires once on the first successful entry, including quick travel. `expedition_discovery` with `found_count=1` marks the first discovery in that world's journal. Localhost visits do not install GA4.
- **sitemap.xml** lists 100 public URLs (45 base pages and 55 localized editions) with `lastmod`. Update it when a page changes. The validator rejects future dates and checks the explorer and expedition share images.
- **IndexNow:** `8894b846bf144cbdb509ce481d85f7d9.txt` at the site root contains only that key. After a deploy, submit pages with `node scripts/indexnow.mjs --sitemap` (every `<loc>` in `sitemap.xml`; pass a path to use another file) or `node scripts/indexnow.mjs <url> [url...]`. The script POSTs to `https://api.indexnow.org/indexnow` and has no dependencies.
- `validate_site.cjs` also fails if a page falls back to the logo as its share image, if an expedition loses its About article or planet link, or if analytics are missing.

## Main files

- `index.html`: shared page shell and visible homepage copy
- `quality-policy.js`: testable automatic quality selection and render profiles
- `main.js`: Three.js scene, interactions, runtime performance relief, and rendering
- `style.css`: responsive overlay and scene controls
- `generate_seo_pages.cjs`: deterministic planet-page generator
- `validate_site.cjs`: metadata, content, sitemap, and claim checks
- `llms.txt` and `llms-full.txt`: factual machine-readable product summaries

## Asset and data note

The repository contains code, textures, models, and third-party runtime dependencies from multiple sources. Do not assume every file has the same reuse terms. Keep source and attribution records for any external asset before redistributing it.

## Moon expedition

The public page is `https://www.3dsolarsystem.net/moon.html`. It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and includes indexable robots metadata, a canonical URL, Open Graph/Twitter cards, and WebApplication JSON-LD. Query-string preferences canonicalize to the same page; there are no separately indexed language pages. The sharing image is `og/moon-expedition.jpg`. `robots.txt` already allows crawling and advertises the sitemap. These settings enable discovery but do not guarantee search-engine indexing or ranking.

Open `http://localhost:8000/moon.html` or use **Step onto the Moon** in the Solar System guide. This independent page does not load the orbital simulation. It needs no account, AI service, API key, or build step.

- A science-inspired, procedurally generated lunar region with a 300-metre walking radius; not an actual surveyed landing site or a whole-planet terrain model.
- Five observation points within the same landscape: crater overlook, boulder field, Earth viewing point, a lunar module resting on the plain, and a shadowed crater hollow. The numbered buttons offer quick travel to the first three; the last two can only be reached on foot. Arriving by quick travel does not automatically record a discovery.
- Follow the amber guide dots, direction arrow, and route distance. Walk close to a discovery and press **E**, click its marker, or use **Discover**. You must be on the ground to record a new discovery. **Next stop** changes the destination without moving you. After reading a discovery, **Continue exploring** selects the next undiscovered stop.
- The boulder discovery opens a separate 3D specimen view. Drag or use arrow keys to rotate, and use the zoom buttons to inspect it. Clicking the large featured boulder at close range also opens it. This is a representative artistic rock, not an identified sample.
- The journal counts unique discoveries from **0/5** to **5/5** and saves locally under `mzu-moon-discoveries-v1`. Reloading restores the journal, not the astronaut's position. If browser storage is blocked or full, discoveries still work for the current visit and the interface says they are not saved. No account or server is required.
- The amber dots are optional visual navigation aids, not physical lunar installations; photo mode hides both the route and destination marker.
- The viewpoint is an astronaut on foot, not a rover or flying camera. Click **Step onto the Moon**, then use WASD or arrow keys to walk, Shift for a brisker pace, and drag to look. Look down to see your boots. Touchscreens have a direction pad and **Jump** button.
- **Space** jumps from the ground. There is no double jump or automatic repeated jumping when held. Airborne movement preserves takeoff momentum; steep uphill terrain, larger rocks, and the region boundary still block passage. Landing and uneven terrain are handled against the rendered ground.
- Walking leaves alternating boot prints on the regolith, and jumps kick up dust that falls back along ballistic arcs — there is no air to drift it. A subtle helmet-visor frame borders the view and is hidden in photo mode for clean captures.
- Optional suit sounds (key **M** or the field guide toggle) play a quiet life-support hum, conducted footfalls, landing thumps, and a radio chime on each discovery; the exterior remains silent. All audio is synthesized in the browser with Web Audio — there are no audio files.
- **G** or the field-guide button switches between lunar gravity (1.62 m/s²) and Earth gravity (9.8 m/s²) with the same takeoff velocity, so visitors can feel the difference in jump height. The telemetry panel and dust both follow the active gravity.
- **Field guide** explains controls and scientific/artistic choices. Its **Camera motion** toggle disables walking sway and landing dip without disabling gravity. Motion is initially off for visitors requesting reduced motion. H toggles the field notes; Esc closes the guide and returns keyboard control to walking.
- **Photo mode** or P hides the interface and pauses movement, including mid-jump. Save photograph exports the canvas as PNG; Esc exits photo mode.
- First visits follow the browser language list. The language switch saves the choice across all pages under `mzu-solar-lang`. An explicit `?lang=zh` or `?lang=en` overrides it for that visit.
- `?quality=auto|high|balanced|low` selects a render profile. The quality preference is shared with the existing explorer. Auto mode can lower pixel resolution after sustained slow rendering; it does not promise a fixed frame rate on every device.
- **Return to orbit** reopens the Solar System focused on the Moon.

Boulders, scattered rocks, gravel, and the lunar module use GLB models from the NASA 3D Resources repository (`models/`); if a model fails to load, the page falls back to procedurally generated geometry. The landscape and remaining materials are generated in the browser. Distant mountains have separate multi-scale rock shading and surface-normal detail, with fine detail faded at small screen sizes to limit shimmer. Regolith piles in soft fillets around rock bases, the ground carries small impact pits and sparse glass-bead-like glints (Apollo crews described the soil sparkling), and large boulders sit in shallow debris aprons. A faint additive glow band hugs the horizon toward the Sun (the levitating-dust horizon glow Apollo crews reported), boot prints are drawn with high-contrast tread, and Earth carries a gentle emissive boost so it reads as the brilliant object it is from the surface. Earth uses the existing Solar System Scope imagery (CC BY 4.0). Earth's apparent size and location are composed for the scene rather than calculated from an ephemeris. The experience intentionally has no wind audio.

Jump gravity is a constant **1.62 m/s²**, following NASA's average lunar surface value (https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/moon/). Scene distances use metres. The chosen takeoff velocity of **1.8 m/s** gives a rise of **1 metre** and approximately **2.22 seconds** aloft on level ground. Eye height is **1.68 m**; walking and brisk walking are **1.55 m/s** and **2.8 m/s**. Takeoff strength, horizontal acceleration, gait animation, and landing dip are experience settings, not measurements of an astronaut in a specific spacesuit. Rocks currently use conservative horizontal collision bounds, so jumping onto or over large rocks is not supported.

Implementation: `moon.html` and `moon.css` provide the expedition interface, `moon.js` handles rendering and interaction, and `lunar-terrain.js` exposes deterministic terrain sampling and collision-aware movement through `LunarTerrain`. The terrain sampler uses the same triangle interpolation as the rendered ground. `createWalker(surface, position)` returns a grounded locomotion state; `updateWalker(surface, state, input, dt, obstacles)` updates and returns that state, integrating gravity in steps no longer than 1/120 second. `dt` is in seconds; movement input contains `forward`, `right`, `yaw` (radians), `fast`, and a one-shot `jump` request. A hidden browser tab, the field guide, and photo mode pause the simulation.

`lunar-expedition.js` contains the discovery positions, lightweight route graph, proximity checks, and validated journal parsing. `moon-discoveries.js` connects the route to the interface, progress storage, and the on-demand rock viewer. Random large rocks leave a clear corridor around the authored route; the original featured boulders remain. Both the discovery dialog and field guide pause walking and jumping.

NASA 3D Resources models (`models/*.glb`) are Draco-compressed — every page that loads a GLB also loads `DRACOLoader.js` and points it at the r128 `examples/js/libs/draco/gltf/` decoder path, otherwise the geometry fails to decode and the loader silently falls back.

## Mars expedition

The public page is `https://www.3dsolarsystem.net/mars-expedition.html` (the name avoids colliding with the existing `mars.html` orbital detail page). It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and carries the same indexable metadata as the Moon expedition.

- The same first-person engine as the Moon expedition, retuned for Mars: gravity is **3.71 m/s²** (G toggles Earth's 9.8 m/s²), so the same 1.8 m/s takeoff gives roughly a 0.44-metre hop — visibly heavier than the Moon.
- The environment differs deliberately: a butterscotch sky dome, tan dust haze (distance fog), a smaller Sun with a faint blue-tinged halo, thin cirrus-like ice clouds, and two dim moonlets instead of Earth. Terrain includes a layered flat-topped mesa, a wind-rippled dune field, degraded craters, dark dust-devil tracks crossing the plain, ventifact-style elongated rocks aligned to the prevailing wind, and boulders whose tops carry a lighter dust coating — all informed by rover imagery. A live dust devil (a translucent twin-column mesh with scrolling streak texture) wanders the plain, and twin rover-track grooves darken the ground near the arrival point.
- Audio differs too: Mars has a real but thin atmosphere — Perseverance's microphones showed a deep silence broken by occasional faint gusts, so the soundscape is suit-internal sounds plus rare low-frequency gusts, not a constant wind bed. A quiet life-support hum is present on both worlds (Apollo crews heard their suit fans). Footfalls are crunchier than on the Moon.
- Five discoveries — layered mesa, basalt boulder (3D specimen viewer), dune field, a parked Mars rover, degraded crater rim. The rover and crater are on foot only. Progress saves under `mzu-mars-discoveries-v1`.
- Files mirror the lunar set: `mars-expedition.html`, `mars.js`, `mars-terrain.js`, `mars-expedition.js`, `expedition-sound.js`. `moon-discoveries.js` and `moon.css` are shared — the discoveries module accepts optional `expedition`, `terrain`, and `strings` parameters.

## Venus expedition

The public page is `https://www.3dsolarsystem.net/venus-expedition.html` (the name avoids colliding with the existing `venus.html` orbital detail page). It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and carries the same indexable metadata as the other expeditions.

- The same first-person engine, retuned for Venus: gravity is **8.87 m/s²** (G toggles Earth's 9.8 m/s²) — about 91% of Earth, so the same 1.8 m/s takeoff as the Moon and Mars expeditions gives roughly a 0.18-metre hop versus 0.17 on Earth. The near-identical jump is itself a discovery.
- The environment differs deliberately: Venus has no visible sky — thick sulfuric-acid clouds admit only a dim, directionless amber glow where the Sun stands. The cloud deck is procedural horizontal banding drawn on the sky dome (no floating sprite patches); distance fog is dense and orange so far terrain dissolves into haze silhouettes rather than clipping away. The far terrain shimmers subtly (heat-haze vertex wobble) and the cloud deck brightens briefly on each thunder event through a `flashBoost` sky uniform. Terrain is volcanic, not cratered: fractured basalt slabs, a lava channel, a pancake dome, and ridged tessera-like highlands, inspired by Venera surface photos and Magellan radar maps.
- Rocks are flat fractured plates (as in Venera panoramas), not rounded boulders, and come in mixed sizes — from hand-sized shards to multi-metre embedded plates. Low plates are walkable — the walker steps or jumps onto them and stands on their tilted top planes; tall upheaved slabs and leaning plate pairs still block movement. The lava channel carries a faint pulsing emissive seam, and the ground darkens around it like fresh flow deposits.
- Audio differs too: a 92-atmosphere CO₂ sky carries sound far better than Mars — a low continuous rumble, slow heavy wind-pressure swells, and rare muffled thunder. Thunder events drive a brief lightning brightening of the cloud deck through an `onThunder` hook.
- The sky has no moons and no other bodies — Venus has no moons and the overcast hides everything. Only the Sun's brighter patch of haze is clickable; it links back to `index.html?focus=Sun`.
- Five discoveries — basalt slab field, Venera-13-inspired lander, lava channel, pancake dome, tessera highland. The pancake dome and tessera highland are on foot only. Progress saves under `mzu-venus-discoveries-v1`.
- Files mirror the other expeditions: `venus-expedition.html`, `venus.js`, `venus-terrain.js`, `venus-expedition.js`, `expedition-sound.js`. `moon-discoveries.js` and `moon.css` remain shared.

## Mercury expedition

The public page is `https://www.3dsolarsystem.net/mercury-expedition.html` (the name avoids colliding with the existing `mercury.html` orbital detail page). It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and carries the same indexable metadata as the other expeditions.

- The same first-person engine, retuned for Mercury: gravity is **3.7 m/s²** (G toggles Earth's 9.8 m/s²) — nearly identical to Mars on a much smaller world, because Mercury is mostly a giant iron core. The same 1.8 m/s takeoff gives roughly a 0.44-metre hop.
- The sky is the opposite of Venus: no atmosphere at all, so it stays black at noon with visible stars. The Sun looks two to three times wider than from Earth — a hard white disc with a glare halo. Earth and Venus hang nearby as bright points. All three bodies are clickable and link back to the orbital explorer (`?focus=Sun|Earth|Venus`). There are no clouds, no haze, no wind, and no dust devils.
- Terrain is cratered like the Moon but warmer gray-brown: a large central-peak crater (the rim viewpoint is a discovery), a lobate scarp — a long thrust-fault ridge from Mercury's global contraction, walkable to its crest — and a field of bright-rimmed hollows (a Mercury-exclusive terrain type). A real MESSENGER spacecraft model (NASA 3D Resources) stands in as the relay satellite honouring Mariner 10, MESSENGER, and BepiColombo; no real lander has ever touched Mercury.
- Audio matches the Moon's near-vacuum design: suit-internal fan hum, conducted footfalls, and a radio chime — no environmental sound at all.
- Five discoveries — central-peak crater, ejecta block (rotatable specimen), relay beacon, hollows field, lobate scarp. The hollows field and scarp are on foot only. Progress saves under `mzu-mercury-discoveries-v1`.
- Files mirror the other expeditions: `mercury-expedition.html`, `mercury.js`, `mercury-terrain.js`, `mercury-expedition.js`, `expedition-sound.js`. `moon-discoveries.js` and `moon.css` remain shared.

## Jupiter descent

The public page is `https://www.3dsolarsystem.net/jupiter-expedition.html` (the name avoids colliding with the existing `jupiter.html` orbital detail page). It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and carries the same indexable metadata as the other expeditions.

- Jupiter has no surface, so this expedition replaces walking with **atmospheric descent**: the visitor rides a probe that sinks continuously at a terminal-velocity drift (`SINK_SPEED` scaled by gravity). Holding **Space** fires an ascent thruster (`THRUST_SPEED`); WASD/arrows drift horizontally; there is no jumping and no ground.
- `jupiter-atmosphere.js` exposes `JupiterAtmo` — the same `createSurface`/`sampleSurface`/`createWalker`/`updateWalker` contract as the terrain modules, but `walker.y` is a free altitude clamped between `MIN_ALTITUDE` (−360) and `MAX_ALTITUDE` (420), and `walker.grounded` stays true so the shared discovery module works unchanged. Gravity is **24.79 m/s²** (G toggles Earth's 9.8 m/s², scaling the sink rate).
- The "terrain" is a displaced cloud deck: billowing ammonia tops plus a great-storm vortex (bowl + raised rim) at `storm.x/z`, topped by a slowly rotating spiral-textured disc for the storm's churn. Vertex colours paint horizontal bands and a rust-red collar around the vortex; the ground shader adds billow shading, wind streaks, and crest brightening, plus a `uTime` vertex wobble so the deck visibly churns. Roughly 190 soft additive cloud-puff sprites fill the descent corridor (three altitude layers) so the probe flies through haze rather than over a flat plane; a slight emissive lift keeps the deck reading as sunlit cloud, not rock. Sky is a procedural banded dome (fbm turbulence + filament streaks) with a Sun about five times smaller than from Earth; small translucent drifting ice crystals replace rocks (one is the specimen-viewer target).
- Depth drives atmosphere: a `darkening` uniform dims the banded sky as the probe sinks, fog thickens and shifts toward deep brown, sunlight and ambient fade, and random lightning events fire both a `flash` uniform and brief additive lightning-bolt sprites below the deck, paired with thunder audio.
- All eight expeditions share the post-processing pipeline introduced here. Each page loads the local r128 `examples/js` postprocessing modules and renders through `EffectComposer` — `RenderPass` → `UnrealBloomPass` (per-planet strength/threshold: Moon 0.6/0.8, Mars 0.45/0.8, Venus 0.5/0.75, Mercury 0.65/0.72, Jupiter 0.5/0.74) → `GammaCorrectionShader` → `FXAAShader` → a custom cinematic pass (vignette + animated film grain). Composer use is skipped on `low` quality or when optional postprocessing modules fail, falling back to direct rendering.
- **No lens flare anywhere.** The screen-space lens-flare module (flare-pass.js) was removed: its halo rings and ghost chains read as pasted stickers. Suns are bright basic spheres that the existing bloom pass softens. Atmospheric glows that model real light scattering (the Moon's horizon band, Mars's blue halo) are kept.
- On Jupiter the chain is `RenderPass` → `UnrealBloomPass` (strength 0.5, threshold 0.74, so only the Sun, lightning, and bright cloud crests bloom) → `GammaCorrectionShader` for correct sRGB output → `FXAAShader` (composer render targets lose MSAA, so FXAA restores edge smoothing) → a custom cinematic pass adding vignette and animated film grain. A `THREE.Points` crystal storm (≈5 200 additive particles on high quality) rains slowly through the full altitude column and wraps around, so the probe visibly falls through suspended ice. The composer is skipped on `low` quality or when optional postprocessing modules are unavailable, falling back to direct rendering; resize, pixel-ratio relief, and photo capture all route through the composer when present.
- A real Galileo orbiter model (NASA 3D Resources) hangs overhead at the start of the descent — the spacecraft that released the probe in 1995 — slowly rotating and receding as the visitor sinks.
- Audio (`expedition-sound.js`) is continuous wind rush driven by descent rate via `setDescent(vy)`, plus radio static bursts, a thruster whoosh on burn start (`jump()`), muffled `thunder()`, and the discovery `chime()`.
- Five discoveries sit at different altitudes and require matching the layer (±42 m): ammonia cirrus veil (~190 m), ice crystal (~60 m), storm rim (~45 m), lightning shelf (−60 m), and the abyss (−150 m). Stations carry a `y` altitude used by quick travel. Progress saves under `mzu-jupiter-descent-v1`.
- Files mirror the other expeditions: `jupiter-expedition.html`, `jupiter.js`, `jupiter-atmosphere.js`, `jupiter-expedition.js`, `expedition-sound.js`. `moon-discoveries.js` and `moon.css` remain shared.

## Saturn ring-plane cruise

The public page is `https://www.3dsolarsystem.net/saturn-expedition.html` (the name avoids colliding with the existing `saturn.html` orbital detail page). It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and carries the same indexable metadata as the other expeditions.

- Saturn's rings have no surface to walk or sink through, so this expedition uses **ring-plane cruise**: the probe drifts forward on its own (`CRUISE_SPEED`), WASD/arrows add lateral drift and speed (Shift faster), **Space** rises and **C** sinks below the sheet. There is no gravity descent — instead the ring plane exerts a gentle tidal pull toward y = 0, scaled by the G gravity toggle (Saturn 10.44 m/s² vs Earth 9.8 m/s²).
- `saturn-rings.js` exposes `SaturnRings` — the same `sampleSurface`/`createWalker`/`updateWalker` contract (sampleSurface returns 0 — the "surface" is the ring plane), plus `ringDensity(x, z)` which both drives the banded sheet texture and gates how densely the instanced ice field populates each band. Altitude is clamped between `MIN_ALTITUDE` (−140) and `MAX_ALTITUDE` (300).
- The ring sheet is a pair of translucent 6 km planes (a second offset copy fakes thickness at grazing angles) textured with a band map generated from `ringDensity`. **Density now comes from real data:** `ringDensity` reads a 128-sample table (`RING_PROFILE` in `saturn-rings.js`) taken from the alpha channel of `textures/2k_saturn_ring_alpha.png` (NASA/Cassini-based). The image's x-axis is mapped linearly to planet radii using two anchors checked against the image itself: the Cassini Division minimum (x≈1445) sits at 1.99 R, and the outer A-ring edge (x≈1947) at 2.27 R. Result: the bright B ring (1.53–1.95 R), the dark Cassini gap at ~1.99 R, the dim C ring and the Encke gap all land where they should. Fine ringlet noise is still layered on top. **Geometry uses Saturn's true ring radii:** the probe cruises inside the Cassini division at ~1.99 Saturn radii, so `SATURN_RADIUS = RING_R0 / 1.99`. The globe therefore fills ~60° of sky, and the dense B ring between the probe and the planet correctly hides Saturn's lower half. The far ring disc around the globe samples the *same* `ringDensity` profile (not a separate texture) and cross-fades with the local sheet between 2.3 and 2.9 km from the start point, so near and far rings are one continuous system. The globe is Lambert-lit and receives the rings' shadow on its southern hemisphere.
- Two instanced ice fields surround the probe: metre-scale tumbling boulders (three geometry variants, placement weighted by band density) recycled in a wrap-around volume as the probe moves, and thousands of additive "snow" specks. A shepherd moonlet (irregular icy body) and a rotating propeller swirl sprite sit in the sheet as discoveries. NASA's real **Cassini** model (`models/cassini.glb`, Draco-compressed) holds formation off the port bow as a wingman; the probe hull under the camera is simple geometry.
- The sky is a starfield dome, a Sun ~10× dimmer than Earth's, clickable Sun/Earth/Saturn bodies, and the banded Saturn globe sitting at the rings' centre. Sky materials use `fog: false` — the scene's subtle FogExp2 exists to melt the local sheet's far edge, not to swallow celestial bodies. Below the plane, the "ring shadow" dims lights and thickens fog.
- Post chain mirrors Jupiter (bloom 0.45/0.8 → gamma → FXAA → vignette+grain, plus the radial sun-shaft pass). Audio (`expedition-sound.js`) is a quiet cabin hum, occasional radio hiss, thruster whoosh, and ice-grain `icePing()` ticks when skimming dense bands.
- Five discoveries pair with the three stations (vista, ice specimen, the division, moonlet, propeller); progress saves under `mzu-saturn-rings-v1`.
- Files mirror the other expeditions: `saturn-expedition.html`, `saturn.js`, `saturn-rings.js`, `saturn-expedition.js`, `expedition-sound.js`. `moon-discoveries.js` and `moon.css` remain shared.

## Uranus sideways ring flight

The public page is `https://www.3dsolarsystem.net/uranus-expedition.html` (the name avoids colliding with the existing `uranus.html` orbital detail page). It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and carries the same indexable metadata as the other expeditions.

- Uranus reuses the Saturn ring-flight engine with a different character: the probe cruises forward on its own (`CRUISE_SPEED`), WASD/arrows drift and change speed (Shift faster), **Space** rises and **C** sinks below the sheet. The ring plane exerts a gentle tidal pull toward y = 0, scaled by the G gravity toggle — Uranus's **8.87 m/s²** is nearly identical to Earth's 9.8 m/s², and that near-match is itself the point of the toggle.
- `uranus-rings.js` exposes `UranusRings` — the same `sampleSurface`/`createWalker`/`updateWalker` contract. `ringDensity(x, z)` returns low densities for thirteen narrow charcoal-dark bands (ε/δ/γ/η/β and friends) instead of Saturn's broad bright sheet; it both drives the sparse band texture and gates how thinly the instanced particle field populates each band. Altitude is clamped between `MIN_ALTITUDE` (−140) and `MAX_ALTITUDE` (300).
- The ring sheet is a translucent plane textured with thin dark band streaks; the instanced particle field uses nearly black rock material (`0x424c52`), so the lumps read as charcoal debris rather than Saturn's glittering ice. A shepherd moonlet (irregular body riding a ring edge) and a small **tilt marker** — a turquoise globe tipped 98° with a vertical ring of its own — sit in the sheet as discoveries.
- The Sun hangs almost directly over the tipped giant's pole instead of low on the horizon, so light pours down nearly perpendicular to the ring plane. The featureless turquoise Uranus globe (real `2k_uranus.jpg` texture, deliberately near-featureless as Voyager 2 saw it) hangs half-submerged on the plane with its narrow rings edge-on. NASA's real **Voyager 2** model (`models/voyager.glb`, Draco-compressed) — the only spacecraft ever to visit Uranus — holds formation off the port bow.
- Post chain mirrors Saturn (bloom → gamma → FXAA → vignette+grain, plus the radial sun-shaft pass). Audio (`expedition-sound.js`) is the same quiet cabin hum and radio hiss with rarer `icePing()` ticks, matching the sparser bands.
- Five discoveries pair with the three stations (vista, ring-charcoal specimen, the dark gap, shepherd moonlet, the 98° tilt marker); progress saves under `mzu-uranus-rings-v1`.
- Files mirror the other expeditions: `uranus-expedition.html`, `uranus.js`, `uranus-rings.js`, `uranus-expedition.js`, `expedition-sound.js`. `moon-discoveries.js` and `moon.css` remain shared.

## Neptune storm-layer flight

The public page is `https://www.3dsolarsystem.net/neptune-expedition.html` (the name avoids colliding with the existing `neptune.html` orbital detail page). It is listed in `sitemap.xml`, linked from the homepage and generated planet pages, and carries the same indexable metadata as the other expeditions.

- Neptune reuses the cruise engine but moves it inside an atmosphere: instead of a ring plane there is a deep-blue **cirrus deck** (y = 0) whose streak lanes spiral around a **Great Dark Spot** vortex at `(VORTEX_X, VORTEX_Z)` — `stormDensity(x, z)` returns higher density along winding spiral arms and near zero inside the dark eye. The probe cruises forward on its own; WASD/arrows drift, Shift is faster, Space rises to `MAX_ALTITUDE` (300), C sinks to `MIN_ALTITUDE` (−140) where the haze thickens. Pressing G compares Earth's 9.8 m/s² with Neptune's **11.15 m/s²**.
- `neptune-storm.js` exposes `NeptuneStorm` — the same `sampleSurface`/`createWalker`/`updateWalker` contract as the ring modules, plus `VORTEX_R` so the painted vortex disc and the density eye share one radius.
- The deck is two translucent canvas-textured sheets streaked tangentially around the vortex; an instanced field of pale methane-ice crystals recycles around the probe; the **vortex disc** (radius `VORTEX_R`, spiral-streak texture) turns slowly on the deck; a white Scooter-style racing cloud and a small spinning-disc marker sit as discoveries. **Triton** hangs in the haze as a clickable sky body alongside the Sun and Earth. NASA's real **Voyager 2** model (`models/voyager.glb`) — the only spacecraft ever to visit Neptune — holds formation off the port bow, the same ship as Uranus's flyby.
- Post chain mirrors Uranus (bloom → gamma → FXAA → vignette+grain, plus the radial sun-shaft pass). Audio (`expedition-sound.js`) adds a restless wind howl under the cabin hum, with `icePing()` ticks gating on `stormDensity` inside the lanes.
- Five discoveries pair with the three stations (storm vista, cirrus crystal specimen, the storm wall, the shear line, the vortex spinner); progress saves under `mzu-neptune-storm-v1`.
- Files mirror the other expeditions: `neptune-expedition.html`, `neptune.js`, `neptune-storm.js`, `neptune-expedition.js`, `expedition-sound.js`. `moon-discoveries.js` and `moon.css` remain shared.

All eight expedition field guides open with a "What you are seeing" feature list — a localized card list (`planet-facts` markup, `feature-list` element, per-page `features` dictionary entries rendered by `applyLanguage`) that names each visible landmark and ties it to the real observation it is based on, so visitors can read the planet's signature features without walking.

After changes, run:

```bash
node generate_seo_pages.cjs
node validate_site.cjs
node --check moon.js
node --check lunar-terrain.js
node --check lunar-expedition.js
node --check expedition-sound.js
node --check expedition-ice.js
node --check moon-discoveries.js
node --check mars.js
node --check mars-terrain.js
node --check mars-expedition.js
node --check venus.js
node --check venus-terrain.js
node --check venus-expedition.js
node --check mercury.js
node --check mercury-terrain.js
node --check mercury-expedition.js
node --check jupiter.js
node --check jupiter-atmosphere.js
node --check jupiter-expedition.js
node --check saturn.js
node --check saturn-rings.js
node --check saturn-expedition.js
node --check uranus.js
node --check uranus-rings.js
node --check uranus-expedition.js
node --check neptune.js
node --check neptune-storm.js
node --check neptune-expedition.js
```

Route verification includes both directions of every route segment at all three terrain detail levels, distant/airborne discovery rejection, duplicate prevention, and invalid saved-data handling. Browser checks should cover walking the complete route with scene obstacles, specimen rotation/zoom, quick-travel without automatic progress, refresh persistence, storage-disabled fallback, and touch discovery controls.

The validator also checks lunar terrain determinism, crater height, triangle interpolation, rock collisions, slope limits, region boundaries, jump trajectories at different frame rates, prevention of double jumps, landing, walking acceleration/stopping, and airborne momentum. Browser-script policies are evaluated in an isolated Node VM so validation does not depend on an enclosing directory's CommonJS/ES-module settings. For browser checks, exercise desktop walking/dragging, Space jump and landing, touch movement/jump, all five stops, English default in a Chinese browser, camera-motion, gravity and sound switches, photo download, and the round trip to the orbital explorer. This remains a visual prototype; more detailed suit animation and device-specific performance tuning remain future work. If a local preview shows an older interface after changes, perform a hard refresh (Ctrl+F5).

## License status

No project-wide open-source license is included. Unless the repository owner publishes a license, no permission to copy, modify, or redistribute the project is granted beyond rights provided by law. Third-party assets remain subject to their own terms.

## Realism pass: Mars, Moon, Venus, Mercury and distant suns

Checked each expedition's first-glance scene against known physics and removed painted or sticker-like effects.

- **Stars:** Moon, Mars and Mercury now have real star fields. Stars are fixed-pixel points so distant ones stay visible. Mars's stars are hidden in daylight (dusty air) and appear under the new **Night sky / 夜空** button, which also dims the sun, cools the fill light and darkens the sky.
- **Mars rocks:** boulders are reddish basalt under red-brown dust. The horizontal stripe banding in the ground shader was removed because real terrain does not band like that.
- **Venus:** the sun behind the clouds is now a native Three.js sphere with view-angle falloff instead of a canvas sprite. Boulders use the real Bennu/Itokawa models (procedural rocks remain a fallback). Lighting is mostly sky light with a weaker direct sun, so shadows are faint, as they are under Venus's thick atmosphere.
- **Moon:** rocks and regolith are neutral grey and lit by a hard-edged sun with no air haze, which matches the physics. No change was needed.
- **Mercury:** rocks are a touch warmer grey. Mercury's sun radius already matches its real angular size (about 1.4 degrees).
- **Distant suns and Earth dots:** Mars keeps its true sun size (about 0.35 degrees). Jupiter, Saturn, Uranus and Neptune use a minimum visible size of about 0.2 degrees for the sun and Earth points, because the real discs are 0.02 to 0.1 degrees and would be invisible. Real angular sizes are much smaller; these are visibility-adjusted.

## Mars ground from real data; Saturn moons; Jupiter/Neptune vortices

- **Walkable Mars ground now uses a real HiRISE DTM.** `textures/mars_hirise_jezero_2m.bin` is a 1 km patch of the HiRISE Jezero DTM (DTEEC_023247_1985_022957_1985_U01, 1 m/px, PDS). `build_mars_hirise.cjs` reads only the needed rows through HTTP range requests (the full file is 642 MB, not downloaded). The file stores the ground *detail* (height minus a 50 m average) at 2 m, so the hand-placed mesas, route and stations stay where they are. The whole 300 m walk zone is covered. `validate_site.cjs` re-checks every Mars route with this detail applied; the steepest walkable slope is about 34 degrees, below the 40 degree block threshold.
- **Far Mars horizon uses real MOLA topography.** `textures/mars_mola_jezero_16ppd.bin` (640 x 640, 16 px/deg, 3.7 km/px) comes from the 33 MB NASA MEGDR file via `build_mars_dem.cjs`. Heights are exaggerated 5x.
- **Higher-resolution options checked:** HiRISE DTMs are ~0.5-0.6 GB per site; the HRSC/MOLA blend at 200 m is 11 GB (3.55 GB as a cloud-optimised GeoTIFF). The 200 m data would only give about 5 samples across the 600 m walk zone, so HiRISE is the useful step.
- **Saturn moons:** Enceladus, Tethys, Dione and Iapetus are now in the scene, with their own textures (resized to 2048 x 1024 for deployment; `.vercelignore` no longer excludes them). Real periods (`REAL_PERIODS`) and real semi-major axes were added so real-distance mode places and spins them correctly. Titan now sits outside Rhea and the artistic speeds fall with orbital period. Scene orbit radii are artistic, not to scale.
- **Jupiter and Neptune:** the cloud-puff sprites were removed (the volumetric cloud and storm layers already provide the depth). The Great Red Spot and Neptune's Great Dark Spot are now native shader spirals instead of painted canvas. Jupiter's lightning is a thin jagged line instead of a vertical textured plane.
- **Mars sky clouds** are now noise-textured shader planes.
- **Uranus rings** use the published radii and optical depths (Epsilon at the station's 2670 units).
- **Not yet verified on screen:** Jupiter's lightning (random, not captured), the Great Red Spot close-up, and the Saturn moons in the browser (they load without console errors).

## Attribution: Nix texture

- `textures/moon_nix_celestia.jpg` (2048 x 1024) is the Nix map from the CelestiaContent texture set, which reprojects processed New Horizons images. Author: Askaniy Anpilogov, licence CC-BY-3.0. Source: https://github.com/CelestiaProject/CelestiaContent/blob/master/textures/medres/nix.jpg
- Hydra, Styx and Kerberos have no published surface maps (Hubble cannot resolve them; New Horizons imaged only Nix and Hydra in detail). Hydra and Nix shape models exist (Porter, figshare) but carry no colour data, and Hydra's colour map was not found in the Celestia set. Those three keep the procedural cratered surface.
- `models/hydra_shape.json` is Hydra's shape model from Porter et al., figshare 12779975, licence CC BY 4.0 (https://figshare.com/articles/online_resource/Shape_Model_of_Hydra/12779975). It was decimated from 52,488 to 1,066 triangles by `build_hydra_shape.cjs`. It has no colour data, so Hydra keeps the procedural tint.
- `models/nix_shape.json` is Nix's shape model from Porter et al., figshare 12779948, licence CC BY 4.0 (https://figshare.com/articles/online_resource/Shape_Model_of_Nix/12779948). Decimated from 80,000 to 4,052 triangles by `build_hydra_shape.cjs <stl> nix`. Nix uses its Celestia map on this shape.
- Hi'iaka is drawn as a triaxial ellipsoid with axes 240 x 180 x 143 km (Ortiz et al., stellar occultations, 2025, Nature Communications; https://www.nature.com/articles/s41467-025-65749-1). Its colour follows the reported visible albedo of 0.76. Namaka has no measured shape or map; it stays a sphere with its designed colour.
- Untextured moons (Hiaka, Namaka, Styx, Kerberos, Hydra) now use their designed colour instead of the default white.

## Photo-scanned ground, rocks and bootprints (walking expeditions)

- **Ground:** `expedition-ground.js` puts a photo-scanned soil material on the Moon, Mars, Venus and Mercury ground (colour, normal and roughness maps). Source: ambientCG "Ground054", CC0. The colour map is desaturated (`textures/regolith_*.jpg`, about 720 KB total) and each world tints it.
- **Rocks:** boulders use Poly Haven's photo-scanned "Moon Rock 01" and "Moon Rock 03" models (CC0, `models/rocks/`, about 2.7 MB with textures) instead of the Bennu/Itokawa asteroid models. Venus now uses the scanned material too, which fixed its rocks rendering black.
- **Bootprints:** the footprint decal is the real Apollo 11 bootprint photo (NASA AS11-40-5878, public domain), cleaned of reseau crosses, rotated upright and given a soft alpha edge (`textures/footprint_apollo.png`, 43 KB). Each world tints it.
- **Saturn and Uranus:** the remaining cloud-puff sprites were removed, matching Jupiter and Neptune.
- **Not done:** the Venus science station is still built from primitives. A free Venera 12-14 lander model exists on Sketchfab (tashtego), but it needs a manual, logged-in download.

## Real star sky and generated Milky Way (home page, Moon, Mercury)

`sky-galaxy.js` (`SkyGalaxy.create(options)`) replaces the old Milky Way photo (`2k_stars_milky_way.jpg`, no longer loaded), the random starfield and the canvas "nebula" sphere.

- **Bright stars are real.** `textures/bsc5_stars.bin` (73 KB) holds all 9,096 stars of the Yale Bright Star Catalogue (BSC5, public domain, http://tdc-www.harvard.edu/catalogs/bsc5.html): J2000 position, magnitude and a colour temperature from the spectral type. Rebuild with `node build_star_catalog.cjs <BSC5 file>`. Constellations appear in their true places; size and brightness follow magnitude.
- **Scene frame.** XZ is the ecliptic plane, +Y the ecliptic north pole, ecliptic longitude 0 along +X (the same direction the planets orbit in `main.js`). Checked: Deneb comes out at l = 84.3°, b = +2.0°; Sirius at l = 227.2°, b = -8.9°; Antares at l = 351.9°, b = +15.1°.
- **Milky Way band from real survey data.** Brightness comes from Gaia DR3 and the dark lanes from the SFD dust map, so their shapes match real photographs (Great Rift, Rho Ophiuchi and Pipe clouds, Taurus clouds, Baade's Window, the Magellanic Clouds).
  - `textures/galaxy_stars.png` (1024×512, 574 KB): measured Gaia DR3 starlight per square degree in galactic coordinates. R = all stars G 7–13, G = stars G 13–20 from a `random_index < 50,000,000` sample scaled ×36.234, B = SFD dust averaged to the same resolution. Fetched without an account by `node fetch_gaia_maps.cjs <dir>` (ESA Gaia archive TAP; the anonymous 50,000-row limit is handled by splitting the sky into 4 source_id ranges). Credit: ESA/Gaia/DPAC.
  - `textures/galaxy_dust.png` (2048×1024, 797 KB): E(B-V) reddening from Schlegel, Finkbeiner & Davis (1998), using the HEALPix Nside 512 copy `lambda_sfd_ebv.fits` from NASA LAMBDA (https://lambda.gsfc.nasa.gov/product/foreground/fg_sfd_get.html).
  - Rebuild both with `node build_galaxy_maps.cjs <lambda_sfd_ebv.fits> <gaia_bright.csv> <gaia_faint.csv> 36.234`. The script includes its own HEALPix nested-pixel lookup and the IAU galactic↔ICRS matrix. Its spot checks: Baade's Window E(B-V) = 0.60 (published about 0.5–0.6), north galactic pole 0.008, and the Coalsack darker than the sky 6° beside it.
  - These are data maps, not pictures: each pixel holds a measured value (log encoded), and the shader turns it into colour. Gaia already measures the light after dust has dimmed it, so the shader adds only the dust detail finer than Gaia's 0.46° cells (full-resolution dust minus dust averaged to Gaia resolution). This avoids counting the dimming twice. The G 7–13 channel is not used for the glow, because cells hold only tens of such stars and it looks spotty.
  - Until the maps load, or if they fail, the model band below is shown. The red emission nebulae and M31 still come from the model: Gaia does not measure hydrogen glow, and M31 is smaller than one cell.
- **Model band (fallback, and nebulae).** A shader works in true galactic coordinates: thin disc, thick disc and a yellowish bulge, plus named features at their real positions — Scutum, Sagittarius and Cygnus star clouds, the Great Rift, Coalsack, Pipe and Rho Ophiuchi dark clouds, red emission nebulae (Carina, Lagoon, North America, Orion, Barnard's Loop), the Magellanic Clouds and M31. A soft exposure curve stops it clipping and dithering removes banding. Fainter stars (tens of thousands, below naked-eye limit) are spread with the same density model.
- **Performance.** When a renderer is passed, the band is rendered once at start-up (and once more when the data maps arrive) into an 8-bit sRGB cube map with no mipmaps: 1536 px per face on High (about 57 MB of GPU memory), 1024 on Balanced, 768 on Low. Each frame only samples it. An earlier version used half-float plus mipmaps at 2048 px, about 268 MB, which was too heavy for phones.
- **Other expeditions.** Mars (only in Night sky mode, faded with `setFade`), Saturn, Uranus and Neptune (dimmer, inside the haze) use the same sky with `additive: true`, so it adds on top of each page's own sky colour and is hidden by terrain through the depth test. Venus and Jupiter stay starless on purpose: Venus's clouds are opaque and the Jupiter descent is inside the clouds. On Mars the dust devil now fades out at night, since dust devils are driven by daytime heating (its unlit shader used to glow in the dark).
- **Expeditions.** Moon and Mercury use `centerToward` to turn the galactic centre to the upper right of the starting view, away from the Sun. Mercury's separate black sky sphere was removed; the band now shows there.
- **Limits.** Gaia cells are 0.46° and the dust map about 7′, so detail finer than that comes from noise. Gaia undercounts in the most crowded bulge fields. The faint-star channel is a 2.7% sample, so high-latitude cells carry roughly 10–15% statistical noise. Bright named stars are drawn from BSC5, not from these maps.

## Interactive star sky, constellations, bilingual search & light-travel scale (Phase 1)

`sky-catalog.js` (rebuilt via `node build_sky_catalog.cjs`) upgrades the background sky from a static backdrop into an interactive, scientifically grounded cosmos while keeping the 3D Solar System as the entry view:

- **437 interactive bright stars + Proxima Centauri.** Positions, magnitudes, B−V colour temperatures and trigonometric parallax distances come from the ESA Hipparcos New Reduction (`public.hipparcos_newreduction`, van Leeuwen 2007) cross-matched with BSC5, with interferometric/literature values for extreme supergiants (Betelgeuse, Antares, Rigel, Deneb, Canopus, Polaris). First-magnitude stars (`V < 1.8`) render with subtle diffraction spikes (`sky-galaxy.js`, disabled automatically on Low quality).
- **IAU 88 constellations, 8 classic asterisms & opt-in Star map (`C`).** Great-circle subdivided line segments (`constellationLines` and golden `asterismLines` such as the Big Dipper, Summer Triangle, Winter Hexagon and Sagittarius Teapot) sit behind all Solar System bodies (`renderOrder = -8`) with soft endpoint gaps so lines never pierce star cores. To keep the default Solar System view calm, **Star map** starts **Off** (no constellation lines or hover star chips until toggled on, or until a user explicitly searches/clicks a deep-space target). When on, **Constellations** inside **⚙ Settings** switches between `Spotlight` (nearby gaze) and `All 88`. Constellation/asterism line coordinates and base multilingual star designations are adapted from `d3-celestial` (Copyright (c) 2015 Olaf Frohn, BSD 3-Clause License), with Chinese names standardized to Chinese Astronomical Society simplified nomenclature.
- **Language, compact Settings popover & Clean View (`H`).** The language picker updates controls, labels and info cards in all six languages. **Music** has its own toolbar button. It starts only on request and can be cancelled while loading. On a fast connection the visible home page can request audio metadata after startup. A local timestamp of successful playback helps warm up the audio earlier for returning listeners for 30 days. Run `node scripts/check-music.cjs` to check playback controls. **⚙ Settings** groups Speed and Scale above Quality, Constellations and Orbit glow. A dot marks a non-default clock or scale. Deep space and Star map stay accessible directly. Compare solar_settings_open, solar_speed_change and solar_scale_change by layout to evaluate this placement. **Clean** (`H`) hides all UI panels for an unobstructed full-screen cosmos.
- **Multilingual search including Pinyin and unaccented names (`/`).** `#cosmos-search-input` searches across the Sun, major/dwarf planets, moons, 437 stars, all 88 constellations (including common Chinese zodiac aliases), 8 asterisms and 14 deep-sky landmarks (Galactic Center Sgr A*, Andromeda Galaxy M31, Triangulum Galaxy M33, Orion Nebula M42, Pleiades M45, Carina Nebula, Cosmic Cliffs, Pillars of Creation (M16), Ring Nebula (M57), LMC, SMC, Crab Nebula M1, Cassiopeia A, Coalsack) regardless of which display language is active. Deep-sky URLs such as `/?focus=Sirius`, `/?focus=BigDipper` or `/?focus=AndromedaGalaxy` are shareable.
- **Light-travel time capsule & Sun comparison.** Selecting a star or deep-sky landmark pivots the camera smoothly toward that sky direction while keeping the Sun and planetary orbits framed below as a spatial reference (arcing around the Sun if needed so the camera never passes through it). The details card translates light-years into human/historical eras alongside a 4-step light-speed ladder (`Earth 8.3 min · Neptune 4.2 hr · Proxima 4.25 yr · Selected`) and a blackbody colour/diameter comparison against the Sun.

## True-scale orbits, rings & real orbital/rotational kinematics fixes

- **Decoupled orbital revolution from axial orientation & sidereal spin (`main.js`).** Orbital mean anomaly now advances independently without rotating `orbitPivot.rotation.y` for planets and moons. Planet north poles and ring planes keep a fixed inertial direction in space (producing true seasonal lighting around each orbit), sidereal spins are no longer polluted by an extra +1 turn per orbit, and tidally locked moons (`Moon`, Galilean moons, major Saturnian/Uranian moons, `Triton`, `Charon`) lock their prime-meridian face (`trueAnomaly + π`) toward their parent body.
- **Concentric polar ring UVs & coplanar Uranian rings.** Polar `(r, θ)` UV mapping is now applied to all four giant-planet `RingGeometry` meshes (not only Saturn), and rings are parented to `axialTiltGroup` instead of the spinning `planetMesh` (removing Uranus's duplicate tilt offset so its narrow dark rings sit coplanar with its five moons without wobbling). Pluto's axial tilt was corrected from `179.3°` to NASA's `122.53°` (`2.1386 rad`).
- **Solar spin & monotonic high-speed smoothing.** The Sun now rotates on its `25.38`-day sidereal period in Real speed modes. Above `1.5 turns/s`, hard rate clamping (`4π rad/s`, which forced Io, Europa, Ganymede and Callisto to march in lockstep at `1 year/s`) was replaced by logarithmic roll-off so inner moons remain visibly faster than outer ones without stroboscopic flicker.
- **Scale & belt geometry fixes.** Ceres's artistic orbit moved from `290` (outside Pluto, which also broke `sceneRadiusToAU` interpolation) to `50` inside the main asteroid belt (`2.767 AU`); procedural main-belt asteroids now map to `2.1–3.3 AU` instead of `4.2–6.0 AU`; Kuiper belt focus offset (`-a·e`) and real-distance scaling (`32–48 AU`) were corrected; solar `PointLight` distance cutoff (`3000`) was removed so distant trans-Neptunian worlds (`Eris` aphelion) stay lit; solar lens-flare size scales down in `Real sizes` / `True scale` so inner orbits stay visible; and moon orbits scale to true planetary-radius multiples in `Real sizes` as well as `True scale`.
- **Physically grounded comets & staggered orbital phases.** Planets, moons and the three example comets now start at staggered mean anomalies instead of all lining up at perihelion (`M = 0`). Comet tails are parented to the orbital frame (decoupled from nucleus spin) with a true world-space anti-sunward ion plume, an orbit-lagging curved dust fan and a soft coma shader. Sublimation activity scales with heliocentric distance inside the water-ice frost line (`< ~4.2 AU`), so outer-system comets cruise dormant with no tail while active inner-system comets display compact, natural-scale tails.
- **GA4 measurement accuracy & engagement telemetry.** `experience.js` no longer mutates `?focus=` via `history.replaceState` on every object click (which previously caused GA4 Enhanced Measurement to count ~10 synthetic `page_view` hits per visit); share/embed links still append `?focus=` dynamically via `buildCurrentViewUrl()`. Lightweight engagement milestones were added for module navigation (`solar_module_click`), Gravity Sandbox launches (`sandbox_planet_launch`), and first-person expedition progress (`expedition_discovery`, `expedition_complete`).
- **CDN caching, info-panel expedition funnel & Gravity Sandbox upgrade.**
  - `vercel.json` adds `Cache-Control` headers for `/models/*`, `/textures/*` (30 days), `/og/*`, `/favicon_io/*` (7 days), and `.js`/`.css` assets (`max-age=3600, s-maxage=86400, stale-while-revalidate=604800`) without altering any existing security headers, reducing Cloudflare origin revalidations.
  - Selecting Moon, Earth, Mercury, Venus, Mars, Jupiter, Saturn, Uranus or Neptune in the 3D simulator now displays a direct bilingual first-person expedition button (`#info-solar-actions`) inside `#info-panel`. The duplicate `Speed up time` card was removed from the left sidebar so the eight first-person expedition tiles appear above the fold, and the long SEO guide and FAQ sections on the homepage and planet pages are organized into collapsible `<details>` accordions (preserving all SEO copy and `FAQPage` markup).
  - `gravity-sandbox.html`, `gravity-sandbox-ui.js` and `article.css` unify the 2D Gravity Sandbox with the homepage dark-glass cosmic aesthetic (pure black sky, diagonal Milky Way glow, micro diffraction spikes, fiery solar corona), add shareable `?sys=` star-system links (`Share system`) and PNG export (`Save image`), five presets, selectable launch bodies, a live `Sun mass` slider, `Auto-orbit` circular assist, real-time Verlet orbit trajectory preview, and structured How-to-Play / physics stat cards + collapsible FAQ while keeping `gravity-sandbox.js` physics constants unchanged.
