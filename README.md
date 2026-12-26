# Steam Cropper

Prepare an image or animated GIF for your Steam profile. Crop one featured artwork or line up two panels across a showcase gap. Editing and export happen in your browser, so your files stay on your device.

**[Open the editor](https://ve1lchen.github.io/steam-cropper/#editor)** · [Steam upload guide](https://ve1lchen.github.io/steam-cropper/#guide)

## Choose your showcase

| In your Steam profile | What the editor exports | Where it goes |
| --- | --- | --- |
| **Featured Artwork Showcase** | One image, 630 px wide | Place the `-featured` file in the featured slot. |
| **Artwork Showcase** | A 506 px left panel and a 100 px right panel of equal height | Place `-left` in the large slot and `-right` in the upper-right slot. |

Height follows the source proportions until you enter a custom value. Panel widths and the 8 px gap are fixed. The gap occupies space on the shared canvas and is left out of both exported panels. [Steam Community sizing guide](https://steamcommunity.com/sharedfiles/filedetails/?id=748624905)

## Make your first crop

1. **Load your artwork.** Choose the showcase type, then drop a file into the editor or select **Choose file**. Select **Try an example** in the empty editor to generate a PNG in your browser without choosing a file. The language selector in the header switches between English and Russian.
2. **Frame the image.** Drag to reposition it. **Fit** keeps the whole image visible. **Fill** covers the canvas edge to edge. Use the height field to make the composition taller or shorter.
3. **Check the seam.** Select **Open 1:1** to inspect the final size. For two panels, press **Hold to reveal the gap** to see which pixels will be omitted. For a GIF, pause and step through frames to check whether a moving subject crosses the gap.
4. **Save and upload.** Select **Save files**. A split showcase downloads as a ZIP by default. Extract it before uploading each panel to Steam. Individual download links also appear below the button, with the size of each file.

## Fine adjustments

- **Move by a pixel.** Focus the canvas and use the arrow keys. Hold Shift to move 10 px at a time, or enter exact X and Y offsets.
- **Find the center.** Enable center guides to see both axes. Turn on **Snap to center** to align the artwork while dragging. Guides appear only in the editor.
- **Try another crop.** Use Ctrl+Z to undo and Ctrl+Shift+Z to redo (Cmd on macOS). One drag counts as one action.
- **Compare artwork versions.** Leave **Keep crop when replacing the file** enabled to reuse the current height, zoom, and position with another image.

## Formats and limits

| Input | Output | Details |
| --- | --- | --- |
| Static PNG, JPEG, WebP | PNG | Preserves transparency and applies JPEG EXIF orientation. |
| GIF | GIF | Exports every frame with its delay and loop count, including when the preview is paused. |

Use Chrome or Edge for animated GIFs. The default palette allows 256 colors per frame. Try 128 or 64 for a smaller file, then check gradients and transparent edges. Animated PNG and WebP inputs are unsupported.

Each artwork file uploaded to Steam should be **5 MB or smaller**. Larger source files trigger a warning in the editor. Each exported panel shows its exact byte count and whether it fits the 5,000,000-byte limit. The ZIP itself is exempt. If a panel is too large, reduce the height or GIF palette and export again. **Cancel export** stops processing and keeps your crop for another try.

Input files can be up to **128 MiB** and **64 megapixels per frame**. The output canvas supports up to **16 megapixels** and **8,192 px in height**. GIF previews are limited to 2,048 px on the longest side. Export reads the original frames.

## Privacy

On the published site, GoatCounter counts visits, export starts, successful exports, cancellations and export errors. Successful file loads and example loads are counted separately. Only visits from known Telegram and Steam Guide links include fixed campaign and source tags. Counts are aggregated without linking users or sessions. Files, file details, crop settings and error messages stay in your browser. The editor sends fixed event names (`image-loaded`, `demo-loaded`, `export-start`, `export-success`, `export-cancel`, `export-error`) directly to GoatCounter without cookies or referrer. Events never include campaign tags. A ZIP counts as one export. These totals cannot measure individual conversion or attribute exports to sources. Blocked requests and events beyond the 32-item queue may be lost. Analytics is disabled on localhost.

## Run locally

From the repository root, start the editor with Node.js 20 or later. No package installation is required.

```sh
node tools.mjs
```

Open [localhost:4173](http://127.0.0.1:4173/) in your browser. Press Ctrl+C in the terminal to stop the server.

```sh
node --test           # Run the tests
node tools.mjs build  # Write the static site to dist/
```

GitHub Actions runs the tests, builds the site, and deploys it to GitHub Pages on pushes to `main`. [Deployment history](https://github.com/ve1lchen/steam-cropper/actions/workflows/pages.yml)

For an optional end-to-end check, run the local server above and use a second terminal with Google Chrome installed:

```sh
npm install --no-save --package-lock=false playwright-core
node browser-check.mjs
node browser-events.mjs
```

The check uses synthetic files in an isolated browser context on localhost. The social preview is rendered with `rsvg-convert artwork/showcase.svg -o public/showcase.png` (DejaVu Sans).
