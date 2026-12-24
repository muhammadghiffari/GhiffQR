# GhiffQR Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Checked batches of QR codes. **Spec:** `docs/PRD-final.md`

*24 December 2026: tasks 1 to 4 are done, task 5 is written and has not run (see `docs/PROGRESS.md`). What was added after it is in `docs/PLAN-2.md`.*

- [ ] **1. Credit and cleanup.** README, licence, `.gitignore`, remove `node_modules` from git, keep only the TypeScript library. Commit
- [ ] **2. Batch.** Failing tests first: normal text, Indonesian text with symbols, two rows with the same name, an empty row, text that is too long, a file with 501 rows. Commit
- [ ] **3. Check.** Read each picture back and compare. Test with low contrast and a very small size: both must be reported. Commit
- [ ] **4. Page.** ~~One screen: paste or upload, preview, results, download.~~ One page with two ways to work, "One code" and "Many codes" (`docs/PLAN-2.md`). Check with the Chrome DevTools MCP using 500 rows; the page must stay responsive. Commit
- [ ] **5. Publish.** GitHub Actions to GitHub Pages. Steps for the repo setting go in `docs/HUMAN.md`. Commit
