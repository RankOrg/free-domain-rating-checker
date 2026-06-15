# RankOrg Free Domain Rating Checker Chrome Extension

Lightweight Chrome extension from RankOrg for checking a website's Domain Rating from the active tab or from a manually entered domain.

Official website: [RankOrg.com](https://rankorg.com/free-domain-rating-checker)

Primary search terms:

- `RankOrg`
- `free domain rating checker`
- `Domain Rating checker`
- `website authority checker`

## Features

- Reads the current tab host when the popup opens
- Lets you check any valid domain manually
- Shows the score in a compact popup UI
- Includes badge updates for quick at-a-glance status
- Works with a simple HTTP endpoint, so the extension stays thin

## Setup

1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `chrome-extension/` folder
5. Pin the extension if you want quick access

## Local development

To test against a local backend, update the endpoint constant in `popup.js` and `background.js`:

```js
const ENDPOINT = 'https://rankorg.com/api/domain-rating';
```

Reload the extension after changing the endpoint.

## Packaging

Before publishing to the Chrome Web Store:

- Replace the placeholder icons in `icons/` with final branded assets
- Review the manifest name, description, and permissions
- Confirm the endpoint points to your production API
- Zip the `chrome-extension/` folder or use Chrome's **Pack extension** flow

## Privacy

- The extension only reads the active tab URL when checking the current page
- It sends one request to the configured rating endpoint
- No user accounts, analytics, or persistent tracking are included by default

## Notes

- Keep all scripts local to satisfy Chrome extension CSP requirements
- If you add new features, keep the popup fast and dependency-free
