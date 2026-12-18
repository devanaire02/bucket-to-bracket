# Bucket-to-Bracket

A.A.I. Research Intelligence: an educational tool on tax-efficient retirement income and pre-tax saving.

**Live page:** https://devanaire02.github.io/bucket-to-bracket/

It has two doors:

- **Drawing income** is for retirees. It shows the order to draw from four buckets (taxable, IRA/401(k), Roth/HSA and a nonqualified annuity), Roth conversions up to a chosen bracket, the years ahead, and what heirs keep.
- **Still saving** is for people still working. It finds the pre-tax "sweet spot," meaning how much pre-tax money is worth having at retirement given the bracket you plan to draw in. It also shows a year-by-year saving path that follows each person's age: the 401(k) catch-up from 50, the larger catch-up at 60 to 63, the HSA catch-up at 55, and catch-ups going Roth above the wage threshold. Other savings fill the HSA, the Roth IRA (directly when income allows, otherwise the backdoor) and after-tax 401(k) money converted to Roth before taxable, for whichever of those are ticked as open.

Each door has a Present mode (P) that steps through every screen, and a "How it's figured" tab that shows where each figure comes from. Click any part of a picture to see what it means.

## Files

- `index.html` is the whole tool in one file. It's built, so don't edit it by hand.
- `src/shell.html` holds the markup, `src/look.css` the styles and `src/fonts.css` the embedded Newsreader and Archivo fonts. `src/engine.js` holds the tax and projection math, including the yearly figures block (`TAX`).
- On screen: `src/app.js` (shared pieces, the yearly figures pull, the household panel), `src/door1.js` (Drawing income), `src/door2.js` (Still saving), `src/how.js` (How it's figured) and `src/present.js` (Present). `src/old/` keeps the earlier version's page code for reference.
- Run `node build.mjs` to write `index.html` and `dist/Bucket-to-Bracket.html`.

## Yearly figures

The tax brackets, deductions and contribution limits are kept by tax year in `TAX`, at the top of `src/engine.js`. Each year has a source and a last-checked date, and the page shows both.

`node build.mjs` also writes `figures.json`: the same figures on their own. The page carries a built-in copy, and on opening it reads the published `figures.json` from this site. A year in that file replaces the built-in one only if it was checked more recently, and a new year is added to the tax-year switch. The last good copy is kept in the browser, so a saved or emailed copy of the page stays current, and still opens offline. Every number is checked before it's used; anything that doesn't pass is ignored.

### Updating the figures each December

Add next year to `TAX` once these are out (usually October to November), then rebuild and publish:

| Figures | Source |
|---|---|
| Brackets, standard deduction and its 65+ add-on, 0% and 15% gains thresholds | IRS Rev. Proc. (inflation adjustments), e.g. Rev. Proc. 2026-35 for 2027 |
| 401(k) and IRA limits, catch-ups (50+ and 60 to 63), §415(c) cap, Roth catch-up wage threshold, IRA deduction and Roth IRA income ranges | IRS Notice (cost-of-living adjustments), e.g. Notice 2026-66 for 2027 |
| HSA limits | IRS Rev. Proc., e.g. Rev. Proc. 2026-24 for 2027 |
| IRMAA first tier and Part B premium | CMS Medicare premium fact sheet |
| QCD limit, federal estate exemption | IRS Rev. Proc. (inflation adjustments) |
| Illinois estate exemption | 35 ILCS 405 |

Set the year's `source` and `lastVerified`, run `node build.mjs`, and push `index.html` and `figures.json` together. A scheduled task drafts this each December as a pull request to review; nothing changes on the page until it's merged.

Educational illustration · Not tax or investment advice
