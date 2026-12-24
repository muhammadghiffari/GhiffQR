# GhiffQR Second Plan: bring back what was lost

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The batch tool stays as it is, and the page gets back its old look, its 3D background, transparent codes and the quick way to make one code.

**Architecture:** One page with two ways to work, "One code" and "Many codes", that share the settings and the same make-and-check worker. The 3D background is a separate file that loads after the page is ready and can fail without any effect on the rest.

**Tech Stack:** TypeScript, Vite, Vitest, Playwright, jsQR, fflate, and new: three 0.188.0 (MIT), @fontsource/syne and @fontsource/dm-mono 5.3.1 (OFL-1.1), all served from the page's own folder.

**Spec:** `docs/PRD-final.md` (R3, R4 and the new R6 to R9)

## Old page against new page

The old page is `git show 11ad898:index.html`.

| Old page | New page before this plan | Now |
|---|---|---|
| 3D background: 1,200 points and a wire torus knot that turn, follow the mouse | gone | back, local (Task 2) |
| Dark look, teal, purple and pink, glass card, grain, Syne and DM Mono, QR logo | gone | back, local fonts (Task 2) |
| One code from one text, shown at once, also when the page opens | gone: one code needed a table | back as "One code" (Task 2) |
| Transparent background for PNG and SVG, with a checkerboard behind the preview | gone | back, and checked on white (Tasks 1 and 2) |
| Copy the picture | gone | back (Task 2) |
| Smallest and largest version | gone | back under "More settings" (Tasks 1 and 2) |
| Version, size and error correction of the finished code | gone | back for one code (Task 2) |
| Ctrl+Enter makes the code | gone | back, in both ways to work (Task 2) |
| PNG and SVG of the same code without a new run | gone | back for one code (Task 2) |
| Scan line and glow when a code is made | gone | back, short, not with reduced motion (Task 2) |
| Three.js and fonts from other sites | gone on purpose | stays gone: everything comes from the page's own folder |
| An error as a browser alert | text beside the form | stays as text |

## Global Constraints

- Keep every Project Nayuki copyright notice. The README names them first and says what is theirs.
- Everything runs in the browser. No text the user enters leaves the page. The page's policy still forbids every connection (`default-src 'none'`, no `connect-src`); only `font-src 'self'` is added.
- No script, style, font or picture from another site.
- Every picture, one or many, PNG or SVG, transparent or not, is read back before the user gets it. Only codes that passed can be downloaded or copied.
- A transparent code is read back on white, and the page warns that it cannot be read on a dark background.
- The 3D background never slows a batch: it stands still while codes are made and checked. It stands still while the tab is hidden. It is not started with `prefers-reduced-motion: reduce`, without WebGL, or when WebGL would run on the processor (`failIfMajorPerformanceCaveat`).
- Works at 390 px and 1440 px, with the keyboard only, and with reduced motion. Text contrast at least 4.5, controls at least 44 px high.
- New libraries are listed with their licence text in `licenses.txt`.
- No history rewrite, no push.
- Ponytail rule: the smallest complete change, no abstraction used once.

## Review Focus

- The graphics driver stops while the page is open (`webglcontextlost`): the page goes on without a background. (Task 2)
- The user changes a setting after a single code was made: the picture and the download buttons never show an old result as if it were the new one. (Task 2)
- The clipboard is refused or missing: a clear text, the download still works. (Task 2)
- A light code colour with a transparent background: it fails with a reason, because the check is on white. (Task 1)
- Smallest version larger than largest version: a clear text, no code. (Task 1)

---

### Task 1: The engine

**Files:**
- Modify: `src/code.ts`, `src/check.ts`, `src/batch.ts`, `src/worker.ts`, `src/main.ts` (only so that it still compiles and works: `light: string | null`, `smallest`, `largest`, white behind the picture)
- Test: `test/code.test.ts` (or the file that tests `code.ts` now), `test/check.test.ts`, `test/batch.test.ts`, `e2e/page.spec.ts` (time limits)

**Interfaces:**
- Produces:
  - `Look.light: string | null`; `null` means transparent: alpha 0 in `pixels`, no background path in `svg`
  - `encode(text: string, level: Level, smallest = 1, largest = 40): Code`
  - `Settings` gains `smallest: number; largest: number`
  - `pixelsOf(image)` in `src/main.ts` draws on white first

- [ ] **Step 1: Failing tests**
  - `pixels` with `light: null` gives alpha 0 for light squares and 255 for dark ones; `svg` with `light: null` has exactly one `path`
  - a transparent code laid on white passes the check; with the code colour `#ffff00` it fails with "too alike"
  - `encode('hi', 'M', 5, 40).version` is 5; `encode('hi', 'M', 10, 5)` throws `The smallest version is larger than the largest one.`; a text that does not fit version 2 with `largest` 2 throws `The text does not fit into version 2. Allow a larger version.`; the message for version 40 stays as it is
  - `check` of a version 40 picture at 20 pixels for each square takes less than 2 seconds in Vitest on this computer (it took about 6) and still fails for: another text, weak contrast, a picture whose code is damaged. A picture with 1 or 2 pixels for each square gives the same answers as before
  - tab-separated (pasted from a spreadsheet): the cell `"Kopi" enak` stays `"Kopi" enak`; `"Kopi"` stays `"Kopi"`; a cell in quotes with a line break, a tab, a comma, a semicolon or a doubled quote inside is read as CSV as before; comma-separated tables do not change
  - file names: a name of 100 emoji gives at most 200 bytes in UTF-8, never half a character, and still leaves room for ` (500).png`; `con.txt` and `COM1.a.b` are changed so that Windows accepts them, `console` and `icon.con` are not
- [ ] **Step 2:** `npx vitest run` → the new tests FAIL for the stated reason
- [ ] **Step 3: Implement.** Large pictures: contrast is measured on the whole picture; the reader first gets a copy made smaller by a whole number so that its longest side is at most 1,300 pixels, each pixel the average of its block; if the reader finds nothing there, it gets the whole picture. The size of a square is counted in pixels of the whole picture.
- [ ] **Step 4:** The test with 500 codes gets 240 seconds in total and 200 seconds for the run, so that a slow GitHub computer does not fail it.
- [ ] **Step 5:** `npx vitest run`, `npm run build`, `BROWSER_CHANNEL=msedge npm run e2e` → PASS
- [ ] **Step 6:** Commit `feat: transparent codes, version limits and faster checks`

### Task 2: The page

**Files:**
- Create: `src/background.ts`
- Modify: `index.html`, `src/style.css`, `src/main.ts`, `vite.config.ts`, `package.json`, `package-lock.json`, `public/icon.svg` only if it differs from the old logo
- Test: `e2e/page.spec.ts`, `e2e/look.spec.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `startBackground(canvas: HTMLCanvasElement): { pause(): void; resume(): void }` in `src/background.ts`, loaded with `import()` after the page is ready.

- [ ] **Step 1: Failing browser tests**
  - Many codes: all tests that exist now still pass (they may open `/#many` and use new names of labels; nothing they check is dropped)
  - One code: the page opens with a finished, checked code for the example text; typing and Ctrl+Enter gives a new one; version, size and error correction are shown; PNG and SVG download and both read as the text; Copy puts a PNG on the clipboard that reads as the text; a refused clipboard shows a text; after a change of the text or a setting the old picture is marked as old and cannot be downloaded or copied until a new one is made; an empty text shows a reason
  - Transparent: a PNG from one code and one from a batch have alpha 0 in the corner; the SVG has no background; the warning about dark backgrounds is visible only when transparent is on, and is linked to the control with `aria-describedby`; the colour of the background cannot be changed then
  - Background: it draws (compare two frames); it stands still during a batch and goes on after it; it stands still when `document.hidden` is true; with reduced motion, without WebGL and after `webglcontextlost` there is no error in the console and a code can be made. Headless browsers draw on the processor, so a test that needs the background removes `failIfMajorPerformanceCaveat` in an init script
  - 500 codes with the background on: the longest block of the page stays under 200 ms
  - no request to another host, the policy still blocks a connection from the page and from the worker, and the fonts load (`document.fonts.check`)
  - keyboard only: from the top of the page to a downloaded code, in both ways to work; the focus is always visible
  - nothing sticks out at 390 px and 1440 px in both ways to work; every control is at least 44 px high
  - the results heading is a heading for screen readers, and the status is a separate element with `role="status"`
- [ ] **Step 2:** Run them → FAIL for the stated reason
- [ ] **Step 3: Build it** with the skill `frontend-design:frontend-design`, from the old page: colours `#050810`, `#00f5c4`, `#7b5cff`, `#ff5c8a`, Syne for titles, DM Mono for text, the glass card, the grain, the logo, 1,200 points of size 0.15 with opacity 0.6 in three colours, torus knot (8, 2.2, 100, 16) as a wire with opacity 0.025, the old speeds and the pixel ratio of at most 2. The old grey `#6b7280` is too dark on this background: use a lighter one. "One code" is open when the page loads; `#many` opens "Many codes". The headings and texts say what the page does; "Beautifully." and similar claims do not come back.
- [ ] **Step 4:** `licenses.txt` gets three, Syne and DM Mono. `npm run build` → look at the size of the files: the background must not be in the first script.
- [ ] **Step 5:** `npx vitest run`, `BROWSER_CHANNEL=msedge npm run e2e` → PASS. Look at screenshots at 390 px and 1440 px, both ways to work, with and without a result, and with reduced motion.
- [ ] **Step 6:** Commit `feat: the old look, the 3D background and single codes are back`

### Task 3: Documents

**Files:**
- Modify: `README.md`, `docs/DECISIONS.md`, `docs/PROGRESS.md`, `docs/HUMAN.md`, `docs/PRD-final.md`, `docs/PLAN.md`, `docs/HASIL-SEMALAM.md`

- [ ] **Step 1:** Strike the old decisions that no longer hold with `~~...~~` (3D background, web fonts, transparent background, "copy", version limits) and add the new ones below; delete none. The six known limits become a table with the test that proves each fix. `.claude/skills/vite-patterns` stays, because the owner uses it: say in the README that it is a work instruction and not part of the product.
- [ ] **Step 2:** `docs/HUMAN.md` in simple Indonesian, shortest task first, only what needs the owner: read, Pages setting, push, a real phone (also with a transparent code on white and on dark paper).
- [ ] **Step 3:** Commit `docs: what came back and what is left for the owner`
