"""assets/mascot-source/valluvar.png -> the mascot pictures in public/mascot/

  valluvar.webp                 the whole picture (used if the parts cannot load)
  puppet/body|arm|head.webp     the picture cut into three parts that move on their own
  puppet/puppet.json            where each part sits and where it turns

Trims the empty border, shaves the coloured fringe left by background removal and shrinks
the pictures for low-end phones.   Run:  python scripts/make_mascot.py
(needs Pillow, numpy and opencv-python)
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

SOURCE = 'assets/mascot-source/valluvar.png'
OUT = 'public/mascot'
HEIGHT = 768

# ---- where to cut, in pixels of the source picture ----
# The head: everything dark (hair, beard) below y=380, plus the whole face above it.
HEAD_ROI = np.array([(330, 0), (800, 0), (800, 520), (330, 520)], np.int32)
HEAD_FACE_ABOVE = 380
HEAD_DARK_VALUE = 125
HEAD_PIVOT = (590, 440)  # the neck, hidden behind the beard
# The open-handed arm, cut along the armpit crease. A strip of the body is repeated in the arm
# so that no seam shows when it swings.
ARM_ROI = np.array([(120, 380), (446, 380), (462, 520), (462, 585), (440, 600), (120, 600)], np.int32)
ARM_OVERLAP = 12
ARM_PIVOT = (430, 500)  # the shoulder


def polygon_mask(shape, polygon):
    mask = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(mask, [polygon], 255)
    return mask


def clean(image):
    """drop faint leftovers and pull the edge in by 2px, which removes the coloured fringe"""
    rgba = np.array(image.convert('RGBA'))
    alpha = np.where(rgba[..., 3] < 128, 0, rgba[..., 3]).astype(np.uint8)
    alpha = cv2.erode(alpha, np.ones((5, 5), np.uint8))
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.8)
    rgba[..., 3] = alpha
    return rgba


def head_mask(rgba):
    hsv = cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2HSV)
    dark = hsv[..., 2] < HEAD_DARK_VALUE
    rows = np.arange(rgba.shape[0])[:, None]
    wanted = dark | (rows < HEAD_FACE_ABOVE)
    mask = (wanted & (polygon_mask(rgba.shape, HEAD_ROI) > 0) & (rgba[..., 3] > 0)).astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    # keep the one big piece
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return ((labels == biggest) * 255).astype(np.uint8)


def arm_mask(rgba, head):
    mask = polygon_mask(rgba.shape, ARM_ROI)
    reach = cv2.dilate(mask, np.ones((2 * ARM_OVERLAP + 1, 1), np.uint8))  # fatten sideways only
    reach = cv2.dilate(reach, cv2.getStructuringElement(cv2.MORPH_RECT, (2 * ARM_OVERLAP + 1, 1)))
    layer = ((reach > 0) & (rgba[..., 3] > 0) & (head == 0)).astype(np.uint8) * 255
    return layer, ((mask > 0) & (rgba[..., 3] > 0) & (head == 0)).astype(np.uint8) * 255


def soften(mask):
    return cv2.GaussianBlur(mask, (0, 0), 0.9)


def make_layers(rgba):
    head = head_mask(rgba)
    arm_layer, arm_cut = arm_mask(rgba, head)

    head_layer = rgba.copy()
    head_layer[..., 3] = np.minimum(rgba[..., 3], soften(head))

    arm = rgba.copy()
    arm[..., 3] = np.minimum(rgba[..., 3], soften(arm_layer))

    # body: everything else. The head and the arm are lifted out; the patch of chest that the
    # beard hid is painted in from its surroundings, so nothing is missing when the head tilts.
    body = rgba.copy()
    hole = cv2.dilate(head, np.ones((7, 7), np.uint8))
    chest = np.zeros_like(hole)
    chest[400:560, 400:720] = 255
    fill = (hole > 0) & (chest > 0)
    inpainted = cv2.inpaint(
        np.ascontiguousarray(rgba[..., :3]), fill.astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA
    )
    body[..., :3] = np.where(fill[..., None], inpainted, body[..., :3])
    keep = ~((hole > 0) & ~(chest > 0))  # above the shoulders the head leaves only sky
    body_alpha = np.where(keep, rgba[..., 3], 0)
    # the part of the chest under the beard is body, whatever it was in the original
    body_alpha = np.where(fill, 255, body_alpha)
    body_alpha = np.where(arm_cut > 0, 0, body_alpha)
    body[..., 3] = body_alpha.astype(np.uint8)
    return {'body': body, 'arm': arm, 'head': head_layer}


def main():
    os.makedirs(f'{OUT}/puppet', exist_ok=True)
    rgba = clean(Image.open(SOURCE))
    box = Image.fromarray(rgba).getchannel('A').getbbox()
    scale = HEIGHT / (box[3] - box[1])
    size = (round((box[2] - box[0]) * scale), HEIGHT)

    def fit(array):
        return Image.fromarray(array).crop(box).resize(size, Image.LANCZOS)

    whole = fit(rgba)
    whole.save(f'{OUT}/valluvar.webp', 'WEBP', quality=88, method=6)
    print('valluvar.webp', whole.size)

    pivots = {'body': (size[0] / 2, size[1]), 'arm': ARM_PIVOT, 'head': HEAD_PIVOT}
    manifest = {'size': list(size), 'layers': []}
    for name, array in make_layers(rgba).items():
        image = fit(array)
        bounds = image.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        x, y, x2, y2 = bounds
        image.crop(bounds).save(f'{OUT}/puppet/{name}.webp', 'WEBP', quality=88, method=6)
        pivot = pivots[name]
        if name != 'body':
            pivot = ((pivot[0] - box[0]) * scale, (pivot[1] - box[1]) * scale)
        manifest['layers'].append(
            {
                'name': name,
                'file': f'{name}.webp',
                'box': [x, y, x2 - x, y2 - y],
                'pivot': [round(pivot[0], 1), round(pivot[1], 1)],
            }
        )
        print(name, bounds)
    with open(f'{OUT}/puppet/puppet.json', 'w') as f:
        json.dump(manifest, f)
        f.write('\n')


if __name__ == '__main__':
    main()
