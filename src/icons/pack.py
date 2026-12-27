# python3 src/icons/pack.py <folder of PNGs from render.mjs>  -> assets/services/<slug>-<dusk|dawn>.webp
import sys, glob, os
from PIL import Image
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/services'); os.makedirs(out, exist_ok=True)
for f in glob.glob(sys.argv[1] + '/*.png'):
    Image.open(f).convert('RGBA').resize((1040, 780), Image.LANCZOS).save(f'{out}/{os.path.basename(f)[:-4]}.webp', quality=80, method=6)
