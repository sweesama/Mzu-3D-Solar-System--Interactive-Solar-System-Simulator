# Earth optics and orbital camera

The normal globe still uses the viewer’s original day, cloud and night maps, camera, solar exposure and eclipse geometry. On capable desktops the Earth card switches between that material and the Earth-local optical model. The two orbit modules load on Earth focus. The observation controls, their data and the six detail textures are requested only by the **View from orbit** action.

The orbital camera pauses the main scene. It uses the same WebGL context and Three.js r128 renderer. The Sun has a typical apparent radius of 0.00465 radians in this isolated Earth view. The main scene keeps its own size modes, lunar occultation, clock, overlays and other bodies. **Escape** returns to it. Other shortcuts are **1–5** for camera positions, **Home** to restore the shot, the arrow keys to travel and tilt, **+** and **−** to zoom and **H** to hide or reveal the controls. Click an unobstructed part of the clean view to restore them. Flight only starts on request. It is illustrative, with independent camera speed and a paused globe.

## Interpretation

- The globe has a 6,371 km reference radius. Its motion and cloud phase follow the existing viewer, including its illustrative rotation in calendar mode. Do not infer the time in a city, local weather, electricity use, absolute radiance or flight paths from this view.
- Rays, light and eye are evaluated in Earth-local coordinates. The renderer builds a 128 × 32 RGBA16F table of slant columns for air, two aerosol terms and a triangular ozone profile. It integrates single scattering along the ray with a six-point quadrature per visible segment, splitting at the limb and shadow boundaries. Ozone is approximated by a 300 DU column sampled in three bands. These are illustrative optical assumptions. This is an independent implementation. For physical parameter references see [Bruneton’s atmospheric scattering documentation](https://ebruneton.github.io/precomputed_atmospheric_scattering/atmosphere/demo/demo.cc.html) and [University of Bremen ozone spectra](https://www.iup.uni-bremen.de/gruppen/molspec/databases/referencespectra/o3spectra2011/index.html).
- At close range the cloud map drives a curved volume up to 13 km above the sphere. The existing coverage map and broad cells set a shallow cloud deck. Organised cores rise above it, with finer erosion at their edges. Heights taper inside the outer shell to avoid cutting bright tops at a single radius. Sunward optical depth and altitude control the cooler fill in sheltered parts of the bank. The ray samples adjacent viewing planes with a geometric step ratio tied to altitude. Two Gauss positions in each slab estimate attenuation. The approximate centroid of their light sets the position of one shared lighting evaluation. A separate set of planes covers the long slant path at the limb. The extra code lives in the optional camera module. Sunward density samples control cloud self-shading and ground shadows. An additional shadow sample through low air at 1.7 km approximates scattering under cloud. Neither the height distribution nor these shadow terms are a measured weather product. At long distances a less expensive optical layer takes over. Terrain normals and approximate water reflection have no geometric displacement. Ground reflectance and wave roughness vary slightly using procedural noise. These variations are illustrative. The solar disc, ambient terms, phase response, exposure, wave slope and tone curve are visual approximations. The program omits refraction, a full multiple-scattering solution and spectral calibration.
- The cloud view keeps its usual opening when there is enough visible cloud. Otherwise it samples the existing, decoded coverage field on a local 512 × 256 canvas to choose a nearby cloud bank. It leaves the cloud phase, planet orientation and illumination alone. The button still uses the fixed camera if canvas readback is unavailable.
- Press **5** for sunglint from an illustrative altitude of 188 km. The camera samples directions near the solar reflection on the sphere. It scores the existing water mask and cloud coverage of each direction to favour sunlit gaps. This is a framing decision. No map, weather phase, light or rotation is altered. In a browser that refuses local map reads, the initial direction is fixed. A glint is not guaranteed for every state or after moving the camera.
- During interaction a WebGL 2 completion fence limits the queue to one pending motion frame. Intermediate poses are coalesced. The camera adapts the drawing buffer between 176,000 and 740,000 target pixels, starting at 370,000. The projection follows the viewport aspect even when buffer dimensions round down. Transitions between the cloud volume, distant layer, limb and ground shadows use the footprint at the settled resolution. Texture filtering still responds to the actual pixel size. The number of samples per integration step stays the same. A distant bank can require more work in motion when it previously switched to a flat layer. Once settled, it may draw up to 2,100,000 pixels, also limited by viewport and device pixel ratio. Waiting, hiding the tab and closing the camera all release outstanding sync objects. A failed fence returns to the main Earth scene.
- The camera borrows only the existing BSC5 bright-star geometry. It disposes its own material and optional textures when closed. Night views are selected from several geographic directions according to the paused solar direction. This choice leaves the geography and planet orientation unchanged.

## Images, data and attribution

- [Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain this credit and the adaptation notice. Source files are [day](https://www.solarsystemscope.com/textures/download/8k_earth_daymap.jpg), [clouds](https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg), [normal](https://www.solarsystemscope.com/textures/download/8k_earth_normal_map.tif) and [specular](https://www.solarsystemscope.com/textures/download/8k_earth_specular_map.tif). We reduced day and cloud coverage to 4,096 × 2,048 WebP and packed averaged normal components and the specular mask in RGB8. The scene changes shading, colour, cloud height and transparency.
- Night data adapted from [NASA Earth Observatory, Black Marble 2016, Suomi NPP/VIIRS](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). [Original 3 km grayscale JPEG](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg). The source is a 2016 composite from multiple cloud-free observations. Sources other than cities can contribute. This educational visualization clips JPEG values up to 11, subtracts that baseline, repacks the remaining samples, applies a nonlinear display response, adds colour and obscures them with simulated cloud. See [NASA media usage guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/). No endorsement is implied.
- The procedural density texture was made for this project. No third-party rendering engine, Earthkit asset, live weather feed, network tile, analytics event or remote data request is required.

## Offline rebuild

Place the five source files above under their original filenames in one external directory. From the repository root run

```sh
python3 scripts/earth-orbit/check.py /path/to/sources
```

The check validates each source hash, builds in a temporary directory, checks the full sparse atlas including its borders, then compares all five outputs byte for byte. Reference tools were x86-64 Linux, Python 3.12.14, NumPy 2.3.5, Pillow 13.0.0, ImageMagick 7.1.1-43, libwebp 1.5.0 and zlib 1.3.2. Other codecs or releases can change the encoded bytes. Review any differences before updating the fetch integrity values in `fields.js`.

| Payload | Stored bytes | Decoded layout, excluding mipmaps |
| --- | ---: | --- |
| `day.webp` | 568,416 | 4,096 × 2,048 RGBA |
| `coverage.webp` | 1,746,178 | 4,096 × 2,048 R8 |
| `relief.bin` | 1,853,707 | gzip, 4,096 × 2,048 RGB8 |
| `puffs.bin` | 262,144 | 64 × 64 × 64 R8 |
| `cities.bin` | 1,829,672 | gzip, 1,350 × 675 RGB8 page table followed by 2,816 × 2,816 R8 samples |
| Total | 6,260,117 | Additional memory for decoding, atlas data and render targets varies by browser |

The relief field uses RG for the normal components. The high four bits of B give the average coverage of reflective water. The low four mark whether each original 8K sample passed the source threshold of 128. Near shore, coverage is redistributed among the four samples while retaining the mean. The low four bits shift filtered, distant coverage by at most 8/255 on this input. These masks do not represent measured coastlines or current water levels.

The night table uses RG to select a page and B for the square root of the average signal. Each active 10 × 10 region has an extra east column and north row so bilinear filtering stays inside the selected page. Empty regions use a shared dark record. This retains 13,500 × 6,750 source sampling with page textures below 4,096. Requests use same-origin file URLs and integrity checks. Canceling the dialog aborts its data requests.

## Focused checks

Use the same Node and browser configuration as the quality gate. Both scripts serve the checkout on loopback and block off-origin requests. The second script also checks that the cloud distance and projection stay consistent between a movement and the settled view. It exercises blocked canvas reads, failed fence creation, failed polling and exit with a motion frame in flight.

```sh
node scripts/check-earth-orbit.cjs
node scripts/check-earth-sunglint.cjs
```
