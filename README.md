# Jeff Kosinski — portfolio

A plain HTML/CSS/JS site: no build step, no framework. Made for GitHub Pages.

```
index.html             Home: scroll-driven reel → intro → work grid
project.html           One page for every project (project.html?p=<slug>)
assets/js/projects.js  ALL content: your intro, reel, and the project list
assets/js/site.js      Reel scroll effect, thumbnails, project page
assets/css/site.css    Look and feel (colors and fonts at the top)
```

## Add or edit a project

Open `assets/js/projects.js` and copy one `{ ... }` block. `vimeo` is the
number at the end of the Vimeo URL. Thumbnails come from Vimeo automatically;
hovering a card plays a muted loop.

Still to fill in: your reel's Vimeo ID (`SITE.reel.vimeo`), the LinkedIn
link, and the bracketed `[placeholder]` text on each project.

## Clients

`SITE.clients` lists the clients shown under the intro. Clicking one filters
the work to projects whose `client` matches that name exactly.

## Preview locally

In VS Code, install the **Live Server** extension, then right-click
`index.html` → *Open with Live Server*. (Opening the file directly with
file:// also works, but thumbnails load more reliably through a server.)

## Publish on GitHub Pages

1. Create a new repo on GitHub, e.g. `jeffkosinski.github.io` (that name
   gives you the root URL) or any name (gives `username.github.io/name`).
2. In VS Code's terminal, inside this folder:
   ```
   git init
   git add .
   git commit -m "First version"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
3. On GitHub: repo → Settings → Pages → Source: *Deploy from a branch*,
   Branch: `main`, folder `/ (root)` → Save. The site is live in a minute.

## Vimeo settings

For the reel and hover loops to autoplay without Vimeo's controls, each
video must allow embedding on your domain (Vimeo → video → Settings →
Embed). The `background=1` mode needs a paid Vimeo plan (Plus or higher);
without it, videos still play but show Vimeo's player controls.
