# GhiffQR

The QR codes on this page are made by [Project Nayuki's QR Code generator library](https://www.nayuki.io/page/qr-code-generator-library) (MIT licence). That library is the hard part, and it is not my work.
GhiffQR is a small page around it, by Muhammad Ghiffari. It makes up to 500 codes from a table and reads every finished picture back before you can download it.

## What it does
1. Paste a table or open a CSV file with the columns `name,text`.
2. Choose PNG or SVG, the size, the colours and the error correction.
3. Each code is made, saved as a picture, and read back from that picture with [jsQR](https://github.com/cozmo/jsQR). The result is compared with your text.
4. Download the codes that passed as one ZIP. The others are listed with the reason.

Everything runs in your browser. The page may not open any connection, so your texts cannot leave it.

## Example table

```csv
name,text
menu,https://example.com/menu
wifi,"Ask at the counter, please"
```

Files with semicolons (Excel in Indonesian and other languages) and tables pasted from a spreadsheet work too. A CSV file must be saved as UTF-8.

## What the check means
A code passes when jsQR finds it in the picture, it reads exactly as your text, dark and light differ enough (contrast 3 or more), it is dark on light, and each square is at least 2 pixels wide.

It does not replace a test with a real phone on the real print. Paper, light, distance and dirt are not part of the check.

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
| `src/main.ts`, `src/worker.ts` | The page | Muhammad Ghiffari |

This repository began as a copy of Project Nayuki's, so its history holds their commits. The versions of the library in other languages are in [their repository](https://github.com/nayuki/QR-Code-generator).

## Licence
MIT, see [`LICENSE`](LICENSE). It names Project Nayuki for the library and Muhammad Ghiffari for the rest. The page also uses jsQR (Apache 2.0) and fflate (MIT). Version 2 was made with the help of Claude Code.
