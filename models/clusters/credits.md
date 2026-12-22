# Gaia DR3 open-cluster stars

`pleiades-hyades.json` is a derived, compact navigation asset for the 3D
explorer. It contains measured Gaia DR3 astrometry and photometry for two open
clusters, not an artist-created star field.

## Source and selection

The membership lists and cluster centres come from Emily L. Hunt and Sabine
Reffert, *Improving the open cluster census. II. An all-sky cluster catalogue
with Gaia DR3*, A&A 673, A114 (2023),
[doi:10.1051/0004-6361/202346285](https://doi.org/10.1051/0004-6361/202346285),
[arXiv:2303.13424](https://arxiv.org/abs/2303.13424). The machine-readable
tables are the corrected `J/A+A/673/A114/clusters` and
`J/A+A/673/A114/members` tables served by
[CDS VizieR](https://vizier.cfa.harvard.edu/viz-bin/VizieR-3?-source=J%2FA%2BA%2F673%2FA114).
The VizieR dataset DOI is
[10.26093/cds/vizier/bc-n1/lbbe](https://doi.org/10.26093/cds/vizier/bc-n1/lbbe).

The builder selects a star only when all of the following are true:

* the catalogue membership probability is at least `0.70`;
* the catalogue `inrt` flag is `True` (the catalogue's good-member / inside-
  tidal-radius flag);
* the parallax is finite and positive;
* Gaia source ID, ICRS position, proper motion, and G/BP/RP magnitudes are
  present.

This gives 529 of 1,721 catalogue members for the Pleiades (`ID=4423`,
`Melotte_22`) and 193 of 927 for the Hyades (`ID=4424`, `Melotte_25`). The
counts are deliberately recorded in the JSON so a renderer cannot mistake the
selected high-confidence subset for the complete membership list.

`RA_ICRS` and `DE_ICRS` are Gaia epoch 2016.0 ICRS coordinates. Distances in
the asset are the simple `1000 / parallaxMas` estimate. The reported 5th–95th
percentile ranges are a visualization uncertainty envelope, not formal errors:
the source table does not provide per-star parallax uncertainties in this
export. No radial velocities are available here, so the asset is a measured
3D snapshot, not an N-body or time-integrated cluster simulation.

For navigation, each star is converted to a heliocentric Cartesian position
and then expressed as a local offset from the catalogue centre. `positionPc.x`
is east on the sky, `.y` is north, and `.z` is positive away from the Sun. The
conversion preserves the individual parallax depth; it does not claim that
every selected member is gravitationally bound.

## Data rights and required credit

The Hunt & Reffert article is open access under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The selected
astrometric and photometric values originate in **Gaia DR3**. ESA's Gaia user
licence identifies Gaia data as **CC BY-NC 3.0 IGO** and asks users to credit
ESA/Gaia/DPAC. This website asset must therefore be treated as
non-commercial until the project obtains ESA authorization for any commercial
use (including monetized advertising, subscriptions, or paid products). See
the [official Gaia licence](https://www.cosmos.esa.int/web/gaia-users/license)
and [Gaia credit instructions](https://gea.esac.esa.int/archive/documentation/GDR3/Miscellaneous/sec_credit_and_citation_instructions/).

VizieR's catalogue record supplies a rights URI and requests citation of the
catalogue and the VizieR service. Keep this file and the source links with any
redistribution of the derived asset.

Suggested acknowledgement:

> This work has made use of data from the European Space Agency (ESA) mission
> Gaia, processed by the Gaia Data Processing and Analysis Consortium (DPAC).
> Funding for the DPAC has been provided by national institutions, in
> particular the institutions participating in the Gaia Multilateral Agreement.
> We also made use of the VizieR catalogue access tool, CDS, Strasbourg,
> France (DOI: 10.26093/cds/vizier), and the catalogue of Hunt & Reffert
> (2023A&A...673A.114H).

## Reproduction

From the repository root, with Node 18+:

```text
node scripts/build-clusters.cjs
```

The default command downloads only the two bounded VizieR queries used by the
asset. To rebuild offline from saved responses:

```text
node scripts/build-clusters.cjs --source-dir=./source-tables
```

The offline directory must contain `cluster-4423.csv`, `cluster-4424.csv`,
`members-4423.csv`, and `members-4424.csv`. The script validates the table
headers, cluster IDs, numeric fields, duplicate Gaia IDs, and non-empty
high-confidence selections before writing `models/clusters/pleiades-hyades.json`.
