# Lucky Lanes

Online bowling with play coins: computer opponent (3 levels), private and public rooms, two players on one phone, chat and gifts, ball trail shop, daily bonus, achievements, last-pin slow motion with replay, Georgian and English.

## Run
Node.js 18 or newer, then `npm start` and open http://localhost:3000.

## Saved data
Profiles are stored in `data.json`. On hosting that wipes files on each deploy, set `DATA_FILE` to a path on a persistent disk, for example `DATA_FILE=/var/data/data.json`.

## Lucky Center
The yellow button in the menu opens a building with a lift: 0 lobby, 1 bowling, 2 billiards (8-ball), 3 darts (301), 4 lounge, 5 rooftop.
- Players see each other walk, wave and dance. Tables: online, against the computer, or two on one phone.
- Free chat and ready-made phrases everywhere. A private center (6-character code, `/?center=CODE`) is for friends.
- Voice: each player turns the microphone on (up to 8 per floor). Needs HTTPS. Sound goes phone to phone, so players in one voice group can learn each other's IP address.
  Some mobile networks block direct connections: set `TURN_URL`, `TURN_USER`, `TURN_PASS` to use a relay, and `TURN_ONLY=1` to hide IP addresses.
- Server side: `center-server.js`. Screens: `public/center.js`, `public/center-games.js`.
- People and tables live in memory, so a server restart empties the center.
