# NABAMBIKA Full Starter v2

A phone-friendly, password-protected dashboard plus a modular WhatsApp bot starter. This is a **starter release**, not a claim that every listed command is fully implemented. Commands that require external providers or extra handlers clearly respond as not configured/not enabled.

## Important safety and account notes
- This project uses the unofficial Baileys WhatsApp Web integration. It is not the official WhatsApp Business Platform; WhatsApp may restrict or log out linked accounts. Review WhatsApp terms and use only an account you own and are allowed to link.
- Never share your pairing code, OTP, `data/auth_info_baileys` session folder, `.env`, or dashboard password. Anyone with session credentials may control the linked account.
- Set a long unique `DASHBOARD_PASSWORD` in the hosting provider's private environment settings. Do not commit `.env` or session files to GitHub.
- Use the dashboard only for your own account. No bulk messaging, unsolicited outreach, or spam features are included.
- Keep persistent storage mounted at `data/`; otherwise a host restart may erase the WhatsApp session and require relinking.

## Requirements
- Node.js 20 or newer.
- A hosting service that supports a persistent disk/volume and long-running Node.js processes. GitHub is source hosting; forking alone does not run the bot.

## Run locally
1. Copy `.env.example` to `.env`.
2. Set `DASHBOARD_PASSWORD` to a unique password of at least 16 characters.
3. Optionally set `OWNER_NUMBER` to your own number in international digits only (India: `91` + number).
4. Run `npm install` then `npm start`.
5. Open `http://localhost:3000` and enter your own number to request a pairing code.
6. In WhatsApp, open Settings → Linked Devices → Link a Device → Link with phone number instead.

## Deploy from a GitHub fork
1. Fork this repository after uploading the project to your GitHub account.
2. Create a Node.js web service from that fork on a host that supports persistent storage.
3. Build command: `npm install`; start command: `npm start`.
4. Add environment variables: `DASHBOARD_PASSWORD` (required), `OWNER_NUMBER` (recommended), `BOT_NAME=NABAMBIKA`, `OWNER_NAME=MAJNU`, `PORT` (host-provided), and optional `OPENAI_API_KEY` / `OPENAI_MODEL`.
5. Attach a persistent disk mounted at the project path `data`.
6. Open the service URL. The browser will request HTTP Basic Authentication; enter username `owner` and the dashboard password you configured.

Do not use a free host that sleeps or deletes persistent storage if you expect the bot to stay online. Hosting price/availability varies by provider.

## Command coverage
- Implemented core: `.menu`, `.help`, `.ping`, `.alive`, `.runtime`, `.time`, `.calc`, `.roll`, `.flip`, `.8ball`, `.joke`, `.fact`, `.truth`, `.dare`, `.ship`, `.love`, `.qr`, `.shorturl`, `.owner`, `.majnu`, `.empire`, `.rules`, `.support`.
- Group actions implemented with admin checks: `.tagall`, `.hidetag`, `.add`, `.kick`, `.promote`, `.demote`, `.grouplink`, `.groupname`, `.groupdesc`, `.groupinfo`, `.mute`, `.unmute`, `.antilink`, `.poll`.
- Media implemented: `.sticker`, `.toimg`, `.take`, `.blur`, `.crop`, `.getpp`.
- Optional AI: `.ai`, `.ask`, `.summarize`, `.grammar`, `.caption`, `.story` need `OPENAI_API_KEY`.
- Listed but not fully enabled: `.translate`, `.weather`, `.welcome`, `.goodbye`, `.antispam`, `.wanted`, `.setpp`, `.resetpp`, and all music playback commands. Music downloading is intentionally not included; use licensed sources. `.lyrics` does not reproduce copyrighted lyrics.
- Dashboard can enable/disable listed commands. The bot uses dot prefix.

## Troubleshooting
- Pairing code request may be rejected or rate-limited by WhatsApp; wait and retry rather than repeatedly requesting codes.
- If already linked, the saved session reconnects automatically. Do not request another code.
- If logged out, remove the old session from the persistent `data/auth_info_baileys` storage using your host's file tools, then redeploy and pair again. Back up carefully; never publish it.

## References
- Baileys upstream: https://github.com/WhiskeySockets/Baileys
- Pairing code documentation: https://github.com/WhiskeySockets/docs/blob/main/authentication/pairing-code.mdx
