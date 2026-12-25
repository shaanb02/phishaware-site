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

## Training totals
This is on. The steps below are how it was set up, in case it ever needs redoing.

The Training page can show how many people finished and the average score before and after. The numbers live in a Google Sheet.
1. Make a blank Google Sheet. In it, open Extensions, then Apps Script, and paste in `counter/Code.gs`.
2. Choose Deploy, New deployment, Web app. Run it as you, and let anyone open it.
3. Paste the web app address into `STATS_URL` in `static/app.js`.
4. Change the lines saying scores aren't saved in `training.html` and `legal-notice.html`. A test fails until you do.

Totals show from the first person. To wait for more people, raise `SHOW_FROM` in `static/app.js`. The count is one per browser, so it is close to the number of people but not exact. Someone could still send fake scores, so look at the sheet now and then and delete rows that look wrong.

## Update the test address
The test copy is at https://shaanb02.github.io/phishaware-site/. GitHub Pages shows whatever is in the `docs/` folder. `BASE` adds the `/phishaware-site` part to every link.
```bash
BASE=/phishaware-site OUT=docs node build.js && BASE=/phishaware-site OUT=docs node --test
```
Then commit and push. When the real domain is connected, build without `BASE`.

## Before going live
- Delete the rows marked TEST in the Google Sheet, then set `HAS_TEST_DATA` to `false` in `static/app.js`.
- Connect the contact form. Right now it does not send anything.
- Read the Legal and privacy page and make sure it is true for the final setup.
- Remove the `noindex` line in `src/layout.html` so search engines can find the site.
