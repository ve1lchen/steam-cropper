<div align="center">

<a href="https://ve1lchen.github.io/steam-cropper/#editor">
  <img src="./public/showcase.png" alt="Steam Cropper — Steam artwork showcase editor" width="680">
</a>

# Steam Cropper

**Create seamless Steam artwork showcases without manual cropping.**

[![Build & deploy](https://github.com/ve1lchen/steam-cropper/actions/workflows/pages.yml/badge.svg)](https://github.com/ve1lchen/steam-cropper/actions/workflows/pages.yml)
[![GitHub stars](https://img.shields.io/github/stars/ve1lchen/steam-cropper?style=flat&color=5865F2)](https://github.com/ve1lchen/steam-cropper/stargazers)

[**Open the editor →**](https://ve1lchen.github.io/steam-cropper/#editor) · [Steam upload guide](https://ve1lchen.github.io/steam-cropper/#guide)

**English** · [Русский](README.ru.md)

</div>

---

Steam Cropper is a browser-based tool for preparing static and animated artwork for Steam profiles. Crop a single featured image or split your artwork into perfectly aligned panels. Your files stay on your device.

## What you can do

- **Two showcase layouts** — featured artwork or a seamless two-panel showcase.
- **Static images and animated GIFs** — preview the composition and export the final panels.
- **Precise positioning** — drag, zoom, adjust the height, use center guides and pixel-level controls.
- **Easy export** — check each file against the Steam size limit, download panels separately or as a ZIP, and cancel long exports.
- **Try it instantly** — load a built-in example; switch between English and Russian.

## Showcase layouts

| Steam showcase | Export width | Upload |
| :--- | :---: | :--- |
| Featured Artwork Showcase | 630 px | One `-featured` file |
| Artwork Showcase | 506 + 100 px | `-left` and `-right` |

For split artwork, the 8 px gap is included in the shared canvas but omitted from the exported panels. Heights match, and the original proportions are preserved until you enter a custom height.

## Quick start

1. **Load** — choose a layout, upload your artwork, or select **Try an example**.
2. **Frame** — drag and zoom, use Fit or Fill, and adjust the height.
3. **Preview** — open the 1:1 view, reveal the gap, or step through GIF frames.
4. **Export** — save your files, extract the ZIP if needed, and upload each panel to Steam using the [upload guide](https://ve1lchen.github.io/steam-cropper/#guide).

> [!TIP]
> Each Steam artwork file should be 5 MB (5 MiB) or smaller. The editor checks each exported panel against 5,242,880 bytes. If a panel is too large, reduce its height or GIF palette and export again.

<details>
<summary><strong>Fine adjustments</strong></summary>

- Focus the canvas and use the arrow keys to move 1 px, or Shift + arrow keys for 10 px. You can also enter exact X and Y offsets.
- Enable center guides and Snap to center to align the image. Guides are not exported.
- Undo with Ctrl+Z and redo with Ctrl+Shift+Z (Cmd on macOS). One drag counts as one action.
- Keep crop when replacing the file preserves the current height, zoom, and position for another image.

</details>

<details>
<summary><strong>Formats and limits</strong></summary>

| Input | Output | Details |
| --- | --- | --- |
| Static PNG, JPEG, WebP | PNG | Transparency preserved; JPEG EXIF orientation applied |
| GIF | GIF | Exports every frame, delay and loop count, even if the preview is paused |

Use Chrome or Edge for animated GIFs. The default palette allows 256 colors per frame; try 128 or 64 for a smaller file, then check gradients and transparent edges. Animated PNG and WebP are not supported.

- Input: up to 128 MiB and 64 megapixels per frame.
- Output: up to 16 megapixels and 8,192 px in height.
- GIF preview: up to 2,048 px on its longest side; export uses original frames.
- Each exported artwork panel is checked against the 5,242,880-byte limit; the ZIP itself is exempt.
- Cancel export stops processing and preserves the crop for retry.

</details>

<details>
<summary><strong>Privacy and analytics</strong></summary>

Editing and export happen in your browser. The hosted site uses GoatCounter to count visits and fixed events: `image-loaded`, `demo-loaded`, `export-start`, `export-success`, `export-cancel`, `export-error`. Files, file details, crop settings and error messages stay in your browser. Events are sent without cookies or a referrer; they never include campaign tags.

Only visits from known Telegram and Steam Guide links include fixed campaign/source tags. Counts are aggregated without linking users or sessions; they cannot measure individual conversion or attribute exports to sources. A ZIP counts as one export. Blocked requests and events beyond the 32-item queue may be lost. Analytics is disabled on localhost.

</details>

## Development

Requires Node.js 20 or later. No package installation is needed for the editor.

```sh
node tools.mjs        # Start the local server
node --test          # Run tests
node tools.mjs build  # Build the static site into dist/
```

Open [localhost:4173](http://127.0.0.1:4173/) while the server is running. GitHub Actions tests, builds and deploys to GitHub Pages on pushes to `main`.

<details>
<summary><strong>Optional browser checks</strong></summary>

With the local server running and Google Chrome installed, use a second terminal:

```sh
npm install --no-save --package-lock=false playwright-core
node browser-check.mjs
node browser-events.mjs
```

The checks use synthetic files in an isolated browser context on localhost. To regenerate the social preview with DejaVu Sans: `rsvg-convert artwork/showcase.svg -o public/showcase.png`.

</details>

## Credits

Showcase dimensions and spacing are based on the [Steam Community sizing guide](https://steamcommunity.com/sharedfiles/filedetails/?id=748624905).

If Steam Cropper helps you, consider leaving a star on GitHub. ✦
