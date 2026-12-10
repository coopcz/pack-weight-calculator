# Pack Weight Calculator

A small backpacking planner that runs entirely in the browser (plain HTML, CSS and JavaScript, no build step).
Check off gear, add your own items, and watch your total pack weight update live. It warns you when you pass a
target percentage of your body weight (20% by default).

**Live app:** https://coopcz.github.io/pack-weight-calculator/

## Features
- Pre-filled gear list grouped by category, with a per-category subtotal
- Add and delete your own items
- Body weight and an editable target percentage, with a color-changing meter and an over-target banner
- **Unit toggle:** switch between lb/oz and kg/g
- **Item quantities:** set how many of an item you are carrying (e.g. 3 water bottles)
- Everything is saved in your browser (localStorage)

## Run locally
Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## How it works
- `index.html`: page structure
- `styles.css`: layout, meter colors, dark mode
- `app.js`: state, rendering and saving. Item weights are always stored in ounces and body weight in pounds;
  the unit toggle only changes how values are displayed and typed.
