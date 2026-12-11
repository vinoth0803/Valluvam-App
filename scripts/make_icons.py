"""Generate placeholder app icons (palm-leaf manuscript on a sunset disc).
Replace assets/icon.png with the real mascot art later and re-run `npm run assets`."""
import sys
from PIL import Image, ImageDraw, ImageFilter

root = sys.argv[1]

def icon(size, pad=0.0, rounded=True):
    S = 1024
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    bg = (42, 26, 12, 255)
    if rounded:
        d.rounded_rectangle([0, 0, S, S], radius=220, fill=bg)
    else:
        d.rectangle([0, 0, S, S], fill=bg)
    c, r = S / 2, S * (0.36 - pad * 0.36)
    # sun glow
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([c - r * 1.15, c - r * 1.15, c + r * 1.15, c + r * 1.15], fill=(255, 190, 90, 120))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(40)))
    d = ImageDraw.Draw(im)
    d.ellipse([c - r, c - r, c + r, c + r], fill=(247, 183, 51, 255), outline=(255, 226, 150, 255), width=int(S * 0.012))
    # palm leaf (olai) manuscript
    lw, lh = r * 1.7, r * 0.62
    leaf = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ld = ImageDraw.Draw(leaf)
    box = [c - lw / 2, c - lh / 2, c + lw / 2, c + lh / 2]
    ld.rounded_rectangle([box[0], box[1] + 14, box[2], box[3] + 14], radius=lh / 2, fill=(160, 100, 30, 255))
    ld.rounded_rectangle(box, radius=lh / 2, fill=(255, 244, 214, 255), outline=(140, 80, 12, 255), width=10)
    for i, yy in enumerate((-0.18, 0.02, 0.22)):
        y = c + yy * lh
        x0 = box[0] + lh * 0.45
        x1 = box[2] - lh * (0.45 if i < 2 else 1.1)
        ld.line([x0, y, x1, y], fill=(110, 60, 15, 255), width=14)
    ld.ellipse([c - 16, c - lh * 0.42 - 16, c + 16, c - lh * 0.42 + 16], fill=(140, 80, 12, 255))
    leaf = leaf.rotate(-14, resample=Image.BICUBIC, center=(c, c))
    im.alpha_composite(leaf)
    return im.resize((size, size), Image.LANCZOS)

icon(192).save(f"{root}/public/icons/icon-192.png")
icon(512).save(f"{root}/public/icons/icon-512.png")
icon(512, pad=0.18, rounded=False).save(f"{root}/public/icons/icon-maskable-512.png")
icon(1024, rounded=False).save(f"{root}/assets/icon-only.png")
icon(1024, pad=0.3, rounded=False).save(f"{root}/assets/icon-foreground.png")
Image.new("RGBA", (1024, 1024), (42, 26, 12, 255)).save(f"{root}/assets/icon-background.png")
# splash: icon centered on dark background
sp = Image.new("RGBA", (2732, 2732), (42, 26, 12, 255))
sp.alpha_composite(icon(700, rounded=True), (1016, 1016))
sp.save(f"{root}/assets/splash.png")
sp.save(f"{root}/assets/splash-dark.png")
print("icons ok")
