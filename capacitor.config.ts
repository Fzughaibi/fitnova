import type { CapacitorConfig } from "@capacitor/cli";

// The iOS app is a native shell around the live Vercel deployment: pages, server actions and
// the database all stay on Vercel, so shipping a web change never needs a new app build.
// Override the URL when syncing to point the shell at a preview or local server, e.g.
//   CAP_SERVER_URL=http://192.168.1.20:3000 npx cap sync ios
const serverUrl = process.env.CAP_SERVER_URL ?? "https://fitnova.vercel.app";

const config: CapacitorConfig = {
  appId: "com.fzughaibi.fitnova",
  appName: "FitNova",
  // Only shown if the server can't be reached; the real UI comes from serverUrl.
  webDir: "mobile/www",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
  },
  ios: {
    contentInset: "automatic",
  },
};

export default config;
