# GhiffQR: final PRD

**Goal:** an honest small tool with one feature of its own. It does not need to be on the CV.

**Now:** 1,614 of 1,668 committed files are `node_modules`. There is no README and no licence file at the root.

| ID | Requirement | Accepted when |
|---|---|---|
| R1 | Credit | README and licence name Project Nayuki; notices are kept |
| R2 | Clean repo | No `node_modules`; one library (TypeScript); the rest linked, not copied |
| R3 | Batch | CSV with `name,text`, up to 500 rows, gives a ZIP of PNG or SVG files |
| R4 | Checked | Each code is read back with `jsQR` and compared with the original text. Failures are listed with the reason |
| R5 | Published | Works on GitHub Pages at 390 px and 1440 px |
