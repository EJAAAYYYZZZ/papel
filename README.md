# Papel

**PDF and file tools that work offline.** Merge, split, compress, scan and convert PDFs, Word, Excel and images, right in your browser. Nothing is uploaded: every file is processed on your own device, and the app keeps working with no internet connection.

Papel can be installed on a phone like a normal app (Android and iPhone), or opened as a single HTML file on a computer.

| Light | Dark |
|---|---|
| ![Papel on desktop, light mode](screenshots/desktop-light.png) | ![Papel on desktop, dark mode](screenshots/desktop-dark.png) |
| ![Papel on a phone, light mode](screenshots/phone-light.png) | ![Scan to PDF on a phone, dark mode](screenshots/phone-dark.png) |

## Tools

**Organize PDF**
- **Merge files**: combine PDFs, images, Word, Excel/CSV and text files into one PDF, in any order
- **Split PDF**: save page ranges, or every page, as separate PDFs
- **Organize pages**: drag to reorder, rotate or delete pages
- **Rotate PDF**

**Optimize & edit PDF**
- **Compress PDF**: four levels, from lossless to extreme
- **Watermark**: centered or tiled text, any color, size and opacity
- **Page numbers**: six positions and several formats

**Convert to PDF**
- **Images to PDF**: JPG, PNG, WEBP, GIF, BMP, SVG
- **Scan to PDF**: use the camera or photos of paper; removes shadows and whitens the page like a scanner app
- **Word to PDF**: .docx to PDF (keeps the file's page size, margins, alignment, spacing, indents and page numbers), HTML or plain text
- **Excel to PDF**: XLSX, XLS, ODS, CSV
- **Text & HTML to PDF**: TXT, Markdown, HTML, JSON and code files

**Convert from PDF**
- **PDF to JPG / PNG**
- **PDF to Word**: editable .docx that keeps paragraphs, headings, fonts, bold/italic, alignment, indents, line spacing and page numbers; pictures, diagrams and tables are kept as images
- **PDF to Text**

**Images & spreadsheets**
- **Convert images**: JPG ⇄ PNG ⇄ WEBP, resize, document clean-up
- **Excel ⇄ CSV**: XLSX, XLS, ODS, CSV, HTML, JSON

Other features: drag-and-drop everywhere, light and dark mode, tool search, "drop any file and see what you can do with it", share results straight to other apps on phones, and chaining results into another tool.

## Use it

- **Online / on a phone**: open the GitHub Pages link for this repository (see below), then install it:
  - **Android (Chrome):** tap **Install app** at the top of the page.
  - **iPhone (Safari):** tap **Share**, then **Add to Home Screen**.

  Open it once while online; after that it works offline.
- **On a computer, fully offline**: download `index.html` and double-click it. Everything is inside that one file.

## Publish with GitHub Pages

1. Upload the contents of this folder to a **public** repository (keep `index.html` at the top level).
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose the **main** branch and the **/ (root)** folder, then **Save**.
4. After a minute or two the site is live at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## Making changes

The app is built from the files in [`source/`](source):

| File | What it is |
|---|---|
| `source/app.js` | All app logic and the tools |
| `source/styles.css` | All styling (light and dark themes) |
| `source/template.html` | Page skeleton |
| `source/vendor/` | Bundled open-source libraries and the Poppins font |
| `source/build.py` | Combines everything into `index.html` |

After editing:

1. Run `python3 source/build.py` (Python 3.8 or newer, no other dependencies). This rewrites `index.html`.
2. Open `sw.js` and bump `VERSION` (for example `papel-v1` → `papel-v2`). Installed copies download the update the next time they are opened online.
3. Commit and push. GitHub Pages republishes automatically.

## Files at the top level

| File | Purpose |
|---|---|
| `index.html` | The complete app (about 4 MB, everything included) |
| `sw.js` | Service worker that keeps the app available offline |
| `manifest.webmanifest` | App name, colors and icons used when installing |
| `icon-*.png`, `apple-touch-icon.png` | App icons |

## Privacy

Papel has no server, no accounts, no analytics and no network requests. Files are read and processed in the browser and are never sent anywhere.

## Limits

- Scanned PDFs (photos of pages) have no text. **PDF to Word** puts each page in as a picture; **PDF to Text** finds nothing. There is no OCR.
- **PDF to Word** keeps tables and diagrams as pictures rather than editable Word tables.
- **Compress** levels other than *Lossless* turn pages into images, so text is no longer selectable.
- Word, Excel and text files become image-based PDF pages (the text is not selectable). Word to PDF keeps the main layout but not every Word feature (for example text boxes, columns or footnote placement).
- Old binary `.doc` files are not supported; save them as `.docx` first.
- Password-protected PDFs need the password removed first.

## Credits

Papel bundles these open-source projects. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

pdf-lib · PDF.js · JSZip · Mammoth · html2canvas · SheetJS · marked · Poppins
