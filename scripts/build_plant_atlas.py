"""Bake four species of leaf into the studio's shared color and surface atlases."""
from pathlib import Path

import numpy as np
from PIL import Image


OUTPUT = Path(__file__).resolve().parents[1] / "src/assets/plants"
TILE, PAD = 256, 4
SIZE = TILE - 2 * PAD
T, U = np.mgrid[1:0:complex(SIZE), 0:1:complex(SIZE)]
TAU = 2 * np.pi


def noise(rng, columns, rows):
    samples = Image.fromarray(rng.integers(0, 256, (rows, columns), dtype=np.uint8))
    return np.asarray(samples.resize((SIZE, SIZE), Image.Resampling.BICUBIC)) / 255 - .5


def mix(first, second, weight):
    a = np.asarray(first)
    return a + (np.asarray(second) - a) * np.clip(weight, 0, 1)[..., None]


def ridge(distance, width):
    return np.exp(-(distance / width) ** 2)


def leaf_tile(species, variant):
    rng = np.random.default_rng(5821 + species * 32 + variant)
    back = variant == 3
    cloud = noise(rng, 7, 11)
    fleck = noise(rng, 29, 46)
    grain = noise(rng, 111, 146)
    phase = rng.uniform(0, TAU)
    side = 2 * U - 1 - .018 * np.sin(T * TAU + phase) * np.sin(np.pi * T)
    edge = np.abs(side)
    midrib = ridge(side, .010 + .018 * (1 - T)) * (.98 - .53 * T)
    laterals = np.zeros_like(T)
    silver = np.zeros_like(T)
    if species == 1:
        # The veins of a peltate leaf radiate from the petiole insertion.
        dx, dz = 2 * U - 1, (T - .46) * 2
        radius, angle = np.hypot(dx, dz), np.arctan2(dx, dz)
        for i in range(9):
            ray = i * TAU / 9 + rng.uniform(-.14, .14) + (.12 + .17 * np.sin(i)) * radius
            delta = np.arctan2(np.sin(angle - ray), np.cos(angle - ray))
            laterals = np.maximum(laterals, ridge(radius * delta, .009 + .005 * (1 - radius)))
        laterals *= np.clip(1 - radius ** 1.7, 0, 1)
        midrib = ridge(radius, .048)
        edge = radius
    else:
        count = [9, 0, 18, 10][species]
        for direction in [-1, 1]:
            for i in range(count):
                base = (i + rng.uniform(-.23, .23)) / count - .07
                sweep = rng.uniform(.12, .23) * (1 - .35 * base)
                track = base + sweep * edge + .038 * np.sin(np.pi * edge)
                distance = T - track
                visible = (direction * side >= 0) * np.clip(1.25 - edge, 0, 1)
                laterals = np.maximum(laterals, visible * ridge(distance, rng.uniform(.0023, .0045)))
                if species == 3:
                    # Broken silver plumes run between successive lateral veins.
                    reach = rng.uniform(.59, .98)
                    spread = rng.uniform(.020, .053) * np.clip(1 - (edge / reach) ** 2, 0, 1)
                    pigment = spread - np.abs(distance - .023 + .014 * fleck + .012 * cloud)
                    silver = np.maximum(silver, visible * np.clip(pigment * 156 + .38, 0, 1))

    # Small anastomosing veins, on an irregular grid between the major veins.
    cross = np.abs(np.sin(TAU * (T * 18 + side * 3 + .42 * fleck + cloud)))
    cross = np.minimum(cross, np.abs(np.sin(TAU * (U * 11 - T * 6 + .35 * fleck + cloud))))
    network = ridge(cross, .16) * np.clip(.42 + fleck, 0, 1)
    if species == 0:
        dark, light = ((106, 118, 98), (164, 174, 151)) if back else ((47, 67, 45), (88, 108, 65))
        rib_color = (168, 177, 149) if back else (142, 152, 99)
        roughness = .82 if back else .58
    elif species == 1:
        dark, light = ((80, 111, 76), (119, 146, 99)) if back else ((36, 82, 48), (70, 121, 64))
        rib_color = (154, 170, 108) if back else (164, 179, 103)
        roughness = .70 if back else .47
    elif species == 2:
        dark, light = ((68, 89, 64), (111, 136, 86)) if back else ((26, 51, 39), (61, 90, 58))
        rib_color = (171, 137, 103) if back or variant == 2 else (152, 143, 100)
        roughness = .65 if back else .35
    else:
        dark, light = ((80, 104, 76), (118, 142, 107)) if back else ((27, 67, 46), (73, 107, 72))
        rib_color = (166, 183, 145)
        roughness = .69 if back else .47

    tone = .49 + .36 * cloud + .17 * fleck + .06 * grain - .16 * edge ** 2 + .11 * laterals
    pigment = mix(dark, light, tone)
    if species == 3:
        core = np.clip((.40 - edge + .29 * cloud + .10 * fleck) * 3.8, 0, 1)
        islands = np.maximum(core, silver) * np.clip(.90 + .32 * fleck + .13 * grain, .55, 1)
        pale = mix((92, 122, 103), (169, 185, 161), .59 + .38 * cloud + .22 * fleck)
        pigment = mix(pigment, pale, islands * (.32 if back else 1))
    pigment = mix(pigment, rib_color, midrib * .91 + laterals * (.38 if back else .19))
    pigment += (3.4 * grain + 2.8 * network)[..., None]
    if variant == 2:
        pigment *= [1.14, 1.10, .94]
    # Three reads the red channel for bump and the green channel for roughness.
    relief = 91 + 104 * midrib + 52 * laterals + 19 * cloud + 7 * grain + 13 * network
    rough = 255 * (roughness + .06 * fleck + .032 * grain + .035 * laterals)
    surface = np.stack([np.round(relief / 2) * 2, np.round(rough / 4) * 4, np.zeros_like(T)], axis=-1)
    return [np.pad(np.uint8(np.clip(tile, 0, 255)), ((PAD, PAD), (PAD, PAD), (0, 0)), mode="edge")
            for tile in (pigment, surface)]


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    color, surface = [Image.new("RGB", (4 * TILE, 4 * TILE)) for _ in range(2)]
    for row in range(4):
        for col in range(4):
            pigment, relief = leaf_tile(row, col)
            for atlas, tile in ((color, pigment), (surface, relief)):
                atlas.paste(Image.fromarray(tile), (col * TILE, row * TILE))
    color.save(OUTPUT / "leaf-color.webp", quality=92, method=6)
    surface.save(OUTPUT / "leaf-surface.webp", lossless=True, method=6)


if __name__ == "__main__":
    main()
