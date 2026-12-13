<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Animal Battleground

Run and deploy your game locally.

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/865b2db9-3f21-4388-8e6e-2951c1fa6db6

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Multiplayer

- **Same device:** choose **2 PLAYERS** on the title screen. Tap a lane to select it, then each player launches from their own side queue. Both players share the screen and take turns.
- **Same Wi-Fi:** start the app on the host device with `npm run dev`. Choose **WI-FI ROOM**, create a room, and share one of the LAN addresses and the room code shown in the lobby. The second device must open that host address (not `localhost`) and join with the code. The host starts the match after the guest joins.
- LAN rooms are relayed by the host’s Vite server on the local network. Combat runs on the host and the second device sends actions and receives battle snapshots. No internet service is used. Allow the dev server on the private Wi-Fi network if the operating system asks.
