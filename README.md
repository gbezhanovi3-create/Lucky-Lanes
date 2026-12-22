# Lucky-Lanes

Online bowling game with play chips.

## Run locally
- Requires Node.js 18 or newer.
- Run `npm start`.
- Open `http://localhost:3000`.

## Upgrade included in this build
- Pre-match male/female character selector.
- Skin tone and left/right bowling hand selectors.
- Character profile is sent to the server at login and shared with room players.
- Live electronic scoreboard above the lane.
- Male/female icon follows the active player's turn.
- Existing online rooms, computer opponent, chip wagering, event stream, and leaderboard logic are retained.

## Notes
This is an incremental compatibility-focused upgrade. The bowling scene is still the original Canvas renderer; a full Three.js 3D conversion, 10-frame scoring, additional alleys, cosmetics inventory, ads, and online leaderboard service are not implemented in this build.

Hand rendering includes separate fingers, knuckles, skin shading, creases, and optional female nail polish colors.
