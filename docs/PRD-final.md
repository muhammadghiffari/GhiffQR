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
| R6 | Look | The old dark look and the 3D background, from the page's own files. Off with reduced motion or without WebGL, still while the tab is hidden or a batch runs |
| R7 | Transparent codes | One or many, PNG and SVG. Read back on white, with a warning about dark backgrounds |
| R8 | One code | One text gives one checked code at once: PNG, SVG, copy, version limits, Ctrl+Enter, as on the old page |
| R9 | Known limits | Large codes are checked fast, pasted quotes stay, file names work on Windows, the results heading is a heading |

*R6 to R9 were added on 24 December 2026 by the owner. The first line of this document ("one feature of its own") still names what is new here: the batch with a check.*
