# Roast My Code Arena

Paste a public GitHub repo. Three AI sharks argue about it, speak aloud and vote.
Live Demo :- https://roast-my-code-arena.onrender.com

## Run (Node 20.6+)
1. `npm install`
2. Copy `.env.example` to `.env` and add a key from Google AI Studio
3. `npm run dev`, then open http://localhost:5173

## How it works (read in this order)
1. `client/src/App.jsx` sends the link to `/api/roast`
2. `server/github.js` fetches the file list, README and 5 code files
3. `server/sharks.js` asks Gemini for JSON in a fixed shape (schema)
4. `App.jsx` plays the lines one by one using `client/src/voice.js`

Note: parts of the repo are sent to Gemini. Don't commit `.env`.

## Your turn
- Add a fourth shark (change `sharks.js`, `voice.js` and `App.jsx`)
- Add a "savage level" slider
- Save past scores in MongoDB
