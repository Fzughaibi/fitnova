# Running FitNova on your iPhone

The iOS app is a thin native shell (built with [Capacitor](https://capacitorjs.com)) that opens the
live FitNova site on Vercel. Logins, server actions and the database all keep running on Vercel,
so any change you deploy to Vercel shows up in the app right away without rebuilding it.
You only rebuild in Xcode when the native side changes (app name, icon, permissions, plugins).

## What you need

- A Mac with **Xcode** installed (free from the Mac App Store; open it once so it finishes setup).
- **Node.js** 20 or newer (`node -v` to check).
- An iPhone and a USB cable (or both on the same Wi‑Fi after the first install).
- A free **Apple ID**. A paid developer account is not required for testing on your own phone.

## 1. Point the app at your Vercel site (one time)

Open `capacitor.config.ts` and check the line:

```ts
const serverUrl = process.env.CAP_SERVER_URL ?? "https://fitnova.vercel.app";
```

Replace `https://fitnova.vercel.app` with your real production address from the Vercel dashboard
(Project → Domains), then commit it.

## 2. Get the code and open Xcode

In Terminal:

```bash
git clone https://github.com/Fzughaibi/fitnova.git   # skip if you already have it
cd fitnova
git pull
npm install
npm run ios
```

`npm run ios` copies the settings into the iOS project and opens it in Xcode.
Run it again whenever you change `capacitor.config.ts`.

## 3. Sign the app with your Apple ID (one time)

1. In Xcode go to **Xcode → Settings → Accounts**, click **+**, choose **Apple ID** and sign in.
2. In the left sidebar click the blue **App** project, then the **App** target, then the
   **Signing & Capabilities** tab.
3. Tick **Automatically manage signing** and pick your name ("Personal Team") under **Team**.
4. If Xcode says the bundle identifier is taken, change **Bundle Identifier** to something unique,
   like `com.yourname.fitnova`.

## 4. Install on your iPhone

1. Plug the iPhone into the Mac and tap **Trust** on the phone if asked.
2. On the iPhone turn on **Settings → Privacy & Security → Developer Mode** (the phone restarts).
   This option only appears after the phone has been connected to Xcode once.
3. At the top of Xcode, pick your iPhone as the run destination and press the **▶ Run** button.
4. The first time, the phone will refuse to open the app. Go to
   **Settings → General → VPN & Device Management**, tap your Apple ID and tap **Trust**.
5. Open FitNova from the home screen.

## Good to know

- **Free Apple ID limits:** the app stops opening after **7 days**. Plug in and press Run again to
  renew it. A paid Apple Developer account ($99/year) removes this limit and is needed for
  TestFlight and the App Store.
- **Camera:** the food barcode scanner asks for camera permission the first time you use it.
- **Testing against your Mac instead of Vercel:** run `npm run dev -- -H 0.0.0.0`, then
  `CAP_SERVER_URL=http://<your-mac's-ip>:3000 npm run ios:sync` and press Run in Xcode.
  Run `npm run ios:sync` again (without the variable) to switch back to Vercel.
- **No connection:** if the site can't be reached, the app shows a small "Try again" screen
  (`mobile/www/index.html`).
