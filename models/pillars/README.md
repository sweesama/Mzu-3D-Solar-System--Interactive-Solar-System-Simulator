# M16 desktop volume

This optional scene is a teaching model. The viewer opens on a telescope photograph. A visitor who requests 3D on a capable desktop can switch between **HD** and the standard volume. Only a 3D request or an explicit saved volume view loads these files. Smaller devices use the existing full or compact fields. Photographs, including the two-band comparison, are independent of the volume.

## Sources and changes

- [NASA Pillars of Creation](https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/) by Leah Hustak and Ralf Crawford (STScI). Use the [positions reference STL](https://github.com/nasa/NASA-3D-Resources/blob/11ebb4ee043715aefbba6aeec8a61746fad67fa7/3D%20Printing/Pillars%20of%20Creation/Pillars%20of%20Creation%20%28positions%29.stl), 737,170 triangles. The volume keeps all four clouds and the coordinate transform in `scripts/build-pillars.cjs`. The distance field also includes the lower parts of the reference model. No printing bases are used. See [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) and the [STScI policy](https://www.stsci.edu/copyright).
- Point pattern adapted from the [Webb NIRCam image weic2218d](https://esawebb.org/images/weic2218d/), NASA, ESA, CSA, STScI, J. DePasquale, A. Koekemoer, A. Pagan (STScI), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 1,931 × 1,817 JPEG in `textures/nurseries` supplies two-dimensional peak positions, image contrast and relative colour. `webb-peaks.bin` contains 11,701 image measurements. The peak finder can miss stars and include unrelated bright features. No individual star identifications or calibrated measurements are implied. The [ESA/Webb terms](https://esawebb.org/copyright/) apply to the source image. Preserve the credit and adaptation notice.
- Filament orientations also adapt the [Webb MIRI image weic2218a](https://esawebb.org/images/weic2218a/), NASA, ESA, CSA, STScI, J. DePasquale (STScI), A. Pagan (STScI), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and the NIRCam image credited above. The left 1,931 columns of the 1,987 × 1,817 MIRI release share the NIRCam framing. Both JPEGs are mapped-colour releases. Keep both adaptation notices and credits.
- Both the spatial arrangement and the association of a photographed feature with any model surface are approximate. The projected orientation uses a coarse silhouette fit to the two releases. The star depths, points outside the photographed area, diffraction pattern, gas distribution, outer filaments, local illumination, density and colours are simulated. No stellar catalog, temperature map or physical distance scale can be inferred. No sponsor endorsement is implied.

## Rebuild and check

The site serves prebuilt binary files. No C++ or Python dependencies are needed by a visitor. Download the STL separately, without committing it. From the repository root, run

```sh
python3 scripts/pillars-depth/build.py "/path/to/Pillars of Creation (positions).stl"
```

Default mode reconstructs the fields in a temporary directory, verifies the inputs and output hashes, and compares the decoded files byte for byte. To regenerate the two assets, append `--write`. The reference build used little-endian x86-64 Linux, g++ 14.2, C++17 with OpenMP and FP contraction disabled, Python 3.12.14, NumPy 2.3.5, SciPy 1.17.0 and Pillow 13.0.0. If the platform or math libraries differ, inspect any discrepancies before changing a reference hash. Compressed bytes can vary across zlib releases.

| Input | SHA-256 |
|---|---|
| positions STL | `7895b0b7446b5793e51b4bc560f6a90b26ef8cfef70fcc39ef5017616f5d4489` |
| weic2218a.jpg | `0dfaa2d4f5d1b1a6cde9b1b146c79439adc516e33b09501ccf7566b3402ea469` |
| weic2218d.jpg | `545b8c4ead5bc51de6d88ceb5a6614995e755c469a8ded38f09e6f080c665f5c` |

## Fields

`nebula.bin` is a gzip stream. The unpacked 40,632,336 bytes start with ASCII M16E and three little-endian uint32 byte counts. RGBA8 fields are in x-fastest order.

| Field | Dimensions | Encoding |
|---|---|---|
| Cloud material | 160 × 256 × 208 | Square roots of density, transmitted direct light, and the combined bounce and outflow term, then a signed distance to the eroded surface |
| Surrounding gas | 112 × 128 × 96 | Square roots of gas emission (R), cold dust (G) and dispersed light (B), with a step guide in A |
| Turbulence | 64 × 64 × 64 | Four periodic scalar fields transported by volume-preserving shears |

`webb-peaks.bin` is a separate gzip stream with 8 bytes per peak. Each record has two little-endian uint16 coordinates in sixteenths of a JPEG pixel, an 8-bit contrast indicator and three relative colour bytes. The renderer projects these points first, records their illustrative depths and integrates extinction up to each depth. The gas, including the material around the ends of the pillars, is evaluated in three-dimensional model coordinates. The shader never samples a telescope plate.

In the offline build, `tensor.py` estimates a structure tensor at three scales in both releases. It limits isolated peak contributions and exports a double-angle orientation and coherence on a 121 × 114 grid, sampled every 16 image pixels. These 27,588 temporary bytes contain no image colours or pixel intensities. With the model origin at (5, 0, 61), the two approximate axes in `gas.hpp` project onto image point (1343, 925) at a scale of 17.81 pixels per model unit. This visual alignment has no measured depth or astrometric calibration. Local tangents bias the eroded distance field and density where the orientation estimate is coherent. The back of the model gets a weaker bias. The light solver operates on the resulting 3D fields. No map is requested or projected at runtime.

Seven broad sources and five smaller illustrative sources illuminate the four clouds. The broader sources approximate illumination from the surrounding cluster and its environment, fixed in the 3D model. The [Hubble view](https://science.nasa.gov/asset/hubble/pillars-of-creation-visible-and-infrared-views/) suggests a direction of illumination in projection. The source positions do not follow from a measured 3D light vector. The smaller sources use directions suggested by bright NIRCam peaks at (1775.5, 776.5), (1622.5, 252.5), (1117.5, 583.5), (1456.5, 814.5) and (557.5, 924.5). Distances in `depth.js` and powers in `gas.hpp` were chosen for visual clarity. These are not stellar identifications, measurements of irradiating stars or evidence of protostars at those sites. The builder integrates optical depth along each segment and estimates interception from the distance gradient along the light path at three scales. Twelve directions sample the light returned through the surrounding material. The M16E format carries two more effects in the same volume budget as M16D. Its new magic number prevents an old cached grid from being interpreted with the wrong transfer function.

1. Surface erosion follows the registered clouds. The offline solver injects luminous material into a narrow heated layer, then backtraces through the surface normal, direction to the cluster and a turbulent component over eight steps. The third material channel combines this illustrative outflow with the existing bounce estimate. There is no time or velocity calibration.
2. The builder deposits emissivity into a coarser grid. A separable exponential filter in **three spatial dimensions** estimates nearby re-emission on scales of 2.7, 6.2 and 13.6 model units. The weight depends on local gas and direct visibility through the model. This estimates the spread of light without a screen-space blur.

At runtime the marcher integrates two thin fronts between successive signed samples. Knots, cold folds and swept material modulate the extinction. Direct emission, diffuse light and the exposed edge are composited with colour-dependent attenuation. A final weighting reduces the latter two contributions on opaque sight lines. The shorter of the two overlapping left clouds has a separate height reference. Hot ridges follow the transported gas in the outer layer and dense knots break them up. A broader, optically thin component occupies the gap towards the illuminating cluster. These terms are fixed in model space. They only affect light, leaving the density field and the positions of the four structures unchanged. The five illustrative sources scatter light around the corresponding star positions. All of this is an artistic approximation, with no calibration of absolute brightness, density or chemistry.

The bright cap has a second, more directional dust component. The shader samples the same periodic volume on rays diverging from the illustrative light source. It uses the resulting filaments to dim the outer emission and adds a narrower luminous edge beside each concentration of dust. Extinction also increases locally. The effect is fixed in the model and uses no history buffer or additional download. The tiny ridges are not observations.

The bright rim follows the larger folds of the underlying surface. Small grains still break up the emission and absorb light. A second, less turbulent sheet shares a source-centred direction across the surrounding gas. Its dark filament and offset luminous lip use integrals over the previous and current ray positions. The local light on the front is averaged over the same interval. These details illustrate the flow and are independent of the Webb photograph.

In motion, the thin structures use a narrower filter than diffuse gas. The march retains its 332-step ceiling, with longer strides reserved for the lowest ray budgets. Fast desktop views can increase the drag grid after seven frames in the initial range. Above the ordinary budget the viewer asks for more rays below a 19 ms mean submission interval and eases off above 29 ms. Small screens and memory-constrained devices keep their original feedback windows.

At low density far from the structured surfaces, march intervals resume on view-aligned planes. Aligning these intervals reduces spurious rings in the bright gas at close range. The budget remains capped at 332 steps. An interval can be shortened when the ray passes back into denser material.

A guided flight begins only on request. The desktop version moves around the clouds on the way in and out, preserving all four stops, the flight duration and the short route under reduced motion. The default photograph, user-selected filters and comparison stay independent.

## Star brightness during movement

The first preview and drag frames use a smaller raster than the settled view.
The viewer supplies the expected settled height in pixels. Star diameters
track this ratio. For an unresolved core, the fragment shader integrates its
Gaussian over the additional pixel footprint on each axis using a smooth
approximation to the error function. The halo and diffraction arms get a
broader, dimmer profile. The depth test still retains one contribution per
pixel, so crowded fields and clipped bright points are approximate. The
settled view retains its previous radii, colours and depth convention.

At the lowest HD budgets the point buffer is twice the ray grid in each
dimension. Each ray integrates attenuation up to **four different star
depths**. On devices with float rendering and linear float filtering, one
RGBA32F target stores both the colour and the four transmittances. Each
channel holds one rounded colour byte plus a transmission byte scaled
by 1/65536. The extra byte fits in a float's 24 significant bits. The
reconstruction reads it with an unfiltered lookup. Linear interpolation of
the colour introduces less than 1/65536 extra intensity on a unit scale.
Keeping one output on the main shader avoids a D3D shader variant at the
first change of grid. Ordinary drags and one-pass stills render directly.

Other devices keep two RGBA8 render targets for colour and transmission.
A full-screen pass reconstructs
the cloud at the star sample positions using a separable cubic kernel.
It approximates wavelength-dependent attenuation with the relative
coefficients of the gas mixture. Individual subpixels still share one
cloud integral. Only the split pass uses this extra storage (16 or 8 bytes
per ray, plus the larger point target). It retains the same ray count. No images
are carried between frames. At rest the shader uses per-ray RGB extinction.

Run
`node scripts/check-pillars-stars.cjs` in the same isolated Chromium setup as
`scripts/check-pillars-depth.cjs`. The extra check reads the point light buffer
at matched poses before extinction and after release at two desktop pixel
ratios. Its synchronous reads are for image checks only.

## Interruptible refinement

The first HD preview uses the motion budget. A first submission longer than 240 ms provisionally lowers the next moving frame budget. It can include compilation time. The existing feedback loop can raise the budget again. Below 80% of the nominal motion width, the viewer keeps the last preview visible while it computes the settled picture in a private RGBA8 renderbuffer. The extra colour storage is at most about 5.3 MB at the normal still limit. If the first preview used the split path and the slow-device budget requests a banded still, use a nonblocking fence to detect completion of its commands, then allow 115 ms for immediate input before the first band. This does not measure presentation time. New motion takes precedence and cancels this one-time delay. This extra pause can increase the time to the first detailed image. One band covers about 64,000 pixels. A nonblocking WebGL fence limits the queue to one unfinished band. A drag, resize, photo switch or context loss cancels the previous work. Once all bands are drawn, a single blit presents the result. The rays and stellar filter are identical to the one-pass still. This trades some time to full detail for a shorter wait when a visitor starts to drag.

## Flyover

Choose **Fly over the tips** in the desktop HD view to cross the four clouds without visiting the close-ups. The camera starts at the current pose and approaches the nearer end of the arc. A second run from the far side flies back. The 18-second path can take longer on a busy renderer. Starting manual navigation cancels the pass. History restores an interrupted pass paused. With reduced motion, **Next angle** advances in four separate steps. The existing guided flight remains available.

Try `node scripts/check-pillars-flyover.cjs` for these controls and history, in addition to the rendering checks above.
