# Decisions

- The library moved to `vendor/qrcodegen.ts`. The demos and the other languages are linked in the README. Both are still in the git history.
- The licence is MIT for everything, with both names. The old `package.json` of the page said ISC but named no author, and there was no licence file. The owner can choose another one for their own part.
- The first line must be `name,text`. Guessing the columns could turn a wrong file into 500 wrong codes.
- A row with too many columns is reported and not cut off, because a comma outside quotes is the usual mistake.
- Empty lines are skipped. A row without a text is reported. A row without a name is called `row-<number>`.
- Same names get a number. Capital letters do not make a name different, because Windows and macOS see one file.
- jsQR found every code in 300 tries with 2 pixels or more for each square. With 1 pixel it still read 50 of 60, but a camera would have trouble, so the check has its own limit of 2 pixels.
- jsQR also reads grey 120 on white. Contrast below 3 is reported even if jsQR can read it. The number 3 is the WCAG limit for graphics, not a measurement with phones.
- Light codes on a dark background are reported, because many cameras do not read them.
- Each finished file, PNG or SVG, is opened as a picture by the browser, and those pixels are checked. The check does not see how the picture was made.
- Only codes that passed go into the ZIP.
- The old page is replaced. Its 3D background, web fonts and animation loaded scripts and fonts from other sites, which does not fit "everything runs in the browser". Its settings for the smallest and largest version, the transparent background and "copy" are gone too: a transparent code cannot be checked without knowing what is behind it.
- The finished page has a policy that forbids every connection, so a text cannot leave it even by mistake. The worker is built into the page, because a worker in its own file does not follow that policy.
- Spaces around a cell are dropped, because `menu, https://…` is a natural way to write. Spaces between quotes stay.
- After Stop, clicks are ignored for half a second, so that a double click does not start a new run.
