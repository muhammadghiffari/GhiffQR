# Audit GhiffQR

Date: 24 December 2026. Commit: `488f691` (branch `final/checked-batches`).

**What this repo does:** A web page that makes one QR code from a text, or up to 500 from a table. It reads every finished picture back before you can download it. Everything runs in the browser, there is no server.

**Load I assumed:** one person in one browser tab, at most 500 rows, codes up to the largest size (version 40 with 20 pixels per square).

## Must fix

1. **Two rows of a pasted table can become one code, without a message** (`src/batch.ts:L41-55`)
   - **What this is:** This code cuts a table into rows and cells. In a table with tabs (copied from a spreadsheet), a cell between quotes may hold a line break.
   - **Problem:** The rows `a⇥"Kopi`, `b⇥Teh"` and `c⇥Susu` (⇥ is a tab) give only two codes. Code `a` holds `Kopi`, a line break, and `b⇥Teh`. Row `b` is gone. The check compares with this wrong text, so it has nothing to report. `docs/PROGRESS.md` names this as a known limit.
   - **Fix:** In `readTable`, when the separator is a tab, give the row a `problem` if one cell holds both a tab and a line break. A swallowed row with two columns always brings both. Check the name cell too. Add one test with the rows above.
   - **If we skip it:** Somebody prints a wrong code, and one code is missing, while the page says that all codes can be read.
   - **Status:** fixed (`e21db77`)

2. **Two names that look the same can become one file on a Mac** (`src/batch.ts:L70-75`)
   - **What this is:** `unique` gives a number to a name that is already used, so that no file replaces another one.
   - **Problem:** The letter `é` can be stored in two ways: as one character, or as `e` plus an accent. Rows named `Café` in both ways both keep the name `Café`. Apple says that its file system sees both as the same name. So they cannot both be in one folder.
   - **Fix:** Compare the names in one form: use `free.normalize('NFC').toLowerCase()` in both places of `unique`. Add one test.
   - **If we skip it:** When the ZIP is opened on a Mac, one of the two codes can be replaced or refused.
   - **Status:** fixed (`e21db77`)

## Should fix

3. **Very large codes block the page for up to half a second each** (`src/main.ts:L43-49`, `L68-75`)
   - **What this is:** The page reads the pixels of each finished picture and sends them to the worker (a helper that runs beside the page).
   - **Problem:** The pixels are copied when they are sent. For version 40 at 20 pixels that is about 55 MB for each code. I measured 4 such codes in Edge, two runs: the page was blocked for up to 458 ms at a time. The 101 ms in `docs/PROGRESS.md` is for small codes.
   - **Fix:** Hand the pixels over instead of copying them: give `[picture.data.buffer]` as the second argument of `postMessage` for the job `check`. The page does not use them again. With this change, tried from outside the repo, the longest block was 226 ms and sending took 0 to 6 ms, not 52 to 270 ms.
   - **If we skip it:** The page jerks during a batch of very large codes, and needs more memory than necessary.
   - **Status:** fixed (`3c54be3`)

4. **The speed test for making a picture would hardly notice the old slow code** (`test/check.test.ts:L119-124`)
   - **What this is:** The test "the largest picture is made quickly" guards the faster way to paint pixels.
   - **Problem:** The limit is 1000 ms. The old code took 1160 ms on this computer, so on a slightly faster computer the old code passes. The new code took 88 ms today and 103 ms before.
   - **Fix:** Lower the limit to 500 ms. That is still about five times the time of the new code.
   - **If we skip it:** The slow code can come back and the test stays green.
   - **Status:** fixed (`e21db77`)

5. **The PRD names only the better of two measurements** (`docs/PRD-final.md`, line R9)
   - **What this is:** R9 says how long the largest PNG takes to make and check.
   - **Problem:** It says 1.6 to 2.6 s now and 8.3 to 8.6 s before. A second round gave 2.9 to 3.2 s now and 6.2 to 8.0 s before. `docs/PROGRESS.md` has both rounds.
   - **Fix:** Write the full range: 1.6 to 3.2 s now, 6.2 to 8.6 s before.
   - **If we skip it:** The document promises more than was measured.
   - **Status:** fixed (`3c54be3`)

6. **A cause is given for three slow runs, but it is known for only two** (`docs/PROGRESS.md`, "Known limits now")
   - **What this is:** The text explains why the page was blocked for 3 to 7 s in tests on Linux.
   - **Problem:** It blames another browser suite. For the run with 3019 ms the load was not recorded. The other suite is recorded only for the runs with 5598 and 7227 ms.
   - **Fix:** Write: "5.6 and 7.2 s with another browser suite on the computer; 3.0 s in one run where the load was not recorded".
   - **If we skip it:** If this test fails on GitHub, the reader looks for the wrong cause.
   - **Status:** fixed (`3c54be3`)

## Nice to have

7. **An old error stays after the mistake is corrected** (`src/main.ts:L334-344`)
   - **What this is:** The red line above the button says what is wrong.
   - **Problem:** Press "Make code" without a text: "Enter a text." appears. Now type a text: the message stays until the next press. I saw this in Edge. The code for the table works the same way.
   - **Fix:** Empty `#text-error` and `#error` in the `input` listener of the form.
   - **If we skip it:** The page says something that is no longer true for a moment.
   - **Status:** fixed (`3c54be3`, made shorter as in "Fix" by the commit "fix: shorter way to clear old errors, a way out for a cell with a tab")

8. **The advice for too many columns is wrong for semicolons and tabs** (`src/batch.ts:L30`)
   - **What this is:** A row with too many cells is reported with advice.
   - **Problem:** With `name;text`, the row `a;b;c` gives "Put a text with a comma between quotes". There is no comma in the row. A table with tabs gets the same advice.
   - **Fix:** Name the separator that was found: comma, semicolon or tab.
   - **If we skip it:** People with Excel in Indonesian get advice that does not help them.
   - **Status:** fixed (`e21db77`)

9. **Two small changes to a text are not mentioned** (`src/main.ts:L120`, `L281`)
   - **What this is:** The README says that a code reads exactly as your text.
   - **Problem:** "One code" drops spaces and empty lines at both ends: two spaces, `two spaces`, two spaces becomes `two spaces`. A CSV file goes through the text field, and browsers turn Windows line breaks (CR LF) into LF there. The unit test "keeps Indonesian text ..." expects CR LF to stay, but the page cannot do that.
   - **Fix:** Keep the behaviour, because it helps after pasting. Add one sentence to "What the check means" in the README.
   - **If we skip it:** The word "exactly" is not fully true.
   - **Status:** fixed (`3c54be3`), the unit test in `e21db77`

10. **The background keeps moving when reduced motion is switched on later** (`src/main.ts:L379`)
    - **What this is:** The page asks once, when it opens, if the person wants less motion.
    - **Problem:** A person opens the page, feels unwell, and switches animations off in Windows. The title stops, because the style sheet follows the setting. The 3D background goes on until the page is loaded again. I read this in the code and did not run it.
    - **Fix:** Listen to `change` of the same `matchMedia` and let `work()` also pause when it matches.
    - **If we skip it:** The setting helps only after a reload.
    - **Status:** fixed (`3c54be3`)

## For the owner

No feature has to go. Two choices are yours:

- **A pause button for the motion.** The accessibility rules (WCAG 2.2.2) ask for a way to stop motion that starts by itself and lasts longer than 5 seconds. ~~Today only the setting of the system does that.~~ Done on 2026-12-25: the Motion button.
- **`docs/.semalam-selesai`.** This file says only "done". Your script `semalam.sh`, outside this repo, uses its name. It can go when you no longer need that script.

`Verdict:` Good condition. Fix 1 first, then 2: they are the only cases I found where a code is wrong or lost without a message.

`Lean:` Nothing worth deleting. All 5 dependencies of the page are used.

**Checked without a finding:**
- 4,408 random codes (2 to 12 pixels per square) and 320 large ones: none was refused by mistake.
- A batch goes on when another tab is in front (Edge, 200 codes).
- A cell of 4.9 MB is read in 0.1 s.
- The npm list of known security problems has no entry for the 98 packages in `package-lock.json`.
- The versions of the four GitHub actions are the current main versions.
- `vendor/qrcodegen.ts` differs from Project Nayuki's file only by the lines at the end.

`Not checked:` Firefox, Safari, a real phone, a real Mac (finding 2 rests on Apple's text), GitHub Actions and GitHub Pages. I did not run the whole test suites. I did not review the inside of the libraries, the instruction in `.claude/skills`, or the old git history. I did not measure how smoothly the background moves. The browser checks used the build that was already in `dist`.
