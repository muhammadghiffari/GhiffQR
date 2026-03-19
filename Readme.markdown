<div align="center">

<br/>

# GhiffQR

**Free, high-quality QR Code generator — no sign-up, no watermark, no limits.**  
Generate pixel-perfect QR codes for any use: links, business cards, Wi-Fi, menus, portfolios, and more.

<br/>

[![Live Demo](https://img.shields.io/badge/Try%20It%20Now-Live%20Demo-00f5c4?style=for-the-badge&logo=googlechrome&logoColor=black)](https://muhammadghiffari.github.io/GhiffQR)
[![License](https://img.shields.io/badge/License-MIT-7b5cff?style=for-the-badge)](LICENSE)
[![Version](https://img.shields.io/badge/Version-1.0.0-ff5c8a?style=for-the-badge)](#changelog)

<br/>

[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Three.js](https://img.shields.io/badge/Three.js-r128-white?style=flat-square&logo=threedotjs&logoColor=black)](https://threejs.org)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![GitHub Pages](https://img.shields.io/badge/Hosted%20on-GitHub%20Pages-222?style=flat-square&logo=github&logoColor=white)](https://pages.github.com)

<br/>

![GitHub last commit](https://img.shields.io/github/last-commit/muhammadghiffari/GhiffQR?style=flat-square&color=00f5c4)
![GitHub repo size](https://img.shields.io/github/repo-size/muhammadghiffari/GhiffQR?style=flat-square&color=7b5cff)
![GitHub stars](https://img.shields.io/github/stars/muhammadghiffari/GhiffQR?style=flat-square&color=ff5c8a)

</div>

---

## What is GhiffQR?

Most online QR generators come with paywalls, forced accounts, ugly watermarks, or low-resolution exports. **GhiffQR** doesn't.

It's a completely **free, open-source**, browser-based QR code generator built to be fast, clean, and actually useful. Everything runs locally in your browser — your data never leaves your device. No tracking, no backend, no nonsense.

Whether you're a developer building a product, a designer dropping QR codes into print materials, or anyone who just needs a quick scan-ready code — GhiffQR gets it done properly.

---

## Why GhiffQR?

| | GhiffQR | Typical Online Generators |
|---|---|---|
| Free | ✅ Always | ⚠️ Limited / paywalled |
| No watermark | ✅ | ❌ Often watermarked on free tier |
| No account required | ✅ | ❌ Usually required |
| SVG export | ✅ | ❌ Rare on free tier |
| Transparent background | ✅ | ❌ Almost never free |
| Custom colors | ✅ | ⚠️ Often locked |
| Privacy (runs locally) | ✅ No server involved | ❌ Data sent to server |
| Open source | ✅ MIT | ❌ Closed source |

---

## Features

### QR Code Quality

- **Standards-compliant** — QR Code Model 2, readable by every camera app and scanner
- All **40 QR versions** supported (21×21 up to 177×177 modules)
- All **4 error correction levels** — Low (7%), Medium (15%), Quartile (25%), High (30%)
- **Auto mask optimization** — evaluates all 8 mask patterns to pick the one with the best scan reliability
- **Smart version selection** — automatically picks the smallest version that fits your data
- **ECC boosting** — upgrades correction level automatically when space allows, at no size cost

### Customization

- **Custom colors** — any foreground and background color via picker
- **Transparent background** — exports with true alpha channel, perfect for overlaying on designs and branded materials
- **Scale control** — set pixels per module for any output resolution you need
- **Version constraints** — force min/max QR size when you need consistency across a batch

### Export

- **High-resolution PNG** — pixel-accurate, ready for web and print
- **SVG** — infinitely scalable vector, ideal for large-format print, Figma, Illustrator
- **Copy to clipboard** — paste directly into any app

### Interface

- Fully **client-side** — runs in the browser, zero server calls, complete privacy
- **Live preview** with scan animation and glow feedback
- **Live stats** — shows active version, matrix size, and ECC level after each generation
- Keyboard shortcut: `Ctrl + Enter` to generate without reaching for the mouse
- **Three.js interactive background** — particle field with mouse parallax
- **Responsive** — works on desktop and mobile

---

## Live Demo

> **[muhammadghiffari.github.io/GhiffQR](https://muhammadghiffari.github.io/GhiffQR)**

No installation needed. Open and generate.

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| QR Generation | Vanilla JavaScript | Custom implementation, fully inline |
| 3D Background | [Three.js r128](https://threejs.org) | WebGL particle system, CDN |
| Build Tool | [Vite 6](https://vitejs.dev) | Dev server + production bundler |
| Typography | [Syne](https://fonts.google.com/specimen/Syne) + [DM Mono](https://fonts.google.com/specimen/DM+Mono) | Google Fonts |
| Hosting | [GitHub Pages](https://pages.github.com) | Static, zero cost |

Zero runtime framework — no React, no Vue. Pure HTML, CSS, and JavaScript.

---

## Project Structure

```
GhiffQR/
│
├── frontend/
│   ├── index.html          # Full app — all logic, styles, and 3D scene in one file
│   ├── package.json
│   └── node_modules/
│
├── LICENSE
└── README.md
```

The entire app ships as a **single `index.html`**. Open it in any browser — it works offline with no dependencies to install.

---

## Getting Started

### Requirements

```bash
node -v       # 18.0.0 or higher
git --version
```

Download: [Node.js](https://nodejs.org) · [Git](https://git-scm.com)

---

### Local Development

```bash
# Clone
git clone https://github.com/muhammadghiffari/GhiffQR.git
cd GhiffQR/frontend

# Install
npm install

# Run
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — Vite HMR makes changes instant.

---

### Production Build

```bash
npm run build
# → frontend/dist/index.html

npm run preview  # optional: preview before deploying
```

---

## Deployment

### GitHub Actions (CI/CD — recommended)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy GhiffQR to GitHub Pages

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: write

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: frontend/package-lock.json

      - name: Install & Build
        run: |
          cd frontend
          npm ci
          npm run build

      - name: Deploy
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./frontend/dist
```

Every push to `main` deploys automatically.

---

### Manual Deploy via gh-pages

```bash
npm install -D gh-pages

# Add to package.json scripts:
# "predeploy": "npm run build",
# "deploy": "gh-pages -d dist"

npm run deploy
```

---

## Usage Guide

### Quick Start

1. Enter any **text, URL, Wi-Fi credentials, contact info** — anything
2. Pick your **error correction** level (Medium is a safe default for most use cases)
3. Hit **Generate** or press `Ctrl + Enter`
4. Download **PNG** or **SVG**, or copy to clipboard

### When to Use Each Error Correction Level

| Level | Recovery | Best For |
|---|---|---|
| **L** — Low | 7% | Digital screens, clean displays |
| **M** — Medium | 15% | General use, most situations |
| **Q** — Quartile | 25% | Printed materials, slight wear expected |
| **H** — High | 30% | Outdoor print, logo overlay, damaged surfaces |

### Transparent Background

Enable the **Transparent Background** toggle to generate a QR code with no background at all — only the dark modules are rendered. This is useful when:

- Dropping a QR code over a branded background in Figma or Illustrator
- Embedding a QR code in a PDF or presentation without a white box
- Printing on colored paper where a white background would look wrong

Both PNG (alpha channel) and SVG (no background rect) exports respect the transparency setting.

---

## Settings Reference

| Setting | Description | Default |
|---|---|---|
| **Error Correction** | How much damage the QR can recover from | Medium (M) |
| **Scale** | Pixels per module — higher = larger file | 8 |
| **Min Version** | Minimum QR symbol size (1–40) | 1 |
| **Max Version** | Maximum QR symbol size (1–40) | 40 |
| **Foreground** | Color of the dark QR modules | `#000000` |
| **Background** | Color of the light modules | `#ffffff` |
| **Transparent BG** | Skip light modules — true alpha export | Off |

---

## Changelog

### v1.0.0

- Initial release
- Full QR generation (40 versions, 4 ECC levels, auto mask)
- Custom color pickers — foreground and background
- Transparent background mode — PNG and SVG alpha export
- Three.js animated background with mouse parallax
- Live stats panel (version, size, ECC)
- PNG download, SVG download, clipboard copy
- Inline SVG favicon

---

## Contributing

Issues and pull requests are welcome. If you have a feature request or find a bug, open an issue first so we can discuss it.

```bash
git checkout -b feat/your-feature
git commit -m "feat: describe the change"
git push origin feat/your-feature
# → open Pull Request
```

Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## Roadmap

- [ ] Rounded / dot-style QR modules
- [ ] Logo / image center overlay
- [ ] Batch generation — multiple QR codes from a list
- [ ] QR history panel (localStorage)
- [ ] PWA / full offline support
- [ ] QR code scanner (decode from image upload)

---

## License

MIT License — see [LICENSE](LICENSE).

Free to use, modify, and distribute. Attribution appreciated but not required.

---

## Attribution

QR encoding algorithm based on the reference implementation by [Project Nayuki](https://github.com/nayuki/QR-Code-generator) (MIT License). All interface, design, and tooling in this repository is original work by Muhammad Ghiffari.

---

<div align="center">

Built by **Muhammad Ghiffari**

[![GitHub](https://img.shields.io/badge/GitHub-muhammadghiffari-181717?style=flat-square&logo=github)](https://github.com/muhammadghiffari)

</div>
