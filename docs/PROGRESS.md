# Progress

| Task | State | Proof |
|---|---|---|
| 1 Credit and cleanup | done | `git ls-files \| grep -c node_modules` → 0 (it was 1,614); `git diff cc35b14:typescript-javascript/qrcodegen.ts HEAD:vendor/qrcodegen.ts` → only the lines at the end |
| 2 Batch | done | `npx vitest run test/batch.test.ts` → 9 passed |
| 3 Check | done | `npx vitest run test/check.test.ts` → 15 passed; weak contrast and 1 pixel squares are reported |
| 4 Page | done | `BROWSER_CHANNEL=msedge npm run e2e` → 9 passed in Edge. 500 codes took 16 s and never blocked the page for 50 ms or more. Looked at 390 px and 1440 px. The Chrome DevTools MCP was not available, so Playwright did this check |
| 5 Publish | written, not run | `.github/workflows/pages.yml` needs a push and one setting, see `docs/HUMAN.md`. The built page was tested from a subfolder like `/GhiffQR/` on this computer |
