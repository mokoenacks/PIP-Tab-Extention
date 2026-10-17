# Tabfloat

Browser extension that opens the current tab in a picture-in-picture window and keeps that window above other apps.

I built it to keep a work tracker visible without switching tabs. The floating window is the real page, so you can scroll, click, and type in it.

Install it from the Edge Add-ons store: [Tabfloat](https://microsoftedge.microsoft.com/addons/detail/tabfloat/cohgfjlkjdbcjiegchhhlbhpjamklddk).

## Load the source locally

1. Open `edge://extensions` or `chrome://extensions`.
2. Turn on Developer mode.
3. Choose Load unpacked and select this folder.

The extension uses Manifest V3. It asks for the current tab, scripting, and storage so it can float the page you already have open.
