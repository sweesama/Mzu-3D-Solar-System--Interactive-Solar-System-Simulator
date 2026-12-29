"""Rebuild the optional desktop volume from the public STL and repository JPEGs.

Run from a checkout with the positions reference file as the only argument.
Default mode checks the unpacked assets without modifying the working tree.
--write replaces only models/pillars/{nebula,webb-peaks}.bin after validation.
See models/pillars/README.md for attribution, exact inputs and environment.
"""
import argparse
import gzip
import hashlib
import os
from pathlib import Path
import struct
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
MODEL = ROOT / 'models' / 'pillars'
SOURCE = '7895b0b7446b5793e51b4bc560f6a90b26ef8cfef70fcc39ef5017616f5d4489'
FIELDS = [
    ('tide-core', 160*256*208*4, 'c73eb4d3df7325b13f5d6bd1248bd2deb385c1a09347b1cd42c17fc9d302031f'),
    ('tide-sky', 112*128*96*4, 'd38970549597e7b174c6cdcc980672cf3a218e99929a10d5ad510533672fbc64'),
    ('current', 64**3*4, '05d704c7916f7e96eaa85ac4853da18183c5b4e785799faf1df0e1de0ed38e30'),
]
AXES = '5e651c142a79c2d620da498463156c70c169f4017d45b0b0f4bcc138e75cc038'
PEAKS = 'b1344b2a2cd48aaa80cffcc80dd25065d6869e676049c0b0d1a9d43584d47148'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def checked(data, size, expected, name):
    if len(data) != size or digest(data) != expected:
        raise ValueError(f'{name} differs: {len(data)} bytes, SHA-256 {digest(data)}')
    print(name, size, digest(data), flush=True)
    return data

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('positions', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    if sys.byteorder != 'little':
        parser.error('Use a little-endian host to read the binary STL')
    stl = args.positions.resolve()
    checked(stl.read_bytes(), 36858584, SOURCE, 'positions.stl')
    env = dict(os.environ)
    env.setdefault('OMP_NUM_THREADS', '4')
    with tempfile.TemporaryDirectory(prefix='m16-') as tmp:
        out = Path(tmp)
        subprocess.run([sys.executable, HERE/'tensor.py',
                        ROOT/'textures/nurseries', 'directions.i8'], cwd=out, check=True)
        checked((out/'directions.i8').read_bytes(), 114*121*2, AXES, 'orientations')
        for name, inputs in [('shape', [stl, 'shape.f32']),
                             ('bake', ['shape.f32', 'tide', 'directions.i8']),
                             ('current', ['current'])]:
            program = out / (name + '-build')
            subprocess.run([os.environ.get('CXX', 'g++'), '-std=c++17', '-O3',
                            '-ffp-contract=off', '-fopenmp', '-Wall', '-Wextra',
                            HERE / (name+'.cpp'), '-o', program], cwd=out, check=True)
            subprocess.run([program, *inputs], cwd=out, env=env, check=True)
        subprocess.run([sys.executable, HERE/'lights.py',
                        ROOT/'textures/nurseries/weic2218d.jpg', 'peaks.gz'], cwd=out, check=True)
        fields = [checked((out/name).read_bytes(), size, expected, name)
                  for name, size, expected in FIELDS]
        peaks = checked(gzip.decompress((out/'peaks.gz').read_bytes()), 11701*8, PEAKS, 'peaks')
        header = struct.pack('<4s3I', b'M16E', *(len(b) for b in fields))
        for name, data in [('nebula.bin', header+b''.join(fields)), ('webb-peaks.bin', peaks)]:
            dest = MODEL / name
            if args.write:
                with dest.open('wb') as f, gzip.GzipFile(filename='', mode='wb', compresslevel=6,
                                                        mtime=0, fileobj=f) as stream:
                    stream.write(data)
            stored = dest.read_bytes()
            if gzip.decompress(stored) != data:
                raise ValueError(f'{dest} does not match the reconstruction')
            print(name, len(stored), digest(stored), 'unpacked', len(data), digest(data))

if __name__ == '__main__':
    main()
