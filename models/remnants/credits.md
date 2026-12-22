# Supernova remnant flights

## G292.0+1.8

3D model by INAF-Osservatorio Astronomico di Palermo / S. Orlando. 3D print by NASA/CXC/SAO/A. Jubett & N. Wolk, based on the model by S. Orlando.

The source is the three-dimensional remnant [published by Chandra](https://chandra.si.edu/deadstar/g292.html), specifically the [OBJ for the remnant](https://chandra.harvard.edu/photo/2025/3dmodels/3dmodels_testprint_g292.obj), not the separate relief plate. See also [NASA 3D Resources](https://science.nasa.gov/3d-resources/g292-01-8-supernova-remnant/) and the [Smithsonian model record](https://www.si.edu/object/3d/g292%3Ac56b674f-b968-4780-abd0-63a4862de7ef).

The interactive rendering is an independent educational adaptation. See the [Chandra usage policy](https://chandra.si.edu/photo/image_use.html) and the [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). No affiliation or endorsement is implied.

**Scientific scope.** The shape illustrates the asymmetric structure traced by X-rays. The printed model is not an exact physical scale or a measurement of the gas inside. Its OBJ has one material and no per-vertex velocity information. The viewer uses illustrative warm and cool lighting and emphasizes folds from the surface normals. These colors do not encode velocity or element abundances. The cut percentage is a fraction of the bounding box depth along the model's fixed Z axis. The highlighted edges are a visual cutting aid. The path and the background stars are illustrative.

**Observation.** [Chandra X-ray view](https://chandra.harvard.edu/photo/2007/g292/more.html), NASA/CXC/Penn State/S.Park et al. The [original JPEG](https://chandra.harvard.edu/photo/2007/g292/g292_xray.jpg) is provided without modification, separate from the 3D render. The WebP thumbnail is a rendering of the mesh.

**Reproduction.** Download the source OBJ linked above, then run `node scripts/build-g292.cjs path/to/3dmodels_testprint_g292.obj`. The builder verifies the source SHA-256 and retains all 61,134 positions and 122,304 triangles. It centers the bounding box, scales all three axes uniformly, quantizes XYZ to signed 16-bit components, computes smooth normals and a crease weight, and stores unsigned 16-bit triangle indices. The gzip payload begins with one JSON header line. The compact file is served on demand. Use `node scripts/check-remnant-flight.cjs` for geometry and browser regression tests.

## 1E 0102.2-7219 (E0102)

Based on observations collected at the European Southern Observatory under ESO programme 297.D-5058(A). Based on data obtained from the ESO Science Archive Facility with DOI [10.18727/archive/42](https://doi.org/10.18727/archive/42).

**Data and reuse.** © ESO, MUSE-DEEP, [ADP.2017-06-19T13:08:47.981](https://archive.eso.org/dataset/ADP.2017-06-19T13:08:47.981). [ESO archive policy](https://www.eso.org/cms/eso-data-access-policy.html), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The E0102 volume and its preview are independent adaptations by 3D Solar System, 2026-12-22, distributed under CC BY 4.0. The primary and DATA headers of the input are preserved byte for byte in [MUSE-headers.bin](MUSE-headers.bin). No meshes, assets or software from E0102-VR are incorporated.

**Observation.** [Chandra X-rays](https://chandra.harvard.edu/photo/2018/e0102/more.html), NASA/CXC/ESO/F.Vogt et al. The [unmodified X-ray image](https://chandra.harvard.edu/photo/2018/e0102/e0102_xray.jpg) is credited separately under the Chandra policy above. It shows a different tracer and is neither an input to nor a texture on the optical reconstruction.

**Reproduction.** Obtain [the ESO data file](https://dataportal.eso.org/dataPortal/file/ADP.2017-06-19T13:08:47.981?download=true). Reading the first 119 MiB suffices, because the relevant planes of the first science extension are at the beginning. Run `node scripts/build-e0102.cjs path/to/input.fits` and `node scripts/check-remnant-flight.cjs`. The output consists of a one-line JSON header followed by a single-channel 8-bit field in XYZ order with X contiguous, compressed using gzip.

**Method and limits.** The display estimates the locations of faster oxygen-emitting ejecta from the MUSE [O III] 5007 Å profile, following the physical assumptions described by [Vogt et al.](https://arxiv.org/abs/1611.03862) and [Baracaglia & Vogt](https://arxiv.org/abs/1911.04500). This independent educational processing does not reproduce the authors' reduction or fit the dynamics.

- The crop is centered on the FITS reference pixel. North is up and east to the left from the starting viewpoint. At 62 kpc a 0.2 arcsecond spatial sample corresponds to about 0.060 pc.
- A median background spectrum outside 124 pixels provides local reference peaks near 5009.56 and 4961.59 Å. Per-pixel sidebands estimate a linear continuum. Strong continua and contaminated channels within 3.3 Å of either narrow peak are excluded. The missing bands are a processing mask, not physical gaps.
- Starting on the red side, subtract a first-order estimate of 4959 overlap from the 5007 signal at the corresponding velocity using a [2.98 line ratio](https://doi.org/10.1046/j.1365-8711.2000.03184.x). This is approximate. Continuum residuals, weak lines, noise and blending can remain.
- Convert the Doppler offset relative to the local reference to a line-of-sight speed using the nonrelativistic approximation. At 2,050 years of free expansion the 1.25 Å spectral increment corresponds to about 0.157 pc in estimated depth. Deceleration, asymmetric ejecta and uncertainties in age and reference velocity limit this estimate.
- Apply a short spatial smoothing kernel, crop to 256 × 256 × 112 cells, suppress faint residuals and logarithmically encode the remainder. The three highlighted intensities are display levels. Blue indicates material approaching relative to the local background and orange indicates receding material, even from behind. The data do not define all gas in the remnant, a true color view or a density measurement.
