# Steps only the owner can do

Nothing was pushed. The work is on the local branch `final/checked-batches`.

## 1. Read the changes
`git log --stat origin/main..final/checked-batches`, or run `npm ci` and `npm run dev`.

Check two decisions that are yours:
- **Licence:** your part is now MIT, like the library. The old `package.json` of the page said ISC. To change it, edit `LICENSE`, `README.md` and `package.json`.
- **Old page:** the old single-code page with the 3D background is replaced. It is still in the git history (`11ad898:index.html`).

## 2. Change the Pages setting before the merge
https://muhammadghiffari.github.io/GhiffQR/ is on now and shows the files of `main` as they are. The new page has to be built first, so with the old setting visitors would see a page that does nothing.
1. Open the repo on GitHub, then Settings, then Pages.
2. Under "Build and deployment", set Source to **GitHub Actions**. The old page stays online until the first new publish.

## 3. Push and merge
1. The push address of this clone was switched off. Set it again: `git remote set-url --push origin https://github.com/muhammadghiffari/GhiffQR`
2. `git push -u origin final/checked-batches`, then open a pull request to `main`.
3. Wait until the check "Test and publish" is green, then merge. The page is published by itself.
4. Open the page on a phone and on a computer, and make the example codes.

## 4. Try a few codes with a real phone
The check in the page is done by a program. Print two or three codes at the size you want and scan them.
