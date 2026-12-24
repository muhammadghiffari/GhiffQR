# Progress

| Task | State | Proof |
|---|---|---|
| 1 Credit and cleanup | done | `git ls-files \| grep -c node_modules` → 0 (it was 1,614); `git diff cc35b14:typescript-javascript/qrcodegen.ts HEAD:vendor/qrcodegen.ts` → only the lines at the end |
| 2 Batch | done | `npx vitest run test/batch.test.ts` → 12 passed |
| 3 Check | done | `npx vitest run test/check.test.ts` → 15 passed; weak contrast and 1 pixel squares are reported |
| 4 Page | done | `BROWSER_CHANNEL=msedge npm run e2e` → 14 passed in Edge. 500 codes took 16 to 22 s ~~and never blocked the page for 50 ms or more~~ (replaced below). Looked at 390 px and 1440 px. The Chrome DevTools MCP was not available, so Playwright did this check |
| 5 Publish | written, not run | `.github/workflows/pages.yml` needs a push and one setting, see `docs/HUMAN.md`. The built page was tested from a subfolder like `/GhiffQR/` on this computer |
| Independent review | done | A reviewer that did not write the code found no critical and 4 important problems, all reproduced. Fixed with a test that failed first: double click on Stop, worker without the no-connection rule, empty line above the header, spaces after the comma. Also fixed: Stop with a wrong setting, old results after a refused table, a slow header check. New test: every file in the ZIP says what its row says |

## Finish line of the PRD

As of the first night. The current one, with R6 to R9, is in `docs/PRD-final.md`.

| ID | Result | Proof |
|---|---|---|
| R1 Credit | pass | `LICENSE`, `README.md` and `vendor/qrcodegen.ts` name Project Nayuki; the build ships `licenses.txt` |
| R2 Clean repo | pass | `git ls-files \| grep -c node_modules` → 0; one library in `vendor/` |
| R3 Batch | pass | browser tests: 500 rows, PNG and SVG, ZIP contents compared with the table |
| R4 Checked | pass | `test/check.test.ts`, browser tests for failures with their reason |
| R5 Published | **not yet** | The built page works at 390 px and 1440 px on this computer. Publishing needs the owner: `docs/HUMAN.md` |

## Second plan (`docs/PLAN-2.md`)

| Task | State | Commits |
|---|---|---|
| 1 Engine: transparent codes, version limits, faster checks | done, reviewed | `ac1b92d` |
| 2 Page: old look, 3D background, "One code" | done, one round of fixes after review | `014b79e`, `8971acb` |
| 3 Documents | done | this commit |

~~Last full run, on `8971acb`: `npx vitest run` → 37 passed. `npm run build` → no warnings. `BROWSER_CHANNEL=msedge npm run e2e -- --workers=1` → 48 passed in Edge.~~

Last full run, after the audit fixes (`3c54be3`): `npm test` → 50 passed. `npm run build` → no warnings. `BROWSER_CHANNEL=msedge npx playwright test --workers=1` → 54 of 55 passed in Edge. The 500-code test missed only its limit for the longest block: 219 ms, limit 200, while other work ran on the computer. Run again alone it passed in 2 of 3 runs (306 ms in the third). A block of the same kind came with the page from before the fixes: 350, 427 and 421 ms in three runs, and 765, 0 and 344 ms with the new page. These fixes were not run on Linux.

~~Last full run,~~ After the final review: `npx vitest run` → 42 passed. `npm run build` → no warnings. Browser tests: 50 passed in Edge. The steps of `.github/workflows/pages.yml` on Linux (WSL Ubuntu, Node 22, Chromium, `CI=1`; without the installation of the browser): 42 and 50 passed. Before the fixes 4 of 48 browser tests failed there.

With 500 codes and the background on, the longest block of the page was 101 ms in one measured run (the test allows 200, and 2000 on GitHub). This replaces "never blocked for 50 ms" above.

Built files: first script ~~166~~ 167 kB (62 gzip), background with three.js 538 kB (133 gzip, loaded later), style sheet 10 kB.

Four codes of version 40 at 20 pixels, in Edge, three runs each, with other work on the computer: sending the pixels to the worker took 85 to 252 ms for each code before the audit fixes. After them it took 0 to 23 ms, and 248 ms once. The longest block was 628, 879 and 1000 ms before and 481, 1083 and 515 ms after, so these runs do not prove a shorter block.

## The six known limits of the first night

| Limit of the first night | Now | Proof |
|---|---|---|
| ~~Very large codes are slow: version 40 at 20 pixels takes about 6 s each (measured by the reviewer).~~ | ~~fixed~~ faster since the final review | ~~`test/check.test.ts`: "the largest picture is checked quickly" (under 2 s; measured 2958 ms before, 476 and 759 ms after, on this computer)~~ That was the reading alone; making the picture was still slow. Making plus checking one PNG of version 40 at 20 pixels, in Edge on this computer, three runs each, one after the other: 8.3 to 8.6 s before, 1.6 to 2.6 s after. Another round, with other work on the computer: 6.2 to 8.0 s and 2.9 to 3.2 s. Tests: "the largest picture is made quickly", "the largest picture is checked quickly" |
| ~~A cell that is pasted from a spreadsheet and starts with a quote mark is read as CSV, so its quotes are lost or the table is refused.~~ | fixed | `test/batch.test.ts`: "a table pasted from a spreadsheet keeps the quotes that are part of a text" |
| ~~File names are cut at 100 characters, not bytes. `con.txt` is not treated as a reserved Windows name.~~ | fixed | `test/batch.test.ts`: "a long name of wide characters fits in a file name, with no character cut in half" and "a reserved name is changed even with an ending" |
| ~~The results heading is announced as a status, so screen readers do not list it as a heading.~~ | fixed | `e2e/look.spec.ts`: "the results have a heading, and the status is an element of its own" |
| ~~The time limits in the 500-code test could be tight on a slow GitHub computer.~~ | raised, not proven | the 500-code test in `e2e/page.spec.ts` now has 240 s; it has never run on GitHub. It passed on Linux in WSL |
| ~~`.claude/skills/vite-patterns` is a copied work instruction for the coding assistant, not part of the product and not the owner's text.~~ | explained, stays | `README.md` says that it is a work instruction and not part of the product |

## Known limits now

- Not tried in Firefox or Safari, and not with a real phone. Firefox is not installed on this computer and the owner allowed no other software. All three stay optional for the owner.
- How smoothly the background moves was not measured.
- GitHub CI and GitHub Pages never ran. The steps of the check passed on Linux in WSL with nothing else running. ~~With another browser suite on the computer the longest block there was 3 to 7 s, and that test failed;~~ The longest block there was 5.6 and 7.2 s with another browser suite on the computer, and 3.0 s in one run where the load was not recorded; that test failed each time. Alone it was 137 to 753 ms.
- Pasting 500 lines into the table can block Edge for 1 to 4 s. A bare text field does the same, so it is the browser.
- The contrast test does not cover the large title or the notice under the switch.
- ~~A table with tabs: a cell that starts with a quote and never closes can join a later row without a message.~~ Reported since the audit: a cell with both a tab and a line break gives no code. So a real cell that holds both is refused too. Still without a message: a next row that has only one column, because then the joined cell holds no tab.
- A CSV file (comma or semicolon): when one text starts with a stray quote and a later one ends with one, the rows between them become one text without a message. `a,"Kopi`, `b,Teh"` reads exactly like a real text with a line break and a comma, for example an address, so the page cannot tell them apart. A program that saves CSV writes such quotes twice, so this happens only in a table written by hand.
- ~~A text too long for version 40, with a lower largest version set, is told to allow a larger version.~~ Fixed in `014b79e`.
- ~~File names: Windows also reserves `COM¹`, `LPT²`, `CONIN$` and `CONOUT$`. These are not changed.~~ Fixed after the final review.
- A smallest version above the largest is reported on every row of a batch.
- The limits of the speed tests (2 s for checking, ~~1 s~~ 0.5 s for making) could be tight on a slow computer.

## 2026-12-25: full-width page

Full width, GSAP, Motion button, the last code as 3D blocks. `BROWSER_CHANNEL=msedge npx playwright test --workers=2` → all passed in Edge, the 500-code test among them (limit 200 ms). GSAP adds 70 kB to the first load.

From a fresh clone on Linux (WSL, Node 22, Chromium) at `ddd646f`, with the steps of the CI file: `npm ci`, `npm test` → 50 passed, `npm run e2e` → 59 passed. This replaces the earlier final check.
