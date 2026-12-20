# icons.py: turns the game's item pictures into small WebP files for the wiki.
#
#   python tools/urworld/icons.py <path to the Urworld repo>
#
# The game renders a 96 px picture of every item in Blender
# (packs/basegame/icons/<item>.png). This writes them as WebP to
# site/client/public/urworld/images/items/<item-slug>.webp, about 1.4 KB each,
# and removes pictures of items that are gone. Run it before build.mjs, which
# shows a picture where one exists and the item's colour where not.
# Needs Pillow (pip install pillow).

import os
import sys

from PIL import Image

if len(sys.argv) != 2:
    sys.exit('Usage: python tools/urworld/icons.py <path to the Urworld repo>')

src = os.path.join(sys.argv[1], 'packs', 'basegame', 'icons')
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', '..', 'site', 'client', 'public', 'urworld', 'images', 'items')
os.makedirs(out, exist_ok=True)

wanted = set()
for name in sorted(os.listdir(src)):
    if not name.endswith('.png') or name.startswith('example_'):
        continue
    target = name[:-4].replace('_', '-') + '.webp'
    wanted.add(target)
    Image.open(os.path.join(src, name)).save(os.path.join(out, target), 'WEBP', quality=82, method=6)

for name in os.listdir(out):
    if name not in wanted:
        os.remove(os.path.join(out, name))

print(f'{len(wanted)} item pictures in {os.path.normpath(out)}')
