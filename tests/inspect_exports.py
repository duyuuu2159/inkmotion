"""Optional independent verifier for the downloads produced by browser.cjs.
Requires Pillow. Pass the QA folder on the command line.
"""
import base64
import json
import math
import sys
from pathlib import Path
from PIL import Image


def expand(data):
    packed = base64.b64decode(data[1:], validate=True)
    if data[0] == "R":
        assert not len(packed) % 2
        return b"".join(bytes([v]) * n for n, v in zip(packed[::2], packed[1::2]))
    assert data[0] == "P"
    result = bytearray(len(packed) * 2)
    result[::2] = bytes(i >> 4 for i in packed)
    result[1::2] = bytes(i & 15 for i in packed)
    return bytes(result)


def verify(folder, stem):
    doc = json.loads((folder / f"{stem}.inkmotion.json").read_bytes())
    width, height, frames = doc["width"], doc["height"], doc["frames"]
    assert (width, height) == (768, 480)
    palette = bytes.fromhex("".join(c[1:] for c in doc["palette"]))
    cols = math.ceil(math.sqrt(len(frames) * height / width))
    rows = math.ceil(len(frames) / cols)
    with (
        Image.open(folder / f"{stem}.gif") as gif,
        Image.open(folder / f"{stem}.png") as png,
        Image.open(folder / f"{stem}-sheet.png") as sheet,
    ):
        assert gif.n_frames == len(frames) and gif.info["loop"] == 0
        assert gif.size == png.size == (width, height)
        assert sheet.size == (width * cols, height * rows)
        ticks, elapsed = 0, 0
        for i, frame in enumerate(frames):
            pixels = expand(frame["data"])
            assert len(pixels) == width * height and max(pixels) < 16
            ref = Image.frombytes("P", (width, height), pixels)
            ref.putpalette(palette)
            rgb = ref.convert("RGB").tobytes()
            gif.seek(i)
            assert gif.convert("RGB").tobytes() == rgb, (stem, "gif", i)
            ticks += frame["hold"]
            elapsed += gif.info["duration"]
            assert elapsed == math.floor(100 * ticks / doc["fps"] + 0.5) * 10
            x, y = (i % cols) * width, (i // cols) * height
            cell = sheet.crop((x, y, x + width, y + height))
            assert cell.convert("RGB").tobytes() == rgb, (stem, "sheet", i)
            if doc["at"] == i:
                assert png.convert("RGB").tobytes() == rgb, stem
        print(f"{stem}: {len(frames)} GIF frames, {elapsed} ms, "
              f"{cols}×{rows} sheet, still — exact RGB and delays.")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Do not disable assertions.")
    for sample in ["rising-tide", "edited"]:
        verify(Path(sys.argv[1]), sample)
