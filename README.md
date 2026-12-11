# Ahmad Elhawwary — portfolio

A static site with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

then visit http://localhost:8000.

## Put it on GitHub Pages

1. Copy everything in this folder (including the hidden `.nojekyll` file) into the root of a GitHub repository,
   for example your existing `Portofolio` repo, or a new repo named `AhmadElhawwary.github.io` for the shorter address.
2. Commit and push to the `main` branch.
3. On GitHub open the repo's **Settings → Pages**, set **Source** to "Deploy from a branch", pick `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://ahmadelhawwary.github.io/<repo-name>/`
   (or `https://ahmadelhawwary.github.io/` for the `.github.io` repo).

## Editing content

All text lives in `index.html`. Each section is marked with a comment (About, Work, Experience, Skills, Contact).
Project cards are the `<article class="card">` blocks inside `.work__track`.
Your resume download is `assets/Ahmad_Elhawwary_Resume.pdf`; replace that file to update it.

## What's inside

- `assets/css/style.css`: all styles and the colour palette (top of file).
- `assets/js/main.js`: scroll and pointer animations (GSAP + Lenis).
- `assets/js/shader.js`: the WebGL aurora behind the hero.
- `assets/vendor/`: GSAP and Lenis, bundled so the site works offline. Licence notes are beside them.
- `assets/fonts/`: Space Grotesk, Inter and JetBrains Mono (SIL Open Font License).

Motion respects the "reduce motion" system setting, and the page still works with JavaScript turned off.
