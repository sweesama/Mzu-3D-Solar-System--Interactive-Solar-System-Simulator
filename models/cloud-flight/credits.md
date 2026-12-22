# Nebula flight data

The three .bin files contain **derived data**. The .webp tiles are views rendered from those files. The photographs are separate observations and are never mapped onto the volume. No sky orientation, absolute brightness, internal emission field, stellar positions or true color is inferred from a photograph.

## Homunculus

Steffen, W., Teodoro, M., Madura, T., et al. (2014). [NASA SVS model description and credit](https://svs.gsfc.nasa.gov/11568/), [paper](https://ntrs.nasa.gov/api/citations/20140017176/downloads/20140017176.pdf), [NASA 3D Resources](https://science.nasa.gov/3d-resources/eta-carinae-homunculus-nebula/).

The published model constrains the geometry of the H₂-emitting shell from spatially resolved Doppler velocities. The calculation depends on an expansion model. The viewer voxelizes the 17,101 triangles of the [printable model](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/printable/eta-carinae-homunculus-nebula/Eta%20Carinae%20Homunculus%20Nebula.stl) onto an isotropic grid and broadens the surface with a small display kernel. Values are surface weights. Neither thickness, gaps in the rendering nor the apparently empty cavity measure gas density. Display units are normalized.

## Orion and Rosette

T. E. Dharmawardena, C. A. L. Bailer-Jones, M. Fouesneau, D. Foreman-Mackey, P. Coronica, T. Colnaghi, T. Müller and J. Henshaw (2022), *The three-dimensional structure of Galactic molecular cloud complexes out to 2.5 kpc*. [Paper](https://arxiv.org/abs/2210.03615), [Zenodo v1, DOI 10.5281/zenodo.7061955](https://zenodo.org/records/7061955), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

These are spatial estimates from stellar extinction and distances. They do not trace the glow of a specific nebula. They are smoothed, uncertain and limited by the input sight lines. The viewer makes no inference about structures below the resolution of the reconstruction.

The conversion crops the DATA extension of each dendrogram FITS file about two peaks, permutes and flips axes, preserves physical spacing and encodes log10(mag/pc) over [-3.8, -0.7] in 254 intervals. Byte 0 marks missing data. The display range is clipped at both ends. Endpoints are not detection limits. The readout interpolates the quantized logarithms at the camera, omits samples touching missing data, and excludes uncertainties. The color scales are specific to each cloud. Translucent layers emphasize intervals of 0.2 dex. Fading the near field and cut edges improves visibility. Compare local readouts rather than apparent brightness.

The display axes are (-Galactic X, Galactic Z, Galactic Y). The width shown in pc is the longest dimension of the crop, not an estimate of the total size of the complex. The guide uses two distinct local peaks from the published CSVs inside each crop. They are camera stops, not identified individual stars or the locations of the photos.

## Independent reference photographs

All three JPEGs are unmodified [ESO releases](https://www.eso.org/public/outreach/copyright/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- [ESO/G. Weigelt](https://www.eso.org/public/images/eso1637a/) · Eta Carinae at three scales. The NACO view of the Homunculus is in the middle panel.
- [ESO/VISION survey](https://www.eso.org/public/images/eso1701a/) · VISTA view of Orion A, part of the larger complex.
- [ESO](https://www.eso.org/public/images/potw1847a/) · VLT/FORS2 view of part of the Rosette Nebula.

## Rebuilding the compressed volumes

Download the NASA STL as `homunculus.stl` and extract the relevant members of Orion.zip and Rosette.zip from the Zenodo record into a source directory outside the website.

```
homunculus.stl
Orion/Orion_Dendrogram.fits
Orion/Orion_Dendrogram_Parameters.csv
Orion/Density_Cart300grid/{x,y,z}_bounds_pred.pkl.npy
Rosette/Rose_Dendrogram.fits
Rosette/Rosette_Dendrogram_Parameters.csv
Rosette/Density_Cart300grid/{x,y,z}_bounds_pred.pkl.npy
```

Run `node scripts/build-cloud-flight.cjs <source-directory>`. An absent target is skipped. The script cross-checks each field maximum against the corresponding independent catalogue entry before saving it. Each gzip file consists of a one-line JSON header followed by an R8 field with the first display axis varying fastest. Run `node scripts/check-cloud-flight.cjs` with the site's browser test dependencies to verify the four peak readings, route, controls and fallback.
