# SPACE WARS: GALACTIC FRONTIER

A small, self-contained HTML5 arcade space shooter built with Canvas, CSS and JavaScript.

## Run locally
1. Extract the ZIP.
2. Open the folder in VS Code.
3. Install the **Live Server** extension if needed.
4. Right-click `index.html` → **Open with Live Server**.

The game works locally even when the CrazyGames SDK is unavailable. Localhost does not serve real ads.

## Controls
- WASD or arrow keys: move
- Space: fire energy pulses
- P: pause
- Touchscreen: drag to steer; tap FIRE

## CrazyGames SDK
The page includes the CrazyGames HTML5 SDK v3 script and calls gameplay start/stop, loading events, happy time, and a midgame ad request between sectors when the SDK is available.

SDK script:
`https://sdk.crazygames.com/crazygames-sdk-v3.js`

Before publishing, verify the exact current SDK v3 API and submission requirements in the official documentation:
https://docs.crazygames.com/sdk/html5-v3/intro/
https://docs.crazygames.com/requirements/ads/

SDK advertisements are controlled by CrazyGames and may not appear during local testing or before the game is approved for the relevant launch phase. The SDK integration does not itself publish the game.

## Files
- `index.html` – game shell and SDK loader
- `style.css` – menus and HUD
- `game.js` – game loop, entities, levels and SDK hooks
