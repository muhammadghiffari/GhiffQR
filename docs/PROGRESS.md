# Progress

| Task | State | Proof |
|---|---|---|
| 1 Credit and cleanup | done | `git ls-files \| grep -c node_modules` → 0 (it was 1,614); `git diff cc35b14:typescript-javascript/qrcodegen.ts HEAD:vendor/qrcodegen.ts` → only the lines at the end |
| 2 Batch | done | `npx vitest run test/batch.test.ts` → 9 passed |
| 3 Check | done | `npx vitest run test/check.test.ts` → 15 passed; weak contrast and 1 pixel squares are reported |
| 4 Page | not started | |
| 5 Publish | not started | |
