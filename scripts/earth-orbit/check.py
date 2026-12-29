"""Offline reproducibility check. Never writes into the application.
Pass the directory containing the five original files listed in models/earth/README.md.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from hashlib import sha256
import argparse, subprocess, sys

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('source',type=Path)
args=parser.parse_args()
here=Path(__file__).resolve().parent
target=here.parent.parent/'models'/'earth'
with TemporaryDirectory() as folder:
    data=Path(folder)/'earth'
    for program,params in [
        ('surface.py',[args.source,data]),
        ('cumulus.py',[data/'puffs.bin']),
        ('lights.py',[args.source/'BlackMarble_2016_3km_gray.jpg',data/'cities.bin'])
    ]:
        subprocess.run([sys.executable,here/program,*params],check=True)
    for name in ('day.webp','coverage.webp','relief.bin','cities.bin','puffs.bin'):
        blob=(data/name).read_bytes()
        digest=sha256(blob).hexdigest()
        if blob!=(target/name).read_bytes():
            raise ValueError('Rebuild differs for '+name+' ('+digest+'). Check tool versions and SRI.')
        print('Verified',name,len(blob),digest)
