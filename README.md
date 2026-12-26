# PhishAwareAI website

The code for https://www.phishawareai.org. It is hosted free on GitHub Pages. The domain and email are still at IONOS, so keep that plan.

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
- `static/detector.js`: finds the scam warning signs. This is a copy; the original, its tests and its accuracy scores are in the scam-detector project
- `static/questions.js`: the practice questions, copied from the live site
- `static/app.js`: makes the menu, checker, quiz, printing and form work

## Tests
```bash
node build.js && node --test
```
This tests the checker rules, the questions, and that every link on the site goes somewhere. It does not test how the pages look.

## Training totals
This is on. The steps below are how it was set up, in case it ever needs redoing.

The Training page can show how many people finished and the average scores, improvement and training time. The numbers live in a Google Sheet.
1. Make a blank Google Sheet. In it, open Extensions, then Apps Script, and paste in `counter/Code.gs`.
2. Choose Deploy, New deployment, Web app. Run it as you, and let anyone open it.
3. Paste the web app address into `STATS_URL` in `static/app.js`.
4. Change the lines saying scores aren't saved in `training.html` and `legal-notice.html`. A test fails until you do.

Totals show from the first person. To wait for more people, raise `SHOW_FROM` in `static/app.js`. The count is one per browser, so it is close to the number of people but not exact. Someone could still send fake scores, so look at the sheet now and then and delete rows that look wrong.

## Update the live site
GitHub Pages shows whatever is in the `docs/` folder. `static/CNAME` tells GitHub which domain to use, so don't delete it.
```bash
OUT=docs node build.js && OUT=docs node --test
```
Then commit and push. Changes show up after a minute or two.

## If the domain ever needs to go back
In IONOS, open phishawareai.org, choose Adjust destination, and connect it to MyWebsite NOW again.
