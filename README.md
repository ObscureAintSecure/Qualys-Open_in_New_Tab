# Open in New Tab for Qualys

Chrome/Edge extension that adds "open in new tab" to Qualys links that are JavaScript-only, like the VMDR dashboard widgets.

Not affiliated with, endorsed by, or sponsored by Qualys, Inc.

## Use

| Action | Result |
|---|---|
| Ctrl+click (Cmd+click on Mac) | Opens in a new focused tab |
| Middle-click | Opens in a new focused tab |
| Right-click > "Open in new tab (Qualys)" | Opens in a new focused tab |
| Plain click | Unchanged, opens in the same tab |

The original tab is never touched. Real `<a href>` links are left alone, so the browser's normal behavior applies to them.

## Install from source

1. Go to `chrome://extensions` (or `edge://extensions`) in the browser profile you use for Qualys. Extensions are per profile.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick this folder.
4. Reload any open Qualys tabs.

After editing any file, click the reload icon on the extension card, then reload the Qualys tab.

## How it works

Qualys widgets are React `div`/`span` elements whose click handler routes in-app (e.g. to `/vm/#/vulnerabilities?...`). There is no `href`, and the router switches views from its own state, so a navigation can't be redirected once the app sees the click.

So the extension automates "duplicate tab, then click":

- `content.js` catches Ctrl/middle-click in a window capture listener, which runs before React's root listener, and stops the event. The app never sees it.
- It records where the element is: its child-index path from `<body>`, plus its tag/class signature (hover/selection state classes dropped) and position among same-signature elements as a fallback. It also records where inside the element you clicked and the dashboard's scroll position.
- `background.js` opens a new tab at the current URL and remembers the locator for that tab.
- When the new tab's `content.js` loads, it asks for its locator, restores the scroll position so lazy-loaded widgets below the fold render, waits (up to 30s) for the element to appear and stop moving, and clicks it.
- HTML widgets get a plain click. Chart shapes (Highcharts doughnut slices, bars) are SVG and pick the clicked point from hover state, so they get a full mouse sequence (over, move, down, up, click) at the same spot you clicked.

## Supported platforms

Runs on the Qualys platform domains: `qualysguard.qualys.com`, `qualysguard.qualys.eu`, `qualysguard.gov1.qualys.us`, and `*.apps.qualys.{com,eu,it,in,ca,ae,co.uk,com.au}` / `*.apps.qualysksa.com`. Tested on US3 VMDR.

## Limits

- The new tab loads the current page first, then navigates. Expect several seconds on a heavy dashboard.
- If the page renders differently in the new tab (widgets reordered, data changed the layout), the element may not be found and the new tab just stays on the original page.
- Ctrl+click on anything with a pointer cursor opens a tab, including controls that aren't navigation (toggles, menus).

## Packaging

`./package.ps1` builds `..\qualys-new-tab-dist\open-in-new-tab-for-qualys-v<version>.zip` with only the runtime files, ready for the Chrome Web Store. Bump `version` in `manifest.json` before each store upload.

## Privacy

No data collection. See [PRIVACY.md](PRIVACY.md).

## License

MIT
