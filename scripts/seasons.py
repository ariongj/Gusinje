"""
Makes the four pictures of "The year from above" (src/content/seasons.ts):
the valley of Gusinje and Vusanje seen by the Sentinel-2 satellites on four
clear days, cut from the open archive on AWS (Sentinel-2 L2A COGs, 10 m).

The red, green and blue bands are used as measured. Only brightness and colour
strength are adjusted, for each day on its own (a snowy day is many times
brighter than a summer one): dark forest is lifted, snow keeps its shape, and
slopes in deep shade are lifted and lose the false purple that the correction
for the air leaves there. Nothing is painted in or taken out.

  python3 -m venv /tmp/seasons && /tmp/seasons/bin/pip install rasterio numpy pillow
  /tmp/seasons/bin/python scripts/seasons.py

Writes public/photos/season-*-<width>.webp. The data are free to use, with the
line "Contains modified Copernicus Sentinel data [year]".
"""

import json
import os
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.warp import transform
from rasterio.windows import from_bounds

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif")

ARCHIVE = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/34/T"
OUT = Path(__file__).parent.parent / "public" / "photos"
WIDTHS = [330, 640, 960, 1280, 1920]
# UTM zone 34N, metres. Two satellite tiles meet inside the picture.
WEST, EAST, SOUTH, NORTH = 392_900, 418_100, 4_702_000, 4_718_800
SEAM = 405_000
DAYS = {
    "winter": ("S2B", "20240131"),
    "spring": ("S2A", "20260427"),
    "summer": ("S2B", "20260729"),
    "autumn": ("S2A", "20241022"),
}
PLACES = {"gusinje": (42.5617, 19.8339), "vusanje": (42.5233, 19.8380), "grbaja": (42.52115, 19.78637), "zla-kolata": (42.4847, 19.8939)}


def band(satellite, day, tile, name, x0, x1):
    folder = f"{ARCHIVE}/{tile}/{day[:4]}/{int(day[4:6])}/{satellite}_34T{tile}_{day}_0_L2A"
    with urllib.request.urlopen(f"{folder}/{satellite}_34T{tile}_{day}_0_L2A.json") as reply:
        shifted = json.load(reply)["properties"].get("earthsearch:boa_offset_applied", False)
    with rasterio.open(f"{folder}/{name}.tif") as file:
        values = file.read(1, window=from_bounds(x0, SOUTH, x1, NORTH, file.transform)).astype(np.float32)
    # Reflectance: 0 is black, 1 a perfectly white surface.
    return np.clip((values - (0 if shifted else 1000)) / 10_000, 0, None)


def curve(value, lift):
    """Lifts the dark forests and lets the brightest parts roll off gently instead of burning out."""
    return np.arcsinh(np.clip(value, 0, 1) * lift) / np.arcsinh(lift)


def finish(shown):
    """Colours a little stronger in the light; in deep shade brighter and calmer, as the eye would see it."""
    red, green, blue = shown
    # No ground here is purple: green is never below both of the others.
    shown = np.stack([red, np.maximum(green, (red + blue) / 2 * 0.99), blue])
    grey = shown.mean(axis=0, keepdims=True)
    shade = np.clip(1 - grey / 0.33, 0, 1)
    colour = (shown - grey) * (1.12 - 0.5 * shade)
    cool = np.array([-0.02, 0.0, 0.03], np.float32).reshape(3, 1, 1)
    return np.clip(grey + shade * (0.16 + cool) + colour, 0, 1)


def picture(satellite, day):
    parts = []
    for tile, x0, x1 in (("CN", WEST, SEAM), ("DN", SEAM, EAST)):
        parts.append(np.stack([band(satellite, day, tile, name, x0, x1) for name in ("B04", "B03", "B02")]))
    light = np.concatenate(parts, axis=2)
    # A thin veil of air tints the darkest parts blue: take the same small amount off each colour everywhere.
    light -= np.percentile(light, 0.5, axis=(1, 2), keepdims=True)
    brightest = np.percentile(light, 99.6)
    return finish(curve(light / brightest, 26 if brightest > 0.6 else 13))


def main():
    with ThreadPoolExecutor(4) as pool:
        shots = dict(zip(DAYS, pool.map(lambda day: picture(*day), DAYS.values())))
    for season, shot in shots.items():
        image = Image.fromarray((shot * 255).round().astype(np.uint8).transpose(1, 2, 0))
        for width in WIDTHS:
            image.resize((width, round(width * image.height / image.width)), Image.LANCZOS).save(OUT / f"season-{season}-{width}.webp", quality=66 if width > 960 else 72, method=6)
        print(season, image.size, [round((OUT / f"season-{season}-{w}.webp").stat().st_size / 1000) for w in WIDTHS], "kB")
    xs, ys = transform("EPSG:4326", "EPSG:32634", [p[1] for p in PLACES.values()], [p[0] for p in PLACES.values()])
    for place, x, y in zip(PLACES, xs, ys):
        print(place, f"{(x - WEST) / (EAST - WEST) * 100:.1f}% across, {(NORTH - y) / (NORTH - SOUTH) * 100:.1f}% down")


if __name__ == "__main__":
    main()
