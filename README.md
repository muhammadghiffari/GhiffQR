# GhiffQR

The QR codes on this page are made by [Project Nayuki's QR Code generator library](https://www.nayuki.io/page/qr-code-generator-library) (MIT licence). That library is the hard part, and it is not my work.
GhiffQR is a small page around it, by Muhammad Ghiffari. It makes one code from a text, or up to 500 from a table, and reads every finished picture back before you can download it.

## What it does

**One code** (opens first): write a text and press Ctrl+Enter or "Make code". Save it as PNG or SVG, or copy the picture.

**Many codes:**
1. Paste a table or open a CSV file with the columns `name,text`.
2. Choose PNG or SVG.
3. Download the codes that passed as one ZIP. The others are listed with the reason.

Both ways share the settings: size, colours, error correction, smallest and largest version, transparent background. Every picture is read back with [jsQR](https://github.com/cozmo/jsQR) and compared with your text.

Everything runs in your browser. The page may not open any connection, so your texts cannot leave it. The moving 3D background and the fonts are files of the page itself. With reduced motion the background is a still picture; the Motion button switches all movement on or off. The background does not start without a graphics card for WebGL.

## Example table

```csv
name,text
menu,https://example.com/menu
wifi,"Ask at the counter, please"
```

Files with semicolons (Excel in Indonesian and other languages) and tables pasted from a spreadsheet work too. A CSV file must be saved as UTF-8.

## What the check means
A code passes when jsQR finds it in the picture, it reads exactly as your text, dark and light differ enough (contrast 3 or more), it is dark on light, and each square is at least 2 pixels wide.

"Your text" is the text without spaces and empty lines at both ends (in a table: around a cell without quotes), and with Windows line breaks (CR LF) turned into plain ones (LF).

A transparent code is read back on white. **It cannot be read on a dark background.**

It does not replace a test with a real phone on the real print. Paper, light, distance and dirt are not part of the check.

## Not tried
- Firefox and Safari (the browser tests ran in Edge, and in Chromium on Linux).
- A real phone.
- How smoothly the background moves.
- Pasting 500 lines into the table can stop Edge for 1 to 4 seconds. Opening a CSV file does not.

## Run it yourself
You need Node.js 22.12 or newer.

```bash
npm ci
npm run dev        # the page
npm test           # the table and the check
npx playwright install chromium
npm run e2e        # the finished page in a browser, with 500 codes
```

## Where things are

| File | What it is | By |
|---|---|---|
| `vendor/qrcodegen.ts` | The QR code library. Two lines were added at the end so that it can be imported | Project Nayuki |
| `src/batch.ts` | Reads the table, makes safe file names | Muhammad Ghiffari |
| `src/code.ts` | Turns a code into a PNG or SVG picture | Muhammad Ghiffari |
| `src/check.ts` | Reads a finished picture back | Muhammad Ghiffari |
| `src/main.ts`, `src/worker.ts`, `index.html`, `src/style.css` | The page | Muhammad Ghiffari |
| `src/background.ts` | The 3D background with the last code built out of blocks, drawn with three.js | Muhammad Ghiffari |
| `src/motion.ts` | The Motion button and the small movements, with GSAP | Muhammad Ghiffari |

`.claude/skills/` holds a work instruction for the coding assistant. It is not part of the product.

This repository began as a copy of Project Nayuki's, so its history holds their commits. The versions of the library in other languages are in [their repository](https://github.com/nayuki/QR-Code-generator).

## Licence
MIT, see [`LICENSE`](LICENSE). It names Project Nayuki for the library and Muhammad Ghiffari for the rest. The page also uses jsQR (Apache 2.0), fflate (MIT), three.js (MIT), GSAP ([its own free licence](https://gsap.com/standard-license), not MIT) and the fonts Syne and DM Mono (OFL 1.1). Their licence texts are in `licenses.txt` of the built page (for GSAP: its notice and a link). Version 2 was made with the help of Claude Code.
