> **Development has moved.** [Open the maintained project](https://github.com/duyuuu2159/duyu-offline/tree/main/apps/inkmotion). This repository preserves the original versions and history.

# Inkmotion

[简体中文](README.zh-CN.md) · [Animated sample](docs/rising-tide.gif) · [Mobile screenshot](docs/phone.png) · [File format](docs/format.md) · [MIT](LICENSE)

Draw a small flipbook and take it with you as a looping GIF, a PNG sprite sheet or an editable file. No account, upload, package installation, web server or remote assets.

![Inkmotion's drawing board with the Rising tide sample and twelve frames](docs/studio-en.png)

**Language links.** Open `inkmotion.html?lang=zh-CN` or append `?lang=en` to the editor URL to choose the initial UI language. Without a recognised value the usual default applies. The language switch stays available.

## In two minutes

1. Download the source, extract the archive and **open `index.html` directly** in a recent browser with Canvas 2D and Pointer Events. If you have the portable build, just open `inkmotion.html`. Click **EN** at the top to switch languages.
2. Press **Play** to watch the koi, then pause and choose a frame. Click **Duplicate** and add a star to the sky. Each drag is one undo step.
3. Turn on **Onion skin**. Red marks changed ink in the previous drawing; blue marks the next. Disable either side or adjust its opacity. These overlays never enter exported pixels.
4. Set **Hold** to 3× to linger on this drawing for three ticks. Drag its thumbnail, or use the left and right move buttons. **FPS** controls the number of ticks per second, not a fixed number of drawings.
5. Choose **Export → Looping GIF**. Click **Save** for a separate, editable `.inkmotion.json` file. Bring it back with **Project → Open a project**.

**Save before closing or reloading.** There is no background storage. The dot by the title means an edit has not yet been exported as a project. A browser cannot confirm a completed write to disk; if you dismissed a download, save again. Undo history and editor preferences are not saved.

## A small, deliberately indexed canvas

- Draw with a mouse, pen or one finger. Shift-drag for a straight line. The four-connected fill tool will not cross a diagonal corner. Alt-click samples the original pixel, not the onion overlay.
- The first of sixteen swatches is **paper**, also used by the eraser. Editing a swatch recolors that index in every drawing at once. Undo restores the previous palette.
- **Project → Insert a PNG frame** fits an image into the 768 × 480 canvas, maps it to the current palette and places it after the selection. Transparent areas are flattened against the paper. Input limit: 8 MiB, 4096 px per dimension, 8,388,608 pixels total. For animation, use individual still PNGs.
- Up to 72 drawings, 1–24 ticks/s, 1–12 ticks per drawing, 48 undo steps. Two editable original examples: *Rising tide* and *Rubber ball*. The sample artwork is included under MIT.
- PNG sprite sheets contain one cell per drawing, row-major, without repeated holds. The export menu reports the grid before download. Empty trailing cells are transparent. The GIF contains all holds and loops indefinitely.

![Twelve-frame GIF exported directly from the app](docs/rising-tide.gif)

### Keys

| Keys | Action |
| --- | --- |
| B / E / F / I | Brush / erase / fill / sample |
| D / N | Duplicate / add blank frame |
| ← / → | Previous / next frame |
| O / Space | Onion skin / play or pause |
| Ctrl or Cmd + Z / Shift + Z | Undo / redo with the same modifier |
| Ctrl or Cmd + S | Download editable project |
| ? | Open help |

With canvas focus, arrows move the drawing cursor, Shift moves ten pixels and Enter uses the current tool. Space activates focused buttons. Escape cancels a stroke in progress. The side controls move below the drawing on narrow screens.

## Build and verify

There is no install step. Use Node.js 20+ for development.

```sh
npm test
npm run build
# → dist/inkmotion.html
node tools/inline.cjs another-copy.html
```

An explicit output path must not exist; the default build refreshes `dist/inkmotion.html`. The Node suite includes a separate GIF decoder that checks dictionary growth and resets, per-frame pixels, timing and loop metadata.

For the optional browser checks, make `playwright-core` available to Node and set `BROWSER_EXE` to an existing Chromium-family browser. Python 3.10+ and Pillow are only used for independent image verification.

```sh
# POSIX shell; use the corresponding environment variables in PowerShell.
export STUDIO_PATH=dist/inkmotion.html
export QA_OUT=dist/qa
node tests/browser.cjs
python tests/inspect_exports.py dist/qa
```

The browser suite uses the real local UI, exercises 17 viewports in Chinese and English, blocks HTTP and storage, tests touch emulation and uses actual downloads. The Python check reconstructs the indexed file independently, then compares every GIF frame, PNG cell, still and rounded exposure.

### Limits

This is a fixed-resolution, single-layer drawing tool, not a video editor. Project files are limited to 38 MiB. GIF timing has centisecond precision and players may round further. Large PNG sheets need substantial browser memory (a 72-drawing sheet uses over 110 MiB in RGBA alone); on constrained devices, export smaller projects or use GIF. Separate browsers can rasterize the sample vector paths slightly differently. An existing saved project's pixels are never re-quantized on open.

See [implementation and document format](docs/format.md) for a dependency-free Node API and compatibility notes.
