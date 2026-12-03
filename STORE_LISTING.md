# Chrome Web Store listing (draft)

Copy these into the Developer Dashboard fields.

## Name
Open in New Tab for Qualys

## Summary (132 chars max)
Ctrl+click, middle-click, or right-click to open Qualys dashboard links in a new tab. Not affiliated with Qualys.

## Category
Productivity (Workflow & Planning)

## Description
Many links in the Qualys web UI, like the VMDR dashboard widgets, are JavaScript-only. Clicking them works, but there's no way to open them in a new tab. The usual workaround is duplicating the tab and clicking again.

This extension does that for you:

- Ctrl+click (Cmd+click on Mac) a widget or link to open it in a new tab
- Middle-click works too
- Or right-click and choose "Open in new tab (Qualys)"

Your original tab stays where it is. The new tab loads the same page and clicks the item for you, so it can take 10 to 15 seconds on a heavy dashboard.

Works with:
- Count and table widgets
- Doughnut and bar chart segments
- Widgets further down the dashboard (the new tab scrolls to them automatically)

Regular links that already support new tabs are left alone.

Some chart elements show a pointer cursor but aren't links. For those, the new tab just stays on the dashboard.

Tested on VMDR dashboards. Other Qualys modules may work if their links behave the same way.

Not affiliated with, endorsed by, or sponsored by Qualys, Inc. Qualys is a trademark of Qualys, Inc.

Source code: https://github.com/ObscureAintSecure/Qualys-Open_in_New_Tab

## Single purpose
Opens JavaScript-only links in the Qualys web interface in a new browser tab.

## Permission justifications
- **contextMenus**: Adds an "Open in new tab (Qualys)" item to the right-click menu on Qualys pages.
- **Host permissions (Qualys platform domains)**: The content script must run on Qualys pages to detect Ctrl+click, middle-click, and right-click on JavaScript-only links, and to replay the click in the new tab. It runs only on Qualys platform domains.

## Remote code
No. All code is included in the package.

## Data usage
Does not collect or use any user data. Check none of the data type boxes. Certify all three disclosures (no selling, no unrelated use, no creditworthiness use).

## Privacy policy URL
https://gist.github.com/ObscureAintSecure/32d4eca925fe2ac47aeba41b6baed980

Keep the gist in sync with `PRIVACY.md` when that file changes.

## Assets needed
- Store icon 128x128: `icons/icon128.png`
- At least one screenshot, 1280x800 or 640x400. Blur or replace any real tenant data (tags, counts, hostnames, asset names).
