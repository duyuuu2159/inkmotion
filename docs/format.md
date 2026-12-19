# Inkmotion v1: files and renderer

The browser entry point, samples and pure engine are separate. `src/core.js` has no DOM dependency and works as a CommonJS module on Node.js 20+.

```js
const fs = require("node:fs");
const Ink = require("./src/core.js");
const d = Ink.blank("A moving dot");
d.fps = 8;
d.frames = Array.from({length: 8}, (_, i) => {
  const f = Ink.frame();
  const x = 170 + 61 * i, y = 240;
  Ink.line(f.pixels, x, y, x, y, 42, 2);
  return f;
});
fs.writeFileSync("dot.gif", Ink.gif(d));
fs.writeFileSync("dot.inkmotion.json", Ink.stringify(d));
```

## State

- `frame.pixels`: one byte per pixel, 768 × 480 in row-major order. Index 0 is paper. The 16-entry RGB palette is global; changing it does not touch the drawing buffers.
- `History` holds up to 48 previous document references. Edits replace only affected state. The browser clones a bitmap once at the beginning of a gesture, draws into that temporary buffer, then commits or cancels. Duplicates initially share the same bitmap. Treat committed arrays as immutable and never reuse a mutable buffer after submitting it.
- Navigation is not an edit. `History.saved` tracks the last document offered for download as a project. Undo/redo, thumbnails, the active tool and ghost overlays are not serialized.
- Four-connected fill marks each pixel when enqueued. The queue is bounded by the pixel count and does not recurse. A stroke is a sequence of clipped, filled capsules with circular ends.
- The RAF loop maps elapsed milliseconds to the nearest preceding exposure rather than advancing by callback count. When the tab is hidden playback stops. Ghosts use immediate neighbors, without wrapping at the ends. During playback both ghosts are disabled.

## Editable document

UTF-8 JSON. Version 1 accepts only `type: "inkmotion/1"`, `width: 768`, `height: 480`. The title `name` is 1–64 UTF-16 code units, not blank and without ASCII control codes. `palette` contains sixteen `#rrggbb` strings. `fps` is 1–24, `at` is the zero-based current frame index. `frames` contains 1–72 objects with an integer `hold` of 1–12 and `data`.

The first character of `data` selects the encoding. The remainder is canonical padded base64. Two encodings share the same unpacked output:

- **R**: unsigned byte pairs `count, index`. Counts are 1–255, indices are 0–15. The total must match exactly 368,640 pixels. Runs may cross scan lines.
- **P**: 184,320 bytes, high nibble first, then low nibble. A noisy drawing that would exceed this size with runs uses this encoding instead.

The browser checks file size before parsing, validates metadata and limits each bitmap before allocating decoded pixels. Unknown fields are dropped, not round-tripped. Loading is transactional at the document level: the editor is replaced only after a complete parse and confirmation when needed. The input name is displayed as an input value, not as HTML.

## Image export

Every GIF has one 16-entry global color table and an infinite loop extension. Frames cover the full canvas and are opaque. The LZW dictionary starts with four-bit symbols; clear is 16, end is 17. Codes grow from 5 to 12 bits. Width changes lag insertion by one emitted phrase so the decoder remains synchronized. At capacity the encoder emits clear and restarts. A separate decoder in `tests/gif.test.cjs` exercises the resets with high-entropy frames.

For cumulative exposure `T`, the GIF clock is `round(100 × T / fps)` centiseconds. Adjacent clock differences are encoded as frame delays. This avoids accumulating the per-frame rounding error over a long loop.

Sheet columns are `ceil(sqrt(count × 480 / 768))`. The row count rounds up to include all frames. A sheet uses the selected paper color, retains empty trailing cells as transparent and intentionally contains no timing metadata. For exact playback, deliver the project file or GIF alongside a sheet.
