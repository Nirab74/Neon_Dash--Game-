# NEON DASH — 3D Endless Runner

**Created and Developed by Nirab Debnath**  
*Run Beyond Limits.*

A fast, colorful, browser-based 3D endless runner built with React, TypeScript, Tailwind CSS, and Three.js. All textures, 3D geometry, animations, and Web Audio sound effects are generated procedurally in-code with zero external asset dependencies, tuned to run smoothly on laptops with integrated graphics and mobile browsers alike.

## Features

- **Third-Person 3D Endless Runner**: Smooth 3-lane switching, jumping, fast-fall, sliding, train-roof running with ramps, moving oncoming trains, overhead bridges, tunnels, billboards, and dynamic speed scaling.
- **7 Original Playable Characters**: Interactive 3D character previews with coin unlocks, including the special **Creator Edition** outfit.
- **Power-Ups & Collectibles**: Coins, Coin Magnet, Jetpack, Shield, Score Multiplier, Speed Boost, Rare Prism Gems, and the rare **Nirab's Signature** collectible.
- **Hidden Environment Signature**: Look for the glowing **NIRAB DEBNATH** neon graffiti wall inside the urban railway tunnels.
- **Shop, Upgrades, Missions & Achievements**: Persistent upgrades, boosters, footstep trail colors, missions with coin rewards, and full `localStorage` save persistence.
- **Procedural Audio**: Synthesized synthwave soundtrack and dynamic SFX with independent Master, Music, SFX, and Mute controls.
- **Graphics Quality Settings**: Low, Medium, and High presets optimized for integrated graphics and mobile devices.
- **Zero-Account, Browser-Ready**: Instant play with desktop keyboard (`A/D`, `←/→`, `W/↑/Space`, `S/↓`, `Esc`) and mobile swipe controls.

## Local Development

```bash
npm install
npm run dev
```

Build the production bundle:

```bash
npm run build
npm run preview
```

---

## Deploying Publicly on Vercel

This project is fully configured for static HTTPS deployment on **Vercel** with `vercel.json` handling SPA refreshes and asset caching.

### Step 1: Push the Project to GitHub

1. Create a new repository on [GitHub](https://github.com/new) (e.g. `neon-dash-3d`). Do **not** initialize it with a README if you already have this project folder locally.
2. In your project terminal, run:

```bash
git init
git add .
git commit -m "Initial commit: NEON DASH 3D Endless Runner"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/neon-dash-3d.git
git push -u origin main
```

### Step 2: Import the Repository into Vercel

1. Sign in to [Vercel](https://vercel.com/) using your GitHub account.
2. Click **Add New… → Project**.
3. Select your `neon-dash-3d` repository and click **Import**.

### Step 3: Verify Vercel Build Settings

Vercel automatically detects Vite, and `vercel.json` reinforces these settings:

| Setting | Value |
| --- | --- |
| **Framework Preset** | `Vite` |
| **Install Command** | `npm install` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Root Directory** | `./` |

No environment variables, API keys, or backend services are required to play the game.

### Step 4: Publish and Get Your Public Link

1. Click **Deploy**.
2. Wait roughly 30–60 seconds for the build to complete.
3. Once finished, Vercel displays your live **HTTPS public URL** (for example, `https://neon-dash-3d.vercel.app`).
4. Share that link directly with friends—no installs or accounts required on desktop or mobile browsers!

### Step 5: Update the Deployed Game Later

Whenever you make changes locally:

```bash
git add .
git commit -m "Describe your update"
git push
```

Vercel automatically detects every push to `main`, rebuilds the project, and updates your public URL within a minute.

---

**Official Attribution:** Created and Developed by Nirab Debnath  
**Visual Signature Logo:** NIRAB DEBNATH
