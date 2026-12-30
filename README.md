# Delivery date section for Shopify

Shows shoppers when an order placed now should arrive, and changes the dates by itself when the shop is closed.

> Order now and get it between Thu, Jan 7 and Tue, Jan 12.
> We're on a break. Packing starts again on Mon, Jan 4.

## Why

Many small shops close for the holidays but keep showing their normal delivery promise. A shopper expects a parcel that nobody is there to pack.

## What the shop owner can change

Everything is in the theme editor, with no code:

- packing days, delivery days and the same-day cut-off hour
- Saturday delivery
- the first and last day of a holiday break
- all texts and the accent colour

## Install

1. In Shopify admin, open **Online Store > Themes > Edit code**.
2. In `sections`, add a file called `delivery-date.liquid` and paste in [the section](sections/delivery-date.liquid).
3. Open the theme editor, go to a product page and add the **Delivery date** section.

Needs an Online Store 2.0 theme. Try it on a copy of your theme first.

## How it works

- **Liquid** prints the settings and a fallback text. It hides the section for sold-out and digital products.
- **JavaScript** works out the date in the browser, because Shopify caches pages and a date printed by Liquid can be out of date.
- It uses the shop's time zone, so the cut-off is right for shoppers in other countries.
- Settings that make no sense, such as a fastest time longer than the slowest, show the fallback text.

## Limits

- Weekends are Saturday and Sunday. Public holidays outside the break are not skipped.
- It's an estimate and doesn't ask the carrier.
- The section sits below the main product area, not next to the buy button.
- It reads the variant that is selected when the page loads. It doesn't hide itself if the shopper then picks a sold-out one.
- Checked with unit tests, Shopify Theme Check and a page rendered with [LiquidJS](https://liquidjs.com/) in Chrome. Not yet run in a live store.

## Tests

The date logic has tests for weekends, the cut-off, time zones and holiday breaks:

```
node --test
```

Built with help from an AI coding assistant.
