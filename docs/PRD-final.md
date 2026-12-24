# GhiffQR: final PRD

**Goal:** an honest small tool with one feature of its own. It does not need to be on the CV.

~~**Now:** 1,614 of 1,668 committed files are `node_modules`. There is no README and no licence file at the root.~~ That was the start. The state is below.

| ID | Requirement | Accepted when |
|---|---|---|
| R1 | Credit | README and licence name Project Nayuki; notices are kept |
| R2 | Clean repo | No `node_modules`; one library (TypeScript); the rest linked, not copied |
| R3 | Batch | CSV with `name,text`, up to 500 rows, gives a ZIP of PNG or SVG files |
| R4 | Checked | Each code is read back with `jsQR` and compared with the original text. Failures are listed with the reason |
| R5 | Published | Works on GitHub Pages at 390 px and 1440 px |
| R6 | Look | The old dark look and the 3D background, from the page's own files. ~~Off with reduced motion or~~ Still with reduced motion (decision of 2026-12-25), off without WebGL, still while the tab is hidden or a batch runs |
| R7 | Transparent codes | One or many, PNG and SVG. Read back on white, with a warning about dark backgrounds |
| R8 | One code | One text gives one checked code at once: PNG, SVG, copy, version limits, Ctrl+Enter, as on the old page |
| R9 | Known limits | Large codes are checked fast, pasted quotes stay, file names work on Windows, the results heading is a heading |

*R6 to R9 were added on 24 December 2026 by the owner. The first line of this document ("one feature of its own") still names what is new here: the batch with a check.*

## Done means

This PRD has no own "Done means" list, so each "Accepted when" above is checked here. ~~State of commit `8971acb`: vitest 37 passed, build clean, 48 browser tests passed in Edge.~~ ~~State after the final review: vitest 42 passed, build clean, browser tests 50 passed in Edge and 50 passed in Chromium on Linux (WSL).~~ ~~State after the audit fixes: vitest 50 passed, build clean, browser tests 54 of 55 passed in Edge. The 500-code test missed its time limit on a busy computer and passed in 2 of 3 runs after that, see `docs/PROGRESS.md`. The last run on Linux (WSL) was before these fixes: 50 passed. Tests in quotes are in the file named before them.~~ State on 25 December 2026, full-width page: vitest 50 passed, build clean, browser tests 59 of 59 passed from a fresh clone in Chromium on Linux (WSL).

| ID | Line | Result | Proof |
|---|---|---|---|
| R1 | README and licence name Project Nayuki; notices are kept | pass | `README.md`, `LICENSE`, header of `vendor/qrcodegen.ts`; the build writes `licenses.txt` |
| R2 | No `node_modules`; one library; the rest linked | pass | `git ls-files "*node_modules*"` prints nothing; only `vendor/qrcodegen.ts`; link in `README.md` |
| R3 | CSV `name,text`, up to 500 rows, ZIP of PNG or SVG | pass | `test/batch.test.ts` "500 rows are fine, 501 rows are refused"; `e2e/page.spec.ts` "500 codes: ...", "SVG files are read back too" |
| R4 | Each code read back and compared; failures with reason | pass | `test/check.test.ts`; `e2e/page.spec.ts` "codes that fail are listed with the reason and stay out of the ZIP", "every file in the ZIP says what its row says, ..." |
| R5 | Works on GitHub Pages at 390 px and 1440 px | **not yet** | Both widths pass on this computer (`e2e/look.spec.ts` "nothing sticks out at ..."). GitHub Pages never ran: owner, `docs/HUMAN.md` |
| R6 | 3D background from own files; still with reduced motion, off without WebGL; still in a hidden tab or during a batch | pass | `e2e/look.spec.ts` "it moves, stands still in a hidden tab and during a batch, ...", "with reduced motion it is a still picture, ...", "it is not even loaded with ...", "fonts and pictures come from the page itself, ..." |
| R6 | The old dark look | **not yet** | No test can say that it looks like the old page. The owner looks |
| R7 | Transparent, one or many, PNG and SVG, read on white, with a warning | pass | `e2e/page.spec.ts` "transparent: one code and a batch pass the check ...", "transparent: a light code fails, ..." |
| R8 | One text gives one checked code: PNG, SVG, copy, version limits, Ctrl+Enter | pass | `e2e/page.spec.ts` "one code: ..." tests, "Copy puts a picture on the clipboard ...", "versions outside 1 to 40 are refused, ..." |
| R9 | Large codes fast, pasted quotes stay, file names work on Windows, results heading | pass | The tests in the table of `docs/PROGRESS.md`. ~~Rare reserved names such as `COM¹` are not changed;~~ `COM¹` to `COM³`, `LPT¹` to `LPT³`, `CONIN$` and `CONOUT$` are changed too. The largest PNG (version 40 at 20 pixels) takes ~~1.6 to 2.6 s~~ 1.6 to 3.2 s to make and check in Edge on this computer, ~~8.3 to 8.6 s~~ 6.2 to 8.6 s before (two rounds, the slower one with other work on the computer). No file was saved on a real disk under a reserved name |

Not part of any line, and not done: Firefox, Safari, a real phone, a measurement of how smooth the background is. Firefox is not installed on this computer and the owner allowed no other software; trying these browsers is optional for the owner.

