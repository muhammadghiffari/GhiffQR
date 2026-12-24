# Progress

| Task | State | Proof |
|---|---|---|
| 1 Credit and cleanup | done | `git ls-files \| grep -c node_modules` → 0 (it was 1,614); `git diff cc35b14:typescript-javascript/qrcodegen.ts HEAD:vendor/qrcodegen.ts` → only the lines at the end |
| 2 Batch | done | `npx vitest run test/batch.test.ts` → 12 passed |
| 3 Check | done | `npx vitest run test/check.test.ts` → 15 passed; weak contrast and 1 pixel squares are reported |
| 4 Page | done | `BROWSER_CHANNEL=msedge npm run e2e` → 14 passed in Edge. 500 codes took 16 to 22 s and never blocked the page for 50 ms or more. Looked at 390 px and 1440 px. The Chrome DevTools MCP was not available, so Playwright did this check |
| 5 Publish | written, not run | `.github/workflows/pages.yml` needs a push and one setting, see `docs/HUMAN.md`. The built page was tested from a subfolder like `/GhiffQR/` on this computer |
| Independent review | done | A reviewer that did not write the code found no critical and 4 important problems, all reproduced. Fixed with a test that failed first: double click on Stop, worker without the no-connection rule, empty line above the header, spaces after the comma. Also fixed: Stop with a wrong setting, old results after a refused table, a slow header check. New test: every file in the ZIP says what its row says |

## Finish line of the PRD

| ID | Result | Proof |
|---|---|---|
| R1 Credit | pass | `LICENSE`, `README.md` and `vendor/qrcodegen.ts` name Project Nayuki; the build ships `licenses.txt` |
| R2 Clean repo | pass | `git ls-files \| grep -c node_modules` → 0; one library in `vendor/` |
| R3 Batch | pass | browser tests: 500 rows, PNG and SVG, ZIP contents compared with the table |
| R4 Checked | pass | `test/check.test.ts`, browser tests for failures with their reason |
| R5 Published | **not yet** | The built page works at 390 px and 1440 px on this computer. Publishing needs the owner: `docs/HUMAN.md` |

## Known small limits, not fixed

- Very large codes are slow: version 40 at 20 pixels takes about 6 s each (measured by the reviewer).
- A cell that is pasted from a spreadsheet and starts with a quote mark is read as CSV, so its quotes are lost or the table is refused.
- File names are cut at 100 characters, not bytes. `con.txt` is not treated as a reserved Windows name.
- The results heading is announced as a status, so screen readers do not list it as a heading.
- The time limits in the 500-code test could be tight on a slow GitHub computer.
- `.claude/skills/vite-patterns` is a copied work instruction for the coding assistant, not part of the product and not the owner's text.
