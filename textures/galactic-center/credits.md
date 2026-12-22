# Galactic-centre map and observation credits

This inventory matches the files currently loaded by `galaxy-view.js`. The
ESA/Hubble JPEGs are publication preview copies; the source page and the full
credit line must remain available with the image. The Gaia files are adapted
WebP display copies of ESA illustrations, not photographs of the Milky Way
from outside the galaxy.

## ESA/Gaia Milky Way illustrations

- Files: `gaia-face.webp`, `gaia-edge.webp`, `gaia-detail.webp`
- Source pages: [face-on map](https://www.esa.int/media/the-best-milky-way-map-by-gaia),
  [labelled map](https://www.esa.int/media/the-best-milky-way-map-by-gaia-labelled),
  and [edge-on map](https://www.esa.int/media/the-best-milky-way-map-by-gaia-edge-on).
  These ESA pages were checked and returned HTTP 200.
- Credit: **ESA/Gaia/DPAC, Stefan Payne-Wardenaar**.
- Licence: [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/)
  (or the ESA standard licence stated on the source page).
- Adaptation: the local WebP files are used for the face-on/edge-on switch and
  interactive labels. `gaia-detail.webp` is re-encoded from ESA's full-resolution
  unlabelled 5000 × 5000 face-on map, with pixel positions retained for the
  catalogue overlays. The original map URL used by the conversion script is
  [ESA's media file](https://media.esa.int/legacy/web/images/esa_multimedia/images/2025/01/the_best_milky_way_map_by_gaia/26530986-1-eng-GB/The_best_Milky_Way_map_by_Gaia.jpg).
- Scientific boundary: the Sun, arms, labels and catalogue positions are a
  map/illustration view. We cannot photograph the whole Milky Way from outside;
  any marker size or travel path in the interface is illustrative.

## ESA/Hubble and partner observatory plates

### Wide composite

- File: `opo0928b.jpg`
- Source: [ESA/Hubble opo0928b](https://esahubble.org/images/opo0928b/) ·
  [screen-size JPEG](https://cdn.esahubble.org/archives/images/screen/opo0928b.jpg)
- Credit: **NASA, ESA, SSC, CXC and STScI**.
- Observation: a single multi-observatory composite, not a single band. Yellow
  is Hubble near-infrared, red is Spitzer infrared, and blue/violet is Chandra
  X-rays. The published field is 32.42 × 16.21 arcminutes; ESA says the centre
  lies in the bright white region right of and just below the image midpoint.

### Same-field telescope switches

The following three plates are presented as the same field in the interface;
their native data and processing remain instrument-specific. They should not be
described as a new pixel-registered 3-D volume.

- File: `opo0928e.jpg` (loaded from `textures/observations/opo0928e.jpg`)
- Source: [ESA/Hubble opo0928e](https://esahubble.org/images/opo0928e/) ·
  [screen-size JPEG](https://cdn.esahubble.org/archives/images/screen/opo0928e.jpg)
- Credit: **NASA, ESA, Q.D. Wang (Univ. of Massachusetts, Amherst, USA) and
  STScI**.
- Observation: Hubble near-infrared panorama; published field 20.99 × 9.99
  arcminutes.

- File: `opo0928d.jpg`
- Source: [ESA/Hubble opo0928d](https://esahubble.org/images/opo0928d/) ·
  [screen-size JPEG](https://cdn.esahubble.org/archives/images/screen/opo0928d.jpg)
- Credit: **NASA, JPL-Caltech, E. Churchwell (University of Wisconsin, USA),
  SSC and STScI**.
- Observation: Spitzer infrared view of the same presented field.

- File: `opo0928f.jpg`
- Source: [ESA/Hubble opo0928f](https://esahubble.org/images/opo0928f/) ·
  [screen-size JPEG](https://cdn.esahubble.org/archives/images/screen/opo0928f.jpg)
- Credit: **NASA, CXC, D. Wang (University of Massachusetts, Amherst, USA) and
  STScI**.
- Observation: Chandra X-ray view of the same presented field. X-ray colour is
  a wavelength/energy encoding, not visible-light colour.

### Hubble nuclear-star-cluster close field

- File: `heic1606a.jpg`
- Source: [ESA/Hubble heic1606a](https://esahubble.org/images/heic1606a/) ·
  [screen-size JPEG](https://cdn.esahubble.org/archives/images/screen/heic1606a.jpg)
- Credit: **NASA, ESA, and the Hubble Heritage Team (STScI/AURA)**.
  Acknowledgment: **NASA, ESA, T. Do and A. Ghez (UCLA), and V. Bajaj (STScI)**.
- Observation: Hubble WFC3 infrared composite using the H2O/CH4 continuum and
  line filters plus H2O/NH3. The published field is 6.47 × 5.59 arcminutes and
  places Sagittarius A* at the image centre. The black hole itself is not a
  visible point in this infrared plate.

All ESA/Hubble plates above are subject to the [ESA/Hubble image-use terms](https://esahubble.org/copyright/),
which state the Creative Commons Attribution 4.0 International licence and
require visible credit.

## Sgr A* position

The viewer uses the catalogue position (RA 266.417°, Dec −29.008°) and the
published plate centres, angular spans and north angles to place the Sgr A*
ring. The three panoramas and composite use 58.7° left of vertical. The
core uses 45° left of vertical. Approximate fractional image coordinates
from the top left are (0.6716, 0.6061) on the composite, (0.7863, 0.7091)
on the individual panoramas and (0.4993, 0.4914) on the core. These markers
indicate direction only. Catalogue rounding and the small-field projection
limit their accuracy.
