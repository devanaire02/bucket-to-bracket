# Bucket-to-Bracket

A.A.I. Research Intelligence: an educational tool on tax-efficient retirement income and pre-tax saving.

**Live page:** https://devanaire02.github.io/bucket-to-bracket/

It has two doors:

- **Drawing income** is for retirees. It shows the order to draw from four buckets (taxable, IRA/401(k), Roth/HSA and a nonqualified annuity), Roth conversions up to a chosen bracket, the years ahead, and what heirs keep.
- **Still saving** is for people still working. It finds the pre-tax "sweet spot," meaning how much pre-tax money is worth having at retirement given the bracket you plan to draw in. It also shows a year-by-year saving path.

Each door has a presentation mode (P), and a "How it's figured" drawer (H) that shows where each figure comes from.

## Files

- `index.html` is the whole tool in one file. It's built, so don't edit it by hand.
- `src/shell.html` holds the markup and CSS. `src/fonts.css` holds the embedded Archivo and Spectral fonts. `src/engine.js` holds the tax and projection math, including the yearly figures block (`TAX`). `src/ui.js` holds everything on screen.
- Run `node build.mjs` to write `index.html` and `dist/Bucket-to-Bracket.html`.

## Yearly figures

The tax brackets, deductions and contribution limits are kept by tax year in `TAX`, at the top of `src/engine.js`. Each year has a source and a last-checked date, and the page shows both.

Educational illustration · Not tax or investment advice
