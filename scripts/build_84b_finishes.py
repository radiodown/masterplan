"""Rebuild the local Three.js texture maps from the embedded photos in materials_84B.pdf.

Offline dependencies: PyMuPDF, Pillow, numpy. Dimensions in metres are in finishes84b.js.
"""
from io import BytesIO
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/assets/finishes84b"
OUT.mkdir(parents=True, exist_ok=True)
PDF = pymupdf.open(ROOT / "materials_84B.pdf")
RESAMPLE = Image.Resampling.LANCZOS
rng = np.random.default_rng(84)


def photo(xref):
    return Image.open(BytesIO(PDF.extract_image(xref)["image"])).convert("RGB")


def crop(image, bounds):
    return image.crop(tuple(round(v * s) for v, s in zip(bounds, image.size * 2)))


def save(name, image):
    image.save(OUT / (name + ".webp"), quality=91, method=6)


def swatch(name, xref, bounds, size):
    # Keep the photographed weave. Mirror the edges so adjacent repeats meet.
    sample = ImageOps.fit(crop(photo(xref), bounds), size, method=RESAMPLE)
    w, h = size
    pair = Image.new("RGB", (2 * w, 2 * h))
    pair.paste(sample, (0, 0))
    pair.paste(ImageOps.mirror(sample), (w, 0))
    pair.paste(ImageOps.flip(pair.crop((0, 0, 2 * w, h))), (0, h))
    save(name, pair)


def cells(image, cols, rows, inset=.018):
    return [crop(image, ((x+inset)/cols, (y+inset)/rows, (x+1-inset)/cols, (y+1-inset)/rows))
            for y in range(rows) for x in range(cols)]


def with_joints(patch, joint_px, depth, grout):
    rgb = np.asarray(patch, dtype=float)
    h, w = rgb.shape[:2]
    y, x = np.mgrid[0:h, 0:w] + .5
    edge = np.minimum(np.minimum(x, w-x), np.minimum(y, h-y))
    bevel = np.clip((edge - joint_px * .35) / max(.7, joint_px * .65), 0, 1)
    rgb = rgb + rng.uniform(-1.9, 1.9)
    color = grout + (rgb - grout) * bevel[:, :, None]
    grain = rgb.mean(2) - rgb.mean()
    height = 57 + depth * bevel + grain * .63
    return (Image.fromarray(np.uint8(np.clip(a, 0, 255))) for a in (color, height))


def tiles(name, samples, size, cols, rows, joint_px):
    w, h = size
    atlas = Image.new("RGB", (w * cols, h * rows))
    relief = Image.new("L", atlas.size)
    grout = np.asarray(samples[0].resize((1, 1)))[0, 0].astype(float) * .72
    for i in range(cols * rows):
        im = samples[i % len(samples)]
        if (i // len(samples) + i) % 3 == 1:
            im = ImageOps.mirror(im)
        if i % 3 == 2:
            im = ImageOps.flip(im)
        patch, bump = with_joints(ImageOps.fit(im, size, method=RESAMPLE), joint_px, 125, grout)
        pos = (i % cols * w, i // cols * h)
        atlas.paste(patch, pos)
        relief.paste(bump, pos)
    save(name, atlas)
    save(name + "-height", relief)


def standard_planks():
    board = photo(230)  # p.9, first row (standard engineered floor).
    w, h = 512, 64
    atlas = Image.new("RGB", (4*w, 12*h))
    relief = Image.new("L", atlas.size)
    grout = np.array([154, 151, 137])
    for row, shift in enumerate([0, 173, 348, 85, 274, 440, 134, 325, 54, 245, 419, 113]):
        for col in range(4):
            left, top = rng.integers(0, 120), rng.integers(0, 100)
            strip = board.crop((left, top, left + 700, top + 104)).resize((w, h), RESAMPLE)
            if rng.integers(2):
                strip = ImageOps.flip(strip)
            if rng.integers(2):
                strip = ImageOps.mirror(strip)
            patch, bump = with_joints(strip, .88, 100, grout)
            start = col * w + shift
            for x in (start, start-atlas.width):
                atlas.paste(patch, (x, row*h))
                relief.paste(bump, (x, row*h))
    save("standard-plank", atlas)
    save("standard-plank-height", relief)


def bathroom_relief(sample, cols, rows):
    # The existing bathroom atlases already contain the original p.7 photographs.
    im = Image.open(ROOT / "src/assets/bathroom" / (sample + ".webp")).convert("L")
    y, x = np.mgrid[0:im.height, 0:im.width] + .5
    w, h = im.width / cols, im.height / rows
    edge = np.minimum(np.minimum(x % w, w - x % w), np.minimum(y % h, h - y % h))
    bevel = np.clip((edge - .6) / 1.15, 0, 1)
    grain = np.asarray(im, dtype=float)
    save(sample + "-height", Image.fromarray(np.uint8(np.clip(57 + 125*bevel + (grain-grain.mean())*.63, 0, 255))))


# p.6–7. Extract individual tile faces so printed joints and product numbers
# do not become part of the stone. Each atlas has several faces and physical joints.
tiles("ir-villy-white", cells(photo(165), 4, 3, .035), (300, 300), 3, 3, 1.2)
art_faces = [im.transpose(Image.Transpose.ROTATE_90) for im in cells(photo(166), 3, 1, .025)]
tiles("ir-estona-bianco", art_faces, (608, 304), 3, 2, 1.35)
tiles("ir-sand-ivory", [crop(photo(189), (.016,.025,.98,.97))], (448, 224), 2, 3, 1.55)
bathroom_relief("ir-spo-white", 4, 4)
tiles("el-36lg", [crop(photo(192), (.045,.035,.975,.79))], (448, 224), 2, 3, 1.55)
bathroom_relief("el-7036", 2, 4)
tiles("ndd8454", cells(photo(194), 3, 1), (172, 172), 3, 3, 1.8)
swatch("entry-stone", 404, (.02,.03,.98,.97), (276, 108))
swatch("lv562", 405, (.02,.03,.98,.97), (180, 78))
swatch("pn54001puk", 79, (.035,.025,.965,.965), (280, 352))
swatch("calce-bianco", 190, (.025,.035,.965,.955), (360, 194))

# p.8–9. Avoid the type printed at the bottom of the source photos.
for name, xref in [("lx-r82187-2",207), ("seoul-360-2",208), ("lx-88244-6",209),
                   ("did-c5200-1",210), ("shinhan-10348-7",211)]:
    swatch(name, xref, (.06,.06,.84,.70), (256, 256))
swatch("p1mk5t", 234, (.08,.09,.88,.70), (300, 130))
standard_planks()
