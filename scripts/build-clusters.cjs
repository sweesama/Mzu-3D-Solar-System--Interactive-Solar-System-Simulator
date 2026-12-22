'use strict';

/*
 * Build the compact open-cluster asset used by the stage-17 renderer.
 *
 * The default mode downloads two bounded tables from the CDS VizieR mirror.
 * For an offline/reproducible rebuild, save those responses first and pass
 * --source-dir=<directory>; the directory must contain cluster-4423.csv,
 * cluster-4424.csv, members-4423.csv and members-4424.csv.
 *
 * Hunt & Reffert's catalogue is a Gaia DR3-derived membership catalogue.  We
 * intentionally keep the source Gaia identifiers as strings: a Gaia DR3
 * source_id is a 64-bit integer and must not be rounded by JavaScript.
 */

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const OUTPUT = path.join(ROOT, 'models', 'clusters', 'pleiades-hyades.json');
const SOURCE_BASE = 'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv';
const CATALOG = 'J/A+A/673/A114';

const TARGETS = [
    {
        id: 4423,
        commonName: 'Pleiades',
        aliases: ['M45', 'Melotte 22', 'Seven Sisters'],
        description: 'Pleiades open cluster'
    },
    {
        id: 4424,
        commonName: 'Hyades',
        aliases: ['Melotte 25', 'Collinder 50', 'Taurus Moving Cluster'],
        description: 'Hyades open cluster'
    }
];

const MEMBER_COLUMNS = [
    'Name', 'ID', 'GaiaDR3', 'Prob', 'RA_ICRS', 'DE_ICRS', 'Plx',
    'pmRA', 'pmDE', 'Gmag', 'BPmag', 'RPmag', 'inrt'
];
const CLUSTER_COLUMNS = [
    'Name', 'ID', 'AllNames', 'N', 'RA_ICRS', 'DE_ICRS', 'Plx', 'dist50', 'rtotpc'
];

function readArg(name) {
    const prefix = `${name}=`;
    const argument = process.argv.find(value => value.startsWith(prefix));
    return argument ? argument.slice(prefix.length) : null;
}

function quoteUrlForSource(table, id) {
    const params = [
        '-source=' + encodeURIComponent(`${CATALOG}/${table}`),
        '-out.max=5000',
        `-out=${table === 'members' ? MEMBER_COLUMNS.join(',') : CLUSTER_COLUMNS.join(',')}`,
        '-out.form=CSV',
        `ID=${id}`
    ];
    // VizieR's ASU grammar expects the final constraint as a bare parameter.
    // Encoding the equals sign keeps URL parsers from treating it as a key/value
    // pair before it reaches the service.
    params[params.length - 1] = `ID%3D${id}`;
    return `${SOURCE_BASE}?${params.join('&')}`;
}

function parseCsvResponse(text, expectedHeader) {
    const lines = String(text).split(/\r?\n/);
    const headerIndex = lines.findIndex(line => line.trimStart().startsWith(`${expectedHeader.join(';')}`));
    assert.ok(headerIndex >= 0, `VizieR response is missing ${expectedHeader.join(';')} header`);
    const header = lines[headerIndex].trim().split(';').map(value => value.trim());
    assert.deepEqual(header, expectedHeader, `Unexpected VizieR columns: ${header.join(',')}`);
    // ASU CSV responses include a units row and a fixed-width separator row.
    return lines.slice(headerIndex + 3)
        .map(line => line.trimEnd())
        .filter(line => line && !/^[-; ]+$/.test(line))
        .map(line => {
            const values = line.split(';');
            assert.equal(values.length, expectedHeader.length, `Malformed CSV row: ${line.slice(0, 120)}`);
            return Object.fromEntries(expectedHeader.map((column, index) => [column, values[index].trim()]));
        });
}

function number(value, name) {
    const result = Number(value);
    assert.ok(Number.isFinite(result), `Invalid ${name}: ${value}`);
    return result;
}

function rounded(value, digits = 6) {
    return Number(value.toFixed(digits));
}

function quantile(values, fraction) {
    const sorted = [...values].sort((a, b) => a - b);
    const index = (sorted.length - 1) * fraction;
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    if (lower === upper) return sorted[lower];
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

function vectorDot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function sphericalToCartesian(ra, dec, distance) {
    const cosDec = Math.cos(dec);
    return [
        distance * cosDec * Math.cos(ra),
        distance * cosDec * Math.sin(ra),
        distance * Math.sin(dec)
    ];
}

async function fetchText(url) {
    if (typeof fetch !== 'function') {
        throw new Error('Node 18 or newer is required to fetch the VizieR tables');
    }
    const response = await fetch(url, { headers: { 'user-agent': '3d-solar-system-cluster-builder/1.0' } });
    if (!response.ok) throw new Error(`VizieR request failed (${response.status}): ${url}`);
    return response.text();
}

async function loadSource(sourceDir, fileName, url) {
    if (sourceDir) {
        const file = path.resolve(sourceDir, fileName);
        assert.ok(fs.existsSync(file), `Missing offline source ${file}`);
        return fs.readFileSync(file, 'utf8');
    }
    console.log(`Downloading ${url}`);
    return fetchText(url);
}

function makeCluster(target, metadata, memberRows) {
    assert.equal(number(metadata.ID, 'cluster ID'), target.id);
    const cluster = {
        id: target.id,
        name: target.commonName,
        catalogName: metadata.Name,
        aliases: target.aliases,
        allNames: metadata.AllNames.split(',').map(value => value.trim()).filter(Boolean),
        catalogMemberCount: number(metadata.N, 'catalog member count'),
        center: {
            raDeg: rounded(number(metadata.RA_ICRS, 'cluster RA'), 8),
            decDeg: rounded(number(metadata.DE_ICRS, 'cluster Dec'), 8),
            meanParallaxMas: rounded(number(metadata.Plx, 'cluster parallax'), 8),
            distancePc: rounded(number(metadata.dist50, 'cluster distance'), 5),
            // VizieR calls this column rtotpc (total radius). It is not a
            // formal tidal-radius measurement, so keep that distinction in
            // the public interface.
            totalRadiusPc: rounded(number(metadata.rtotpc, 'total radius'), 5)
        }
    };

    const centerRa = cluster.center.raDeg * Math.PI / 180;
    const centerDec = cluster.center.decDeg * Math.PI / 180;
    const cosDec = Math.cos(centerDec);
    const lineOfSight = [cosDec * Math.cos(centerRa), cosDec * Math.sin(centerRa), Math.sin(centerDec)];
    // x = east on the sky, y = north on the sky, z = farther from the Sun.
    const east = [-Math.sin(centerRa), Math.cos(centerRa), 0];
    const north = [-Math.sin(centerDec) * Math.cos(centerRa), -Math.sin(centerDec) * Math.sin(centerRa), cosDec];
    const centerPosition = sphericalToCartesian(centerRa, centerDec, cluster.center.distancePc);

    const stars = [];
    const seen = new Set();
    for (const row of memberRows) {
        const probability = number(row.Prob, 'membership probability');
        const inTidalRadius = row.inrt.toLowerCase() === 'true';
        const parallaxMas = number(row.Plx, 'stellar parallax');
        const raDeg = number(row.RA_ICRS, 'stellar RA');
        const decDeg = number(row.DE_ICRS, 'stellar Dec');
        const gaiaSourceId = row.GaiaDR3;
        const gMag = number(row.Gmag, 'G magnitude');
        const bpMag = number(row.BPmag, 'BP magnitude');
        const rpMag = number(row.RPmag, 'RP magnitude');
        // Keep a high-confidence, in-radius sample with complete optical data.
        if (probability < 0.70 || !inTidalRadius || parallaxMas <= 0 ||
            !gaiaSourceId || seen.has(gaiaSourceId)) continue;
        seen.add(gaiaSourceId);

        const distancePc = 1000 / parallaxMas;
        const position = sphericalToCartesian(raDeg * Math.PI / 180, decDeg * Math.PI / 180, distancePc);
        const delta = position.map((value, index) => value - centerPosition[index]);
        stars.push({
            gaiaSourceId,
            raDeg: rounded(raDeg, 8),
            decDeg: rounded(decDeg, 8),
            parallaxMas: rounded(parallaxMas, 8),
            distancePc: rounded(distancePc, 5),
            pmRaMasYr: rounded(number(row.pmRA, 'proper motion RA'), 5),
            pmDecMasYr: rounded(number(row.pmDE, 'proper motion Dec'), 5),
            gMag: rounded(gMag, 4),
            bpMag: rounded(bpMag, 4),
            rpMag: rounded(rpMag, 4),
            bpRp: rounded(bpMag - rpMag, 4),
            membershipProbability: rounded(probability, 8),
            withinTidalRadius: true,
            // Cartesian offsets are parsecs from the catalogue centre. They are
            // not a fit to a bound-cluster orbit; they only expose the measured
            // parallax depth and the sky-plane offsets for navigation.
            positionPc: {
                x: rounded(vectorDot(delta, east), 5),
                y: rounded(vectorDot(delta, north), 5),
                z: rounded(vectorDot(delta, lineOfSight), 5)
            }
        });
    }

    assert.ok(stars.length, `${target.description} produced no selected stars`);
    const parallax = stars.map(star => star.parallaxMas);
    const distance = stars.map(star => star.distancePc);
    cluster.selectedMemberCount = stars.length;
    cluster.selection = {
        membershipProbabilityAtLeast: 0.70,
        withinTidalRadius: true,
        requiredFields: ['GaiaDR3', 'RA_ICRS', 'DE_ICRS', 'Plx', 'pmRA', 'pmDE', 'Gmag', 'BPmag', 'RPmag'],
        distanceMethod: '1000 / parallaxMas',
        sourceEpoch: '2016.0'
    };
    cluster.statistics = {
        parallaxMas: {
            p05: rounded(quantile(parallax, 0.05), 6),
            median: rounded(quantile(parallax, 0.50), 6),
            p95: rounded(quantile(parallax, 0.95), 6)
        },
        distancePc: {
            p05: rounded(quantile(distance, 0.05), 5),
            median: rounded(quantile(distance, 0.50), 5),
            p95: rounded(quantile(distance, 0.95), 5)
        }
    };
    cluster.stars = stars;
    return cluster;
}

async function main() {
    const sourceDir = readArg('--source-dir');
    const clusters = [];
    for (const target of TARGETS) {
        const clusterUrl = quoteUrlForSource('clusters', target.id);
        const membersUrl = quoteUrlForSource('members', target.id);
        const clusterText = await loadSource(sourceDir, `cluster-${target.id}.csv`, clusterUrl);
        const memberText = await loadSource(sourceDir, `members-${target.id}.csv`, membersUrl);
        const clusterRows = parseCsvResponse(clusterText, CLUSTER_COLUMNS);
        const memberRows = parseCsvResponse(memberText, MEMBER_COLUMNS);
        assert.equal(clusterRows.length, 1, `Expected one cluster row for ${target.id}`);
        clusters.push(makeCluster(target, clusterRows[0], memberRows));
    }

    const asset = {
        schema: '3dss.cluster-stars.v1',
        coordinateFrame: {
            origin: 'Hunt & Reffert cluster-table centre at distance dist50',
            x: 'east on the sky (increasing RA at the centre)',
            y: 'north on the sky (increasing Dec)',
            z: 'away from the Sun (positive line-of-sight depth)',
            units: 'parsecs'
        },
        sources: {
            catalogue: {
                title: 'Improving the open cluster census. II. An all-sky cluster catalogue with Gaia DR3',
                authors: ['Emily L. Hunt', 'Sabine Reffert'],
                paper: 'https://doi.org/10.1051/0004-6361/202346285',
                bibcode: '2023A&A...673A.114H',
                arxiv: 'https://arxiv.org/abs/2303.13424',
                vizier: 'https://vizier.cfa.harvard.edu/viz-bin/VizieR-3?-source=J%2FA%2BA%2F673%2FA114',
                dataDoi: 'https://doi.org/10.26093/cds/vizier/bc-n1/lbbe',
                tables: {
                    clusters: `${SOURCE_BASE}?-source=J%2FA%2BA%2F673%2FA114%2Fclusters`,
                    members: `${SOURCE_BASE}?-source=J%2FA%2BA%2F673%2FA114%2Fmembers`
                }
            },
            gaia: {
                release: 'Gaia DR3',
                mission: 'https://www.cosmos.esa.int/gaia',
                credit: 'ESA/Gaia/DPAC',
                license: 'CC BY-NC 3.0 IGO',
                licenseUrl: 'https://www.cosmos.esa.int/web/gaia-users/license',
                note: 'Commercial use requires ESA authorization; see models/clusters/credits.md.'
            },
            vizier: {
                serviceDoi: 'https://doi.org/10.26093/cds/vizier',
                rightsUri: 'https://cds.unistra.fr/vizier-org/licences_vizier.html'
            }
        },
        clusters
    };

    fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
    fs.writeFileSync(OUTPUT, JSON.stringify(asset, null, 2) + '\n');
    console.log(`Wrote ${OUTPUT}`);
    for (const cluster of clusters) {
        console.log(`${cluster.name}: ${cluster.selectedMemberCount}/${cluster.catalogMemberCount} selected members`);
    }
}

main().catch(error => {
    console.error(error.stack || error);
    process.exitCode = 1;
});
