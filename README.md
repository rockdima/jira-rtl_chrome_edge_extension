# JIRA RTL

Chrome extension that adds right-to-left (RTL) text support to Jira Cloud — for Hebrew, Arabic, and other RTL languages.

[**Install from the Chrome Web Store**](https://chromewebstore.google.com/detail/jira-rtl/kedfgkphpfhibddhgnehpaoibogdklfa)

## What it does

Jira renders everything left-to-right, which makes Hebrew/Arabic tickets awkward to read. JIRA RTL fixes that automatically:

- **Auto direction by content** — each paragraph, heading, and quote gets its direction from the text inside it. Hebrew paragraphs render right-to-left, English ones stay left-to-right, in the same ticket.
- **Lists and tables resolve as a unit** — direction is decided by the list/table content as a whole, so all bullets and cells align to the same side.
- **Smart detection** — the first strongly-directional character decides, unless the opposite script clearly dominates (more than 2× the characters).
- **Live while editing** — inside the Jira editor, direction follows each paragraph as you type (CSS `unicode-bidi: plaintext`, flicker-free).
- **Per-field override** — every field gets a quiet, Jira-styled segmented switch (**⇄ / → / ←**) for when detection gets it wrong. One click pins a direction for that field; clicking the pinned segment returns the field to the popup setting. Follows Jira's light/dark theme.

## Popup settings

Click the toolbar icon:

| Setting | Effect |
|---|---|
| **off / auto** slider | Auto direction detection on, or Jira default (LTR) |
| show override button on fields | Show/hide the per-field buttons |
| enable on Jira pages | Master on/off switch |

Settings apply to open Jira tabs immediately and sync across your Chrome profile.

## Where it works

`https://*.atlassian.net` — issue descriptions, comments (view and edit), and text areas.

## Development

Plain Manifest V3, no build step:

```
manifest.json     extension manifest (MV3)
onload.js         content script — detection + DOM handling
style.css         content styles (override button, editor direction)
popup/            settings popup (HTML/CSS/JS)
icons/            16/48/128 px icons
icon.png          512 px master artwork
```

To develop:

1. Open `chrome://extensions`, enable **Developer mode**.
2. **Load unpacked** → select this folder.
3. After editing, click reload ↻ on the extension card and refresh the Jira tab.

To package for the Web Store: zip the folder **contents** (`manifest.json` at the zip root, exclude `.git`), bump `version` in the manifest, and upload in the Developer Dashboard.

## Privacy

No data collection, no network requests — see [PRIVACY.md](PRIVACY.md).
