# Decisions

- The library moved to `vendor/qrcodegen.ts`. The demos and the other languages are linked in the README. Both are still in the git history.
- The licence is MIT for everything, with both names. The old `package.json` of the page said ISC but named no author, and there was no licence file. The owner agreed to MIT for their own part on 2026-12-25.
- The first line must be `name,text`. Guessing the columns could turn a wrong file into 500 wrong codes.
- A row with too many columns is reported and not cut off, because a comma outside quotes is the usual mistake.
- Empty lines are skipped. A row without a text is reported. A row without a name is called `row-<number>`.
- Same names get a number. Capital letters do not make a name different, because Windows and macOS see one file.
- jsQR found every code in 300 tries with 2 pixels or more for each square. With 1 pixel it still read 50 of 60, but a camera would have trouble, so the check has its own limit of 2 pixels.
- jsQR also reads grey 120 on white. Contrast below 3 is reported even if jsQR can read it. The number 3 is the WCAG limit for graphics, not a measurement with phones.
- Light codes on a dark background are reported, because many cameras do not read them.
- Each finished file, PNG or SVG, is opened as a picture by the browser, and those pixels are checked. The check does not see how the picture was made.
- Only codes that passed go into the ZIP.
- ~~The old page is replaced. Its 3D background, web fonts and animation loaded scripts and fonts from other sites, which does not fit "everything runs in the browser". Its settings for the smallest and largest version, the transparent background and "copy" are gone too: a transparent code cannot be checked without knowing what is behind it.~~ Replaced on 24 December 2026, see below.
- The finished page has a policy that forbids every connection, so a text cannot leave it even by mistake. The worker is built into the page, because a worker in its own file does not follow that policy.
- Spaces around a cell are dropped, because `menu, https://…` is a natural way to write. Spaces between quotes stay.
- After Stop, clicks are ignored for half a second, so that a double click does not start a new run.

## 24 December 2026: what was lost comes back

- The old look and the 3D background are back. three.js and the fonts are served from the page's own folder, so nothing is loaded from another site. The policy gains only `font-src 'self'`.
- The background is a separate file, loaded after the first code. It does not start with reduced motion, without WebGL, or when WebGL would run on the processor. It stands still in a hidden tab and while codes are made.
- "One code" is back and opens first, because the page that is online now is for one code. "Many codes" is at `#many`.
- A transparent background is back. The code is read back on white, and the page says that it cannot be read on a dark background.
- Copy, the smallest and largest version, Ctrl+Enter and version, size and error correction of the finished code are back.
- The library raises the error correction when there is room. The page shows the real level, so it can say Q after M was chosen.
- Codes made before a change can still be downloaded, and the status says that they were made before the change. They are right for their table, and removing them would lose work.
- A large picture is first read from a smaller copy, and whole if nothing is found. This is faster for good codes. A failing large picture is read twice.
- In a table with tabs, quotes stay part of the text, unless the quoted cell holds a line break, tab, comma, semicolon or doubled quote.
- Not restored: the "v1.0" badge, the flash icon on the button, the drawing in the empty preview.

## 24 December 2026: after the audit

- In a table with tabs, a cell with both a tab and a line break is refused, because two joined rows look like that. A real cell with both is refused too, and the message says that saving the table as CSV helps. In a CSV file it is allowed, because there a comma and a line break are normal in one text.
- Names are also compared in one Unicode form, because macOS sees both ways to store "é" as one name. The file name stays as typed.
- ~~A reason in an error line goes away once a change has corrected it. While the reason stays true it stays as it is, also with an old number of bytes, so that a screen reader does not read it aloud with every letter. To know this, the page tries the code again without showing it.~~ Replaced after the review: too much code for a small gain.
- Any change to the form empties the error line it belongs to. The next press says again what is still wrong.

## 2026-12-25: full width, after the owner looked at the page

- The owner wants no boxed layout. The 900 px card is gone: header, headline, settings, result and footer reach both edges at every width.
- ~~The background does not start with reduced motion.~~ It is now drawn once and stands still. On the owner's laptop Windows animations are off, so the page had looked as if the 3D background was deleted.
- A Motion button switches all movement on or off and is remembered in the browser (`localStorage`, nothing leaves it). It wins over the setting of the computer, because the person pressed it. It also is the way to stop motion that WCAG 2.2.2 asks for.
- ~~The wire knot~~ is replaced by the last code, built out of 3D blocks from the picture that was checked. It is decoration, and only the picture in Preview is meant to be scanned.
- GSAP 3.15.1 is new. The old repo listed it, but no page used it. Its licence is free of charge but not open source.
