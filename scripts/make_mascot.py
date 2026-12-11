"""assets/mascot-source/valluvar.png -> public/mascot/valluvar.webp

Trims the empty border, shaves the coloured fringe left by background removal and
shrinks the picture for low-end phones.  Run:  python scripts/make_mascot.py
"""
from PIL import Image, ImageFilter

SOURCE = 'assets/mascot-source/valluvar.png'
TARGET = 'public/mascot/valluvar.webp'
HEIGHT = 768

image = Image.open(SOURCE).convert('RGBA')
# drop faint leftovers, then pull the edge in by 2px
alpha = image.getchannel('A').point(lambda a: 0 if a < 128 else a)
alpha = alpha.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
image.putalpha(alpha)
image = image.crop(alpha.getbbox())
image = image.resize((round(image.width * HEIGHT / image.height), HEIGHT), Image.LANCZOS)
image.save(TARGET, 'WEBP', quality=88, method=6)
print(TARGET, image.size)
