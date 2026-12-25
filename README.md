# PhishAwareAI website

A new design for phishawareai.org. It is a preview: the live site has not been changed.

## Look at it
```bash
node build.js
```
```bash
python3 -m http.server 8793 --bind 127.0.0.1 --directory site
```
Then open http://localhost:8793. You need Node, but there is nothing to install.

## Changing something
1. Edit the files in `src/` or `static/`. Never edit `site/`, because the build overwrites it.
2. Run `node build.js` and refresh the browser.

- `src/pages/`: one file per page
- `src/layout.html`: the menu and footer that every page shares
- `src/parts/`: pieces used on more than one page. `{{checker}}` in a page means "put parts/checker.html here"
- `static/style.css`: colours, fonts and layout
- `static/checker.js`: the rules that find scam red flags
- `static/questions.js`: the practice questions, copied from the live site
- `static/app.js`: makes the menu, checker, quiz, printing and form work

## Tests
```bash
node build.js && node --test
```
This tests the checker rules, the questions, and that every link on the site goes somewhere. It does not test how the pages look.

## Update the test address
The test copy is at https://shaanb02.github.io/phishaware-site/. GitHub Pages shows whatever is in the `docs/` folder. `BASE` adds the `/phishaware-site` part to every link.
```bash
BASE=/phishaware-site OUT=docs node build.js && BASE=/phishaware-site OUT=docs node --test
```
Then commit and push. When the real domain is connected, build without `BASE`.

## Before going live
- Connect the contact form. Right now it does not send anything.
- Read the Legal and privacy page and make sure it is true for the final setup.
- Remove the `noindex` line in `src/layout.html` so search engines can find the site.
