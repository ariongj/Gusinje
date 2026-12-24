"""
Makes the photographic surface of the 3D map: the same four clear days as
scripts/seasons.py, cut into map tiles (web mercator, 512 px, WebP).

  public/tiles/<season>/<z>/<x>/<y>.webp

Zooms 9 to 11 reach to the horizon; 12 and 13 (the satellite's own 10 m) cover
the valleys the guide is about. `seasons` in src/config/region.ts
holds the same limits.
Needs the same Python packages as seasons.py; run it from anywhere:

  /tmp/seasons/bin/python scripts/season-tiles.py [season …]
"""

import json
import math
import shutil
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPException
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_bounds
from rasterio.windows import from_bounds

from seasons import ARCHIVE, DAYS, EAST, NORTH, SOUTH, WEST, curve, finish

OUT = Path(__file__).parent.parent / "public" / "tiles"
SQUARES = ("CN", "DN", "CM", "DM")
SIZE = 512
WORLD = 2 * math.pi * 6_378_137
# West, south, east, north: as far as the map can wander, and the guide's own valleys.
WIDE = (19.45, 42.3, 20.2, 42.75)
CORE = (19.69, 42.45, 20.03, 42.64)


def tiles_over(area, zoom):
    """The first and last tile column and row over an area."""
    west, south, east, north = area
    n = 2**zoom
    row = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return int((west + 180) / 360 * n), int(row(north)), int((east + 180) / 360 * n), int(row(south))


def light(satellite, day, bounds, step):
    """Reflectance in red, green and blue over a UTM rectangle, `step` metres to a pixel."""
    west, south, east, north = bounds
    out = np.zeros((3, round((north - south) / step), round((east - west) / step)), np.float32)

    def paste(job, tries=3):
        try:
            fill(job)
        except (OSError, HTTPException, rasterio.errors.RasterioError):
            # (The archive sometimes drops a connection.)
            if tries == 1:
                raise
            time.sleep(2)
            paste(job, tries - 1)

    def fill(job):
        square, colour, name = job
        shot = f"{satellite}_34T{square}_{day}_0_L2A"
        folder = f"{ARCHIVE}/{square}/{day[:4]}/{int(day[4:6])}/{shot}"
        with urllib.request.urlopen(f"{folder}/{shot}.json") as reply:
            shifted = json.load(reply)["properties"].get("earthsearch:boa_offset_applied", False)
        with rasterio.open(f"{folder}/{name}.tif") as file:
            b = file.bounds
            w, s, e, n = max(west, b.left), max(south, b.bottom), min(east, b.right), min(north, b.top)
            if w >= e or s >= n:
                return
            shape = (round((n - s) / step), round((e - w) / step))
            raw = file.read(1, window=from_bounds(w, s, e, n, file.transform), out_shape=shape, resampling=Resampling.average).astype(np.float32)
        x, y = round((w - west) / step), round((north - n) / step)
        part = out[colour, y : y + shape[0], x : x + shape[1]]
        np.copyto(part, np.clip((raw - (0 if shifted else 1000)) / 10_000, 1e-4, None), where=(raw > 0) & (part == 0))

    with ThreadPoolExecutor(6) as pool:
        list(pool.map(paste, [(square, c, name) for square in SQUARES for c, name in enumerate(("B04", "B03", "B02"))]))
    return out


def surface(satellite, day, area, zoom, step, tone):
    """The finished colours over whole tiles of one zoom."""
    x0, y0, x1, y1 = tiles_over(area, zoom)
    pixel = WORLD / 2**zoom / SIZE
    left, top = x0 * SIZE * pixel - WORLD / 2, WORLD / 2 - y0 * SIZE * pixel
    height, width = (y1 - y0 + 1) * SIZE, (x1 - x0 + 1) * SIZE
    utm = transform_bounds("EPSG:3857", "EPSG:32634", left, top - height * pixel, left + width * pixel, top)
    utm = [math.floor(utm[0] / 20 - 5) * 20, math.floor(utm[1] / 20 - 5) * 20, math.ceil(utm[2] / 20 + 5) * 20, math.ceil(utm[3] / 20 + 5) * 20]
    haze, brightest, lift = tone
    raw = light(satellite, day, utm, step)
    shown = finish(curve((raw - haze) / brightest, lift))
    out = np.zeros((3, height, width), np.float32)
    reproject(shown, out, src_transform=from_origin(utm[0], utm[3], step, step), src_crs="EPSG:32634", dst_transform=from_origin(left, top, pixel, pixel), dst_crs="EPSG:3857", resampling=Resampling.cubic)
    return Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8).transpose(1, 2, 0)), x0, y0


def cut(image, x0, y0, zoom, folder, quality):
    sizes = []
    for row in range(image.height // SIZE):
        for column in range(image.width // SIZE):
            file = folder / str(zoom) / str(x0 + column) / f"{y0 + row}.webp"
            file.parent.mkdir(parents=True, exist_ok=True)
            image.crop((column * SIZE, row * SIZE, (column + 1) * SIZE, (row + 1) * SIZE)).save(file, quality=quality, method=6)
            sizes.append(file.stat().st_size)
    return sizes


def main():
    for season in sys.argv[1:] or DAYS:
        satellite, day = DAYS[season]
        folder = OUT / season
        shutil.rmtree(folder, ignore_errors=True)
        # The same tone as the season's picture, taken over the same frame.
        frame = light(satellite, day, (WEST, SOUTH, EAST, NORTH), 20)
        haze = np.percentile(frame, 0.5, axis=(1, 2), keepdims=True)
        brightest = np.percentile(frame - haze, 99.6)
        tone = haze, brightest, 26 if brightest > 0.6 else 13
        sizes = []
        # Whole tiles two zooms out, so no tile of any zoom is partly empty.
        x0, y0, x1, y1 = tiles_over(WIDE, 9)
        lon = lambda x: x / 512 * 360 - 180
        lat = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / 512))))
        wide = (lon(x0) + 1e-6, lat(y1 + 1) + 1e-6, lon(x1 + 1) - 1e-6, lat(y0) - 1e-6)
        image, x, y = surface(satellite, day, wide, 11, 20, tone)
        sizes += cut(image, x, y, 11, folder, 60)
        for zoom in (10, 9):
            image, x, y = image.resize((image.width // 2, image.height // 2), Image.LANCZOS), x // 2, y // 2
            sizes += cut(image, x, y, zoom, folder, 66)
        image, x, y = surface(satellite, day, CORE, 13, 10, tone)
        sizes += cut(image, x, y, 13, folder, 58)
        # Zoom 12 over exactly the same ground: only whole groups of four.
        image, x, y = surface(satellite, day, CORE, 12, 10, tone)
        sizes += cut(image, x, y, 12, folder, 62)
        print(season, len(sizes), "tiles", round(sum(sizes) / 1e6, 1), "MB", flush=True)


if __name__ == "__main__":
    main()
