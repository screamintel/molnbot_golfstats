# Golf Stream Overlay 🎥⛳

A Twitch-chat controlled golf overlay for OBS.  
Perfect for streamers who want their mods (or themselves) to update scores live with simple chat commands.

---

## ✨ Features
- Clean HUD styled like TV golf broadcasts
- Live updates in OBS Browser Source
- Mods & broadcaster can update via Twitch chat:
  - `!score -1` → add to current score
  - `!setscore -5` → set absolute score
  - `!hole 12` → change hole number
  - `!par 3` → change par
  - `!name SAM RYDER` → update player name
  - `!status FOR BIRDIE` → update status line
  - `!ticker Live text under the card` → update ticker **WORK IN PROGRESS**
  - `!reset` → reset to defaults
- Persists state to `state.json` (so reloading won’t reset your score)
- Works on Windows, macOS, Linux

---

## 📂 File structure
```
molnbot-golfstats/
  .env.example      # environment variables (copy to .env and fill in)
  server.js         # Node.js server
  overlay.html      # Overlay HUD loaded in OBS
  public/
    overlay.css     # Styling
    overlay.js      # Client-side socket logic
  state.json        # Saved automatically (don’t edit manually)
```

---

## 🚀 Setup

### 1. Clone & install
```bash
git clone https://github.com/screamintel/molnbot_golfstats.git
cd molnbot_golfstats
npm install
```

### 2. Configure `.env`
Copy `.env.example` to `.env` and edit:
```env
PORT=3000
TWITCH_CHANNEL=yourchannel
TWITCH_USERNAME=yourbotusername
TWITCH_OAUTH=oauth:xxxxxxxxxxxxxxxx
```

> 💡 If you generated your token with [twitchtokengenerator.com](https://twitchtokengenerator.com/) and it doesn’t start with `oauth:`, just paste it — the server will auto-prefix.

### 3. Run
```bash
npm start
```

You should see:
```
Overlay server running on http://localhost:3000
[tmi] connected to #yourchannel as yourbotusername
```

---

## 🎮 Add to OBS
1. In OBS → **Sources** → `+` → **Browser Source**  
2. URL: `http://localhost:3000/overlay`  
3. Set width ≈ 800, height ≈ 150  
4. Right-click → **Refresh cache of current page** if values don’t update  
5. Uncheck “Shutdown source when not visible”

---

## 🛠️ Local Testing (without Twitch)
You can update values via the API:
```powershell
# Windows PowerShell example
Invoke-RestMethod -Uri "http://localhost:3000/api/state" `
  -Method Post `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body '{"score": -4, "hole": 12, "par": 3, "player": "SAM RYDER", "status": "FOR BIRDIE"}'
```


## 📜 License
MIT — free to use, modify, and share.
