# From code to your phone: the step-by-step playbook

This guide is a closed list of steps. Do them in order, top to bottom. Every step says what to run, what you should see afterwards, and what to do if you don't see it. Think of each step as an Ansible task: it has a desired state, and the "Expect" line is how you check the task reached it.

All commands run in **PowerShell**, from the project folder `C:\dev\ev-tracker-app`, unless a step says otherwise.

## The big picture

The app is one website written in TypeScript and Vue. You can get it onto a phone in two ways, and both run the same code:

| Route | What the user gets | What you need | First-time effort |
| --- | --- | --- | --- |
| **A. PWA** (Progressive Web App) | A home-screen icon that opens the app full screen and works offline. Installed from Chrome. | A free GitHub account | About 20 minutes |
| **B. APK** (Android package) | A real Android app, installed from a file. Later, from the Play Store. | Android Studio (about 3 GB) | 1–2 hours, mostly downloads |

Do Part 1, then Part 2 (route A). Do Part 3 (route B) when you want a real APK. Part 4 is for later.

A few words you'll meet:
- **Build**: turning the source code into the final files (`dist/` folder) that a browser or phone runs.
- **Capacitor**: the tool that wraps the website in a native Android shell. Its Android project is in the `android/` folder.
- **Gradle**: Android's build tool. It's like `make`. Android Studio runs it for you.
- **Sync**: copying the latest `dist/` build into the Android project (`npm run android:sync`).

---

## Part 1: Run the app on your PC (daily loop)

### Step 1.1: Install dependencies
Run this after cloning, and again whenever `package.json` changes.
```powershell
npm install
```
- **Expect:** It ends with `added N packages` or `up to date`, with no `ERR!` lines.
- **If it fails:** Check that Node is version 24 or newer with `node -v`. If not, install Node 24 LTS from nodejs.org and retry.

### Step 1.2: Run the tests
```powershell
npm test
```
- **Expect:** `Tests  42 passed` (the number grows as we add tests), with no `FAIL` lines.
- **If it fails:** Don't continue. A failing test means the EV math or the data is wrong. Copy the output and bring it to your next development session.

### Step 1.3: Start the app
```powershell
npm run dev
```
- **Expect:** A line `Local: http://localhost:5173/`. Open that address in your browser and you'll see "EV Tracker".
- **Stop it** with `Ctrl+C` in the terminal.

### Step 1.4 (optional): Try it on your phone over Wi-Fi
This is for quick testing only. Over plain `http`, the phone can open the app, but it can't install it or use it offline.
```powershell
npm run dev -- --host
```
- **Expect:** A `Network: http://192.168.x.x:5173/` line. Open that address in Chrome on a phone that's on the same Wi-Fi.
- **If the phone can't connect:** Windows Firewall blocked it. Allow Node.js on **Private** networks when Windows asks. If Windows didn't ask: Start → "Allow an app through Windows Firewall" → tick Node.js → Private.

---

## Part 2: Route A, publish the PWA and install it on your phone

This step publishes the app on the internet at `https://<your-user>.github.io/ev-tracker-app/`. The repository must be **public**, because GitHub Pages on a private repository needs a paid plan. The repository holds only code and public game data, no personal data.

### Step 2.1: Create the GitHub repository (in the browser)
1. Sign in at https://github.com (create a free account if you don't have one).
2. Top right **+** → **New repository**.
3. Name: `ev-tracker-app`. Visibility: **Public**. Leave every "Initialize with…" box **unticked**.
4. Click **Create repository**.
- **Expect:** A page titled "Quick setup" showing a URL like `https://github.com/<your-user>/ev-tracker-app.git`.

### Step 2.2: Connect your local project and push it
Replace `<your-user>` with your GitHub username:
```powershell
git remote add origin https://github.com/<your-user>/ev-tracker-app.git
```
```powershell
git push -u origin main
```
- **Expect:** A browser window opens once to sign in to GitHub. After that, the push ends with `branch 'main' set up to track 'origin/main'`.
- **If it says `remote origin already exists`:** Run `git remote set-url origin https://github.com/<your-user>/ev-tracker-app.git`, then push again.

### Step 2.3: Turn on GitHub Pages (one time)
1. On the repository page: **Settings** → **Pages** (left menu).
2. Under **Build and deployment** → **Source**, choose **GitHub Actions**.
- **Expect:** The page says your site will be built by a workflow.

### Step 2.4: Run the deployment
1. Go to the **Actions** tab. Click **Deploy PWA to GitHub Pages** → **Run workflow** → **Run workflow**. (Later pushes to `main` deploy automatically.)
2. Wait for both jobs, `build` and `deploy`, to show a green tick (about 2 minutes).
- **Expect:** The `deploy` job shows the site URL, `https://<your-user>.github.io/ev-tracker-app/`.
- **If `build` is red:** Open it and read the failed step. A red `npm test` step means a test failed, so the site was not published. That's on purpose.
- **If an `actions/...@vN` step says the version doesn't exist:** Change that number in `.github/workflows/deploy-pages.yml` to the version the error suggests, then commit and push.

### Step 2.5: Install it on your Android phone
1. On the phone, open **Chrome** and go to `https://<your-user>.github.io/ev-tracker-app/`.
2. Tap the **⋮** menu → **Add to Home screen** → **Install** (on some phones it says **Install app**).
- **Expect:** An "EV Tracker" icon on the home screen. It opens full screen, with no browser address bar.

### Step 2.6: Prove it works offline
1. Open the app once from the icon, then close it.
2. Turn on **airplane mode** and open the app again.
- **Expect:** It opens and shows your data.

### How updates reach the phone (route A)
Commit and push to `main`. The workflow redeploys, and the app updates itself the next time it's opened with a connection. You don't need to reinstall.

---

## Part 3: Route B, build a real Android app (APK)

### Step 3.1: Install Android Studio (one time)
1. Download it from https://developer.android.com/studio and run the installer with the default options.
2. On first launch, choose **Standard** setup. Click through. It downloads the Android SDK (several GB). You'll be asked to **accept the SDK licenses**; read and accept them yourself.
- **Expect:** The "Welcome to Android Studio" window. The SDK lives in `C:\Users\<you>\AppData\Local\Android\Sdk`.
- **Note:** Android Studio includes its own Java (JDK), so you don't need to install Java separately.

### Step 3.2: Build the web app and copy it into the Android project
Run this every time before building the APK:
```powershell
npm run android:sync
```
- **Expect:** It ends with `[info] Sync finished`.
- **If it fails at the build part:** Run `npm test` and `npm run build` on their own to see the error.

### Step 3.3: Open the Android project
```powershell
npm run android:open
```
- **Expect:** Android Studio opens the `android` folder. The first time, it runs **Gradle sync**, which downloads build tools. That takes 5–15 minutes, with a progress bar at the bottom. Wait until the bottom bar shows no running tasks.
- **If it shows "SDK location not found":** Create the file `android\local.properties` containing this line (with your Windows user name, and double backslashes), then click **File → Sync Project with Gradle Files**:
  ```
  sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk
  ```
- **If it can't find the `npx` command:** Open Android Studio yourself and use **File → Open** → `C:\dev\ev-tracker-app\android`.

### Step 3.4: Prepare your phone (one time)
1. On the phone: **Settings → About phone** → tap **Build number** 7 times. It says "You are now a developer".
2. **Settings → System → Developer options** → turn on **USB debugging**.
3. Connect the phone to the PC with a USB cable. On the phone, accept **"Allow USB debugging?"** (tick "Always allow from this computer").
- **Expect:** In Android Studio's toolbar, the device dropdown shows your phone's model.
- **If it doesn't:** Change the phone's USB mode to **File transfer**, try another cable (some cables only charge), and unplug and reconnect.

### Step 3.5: Install and run it on the phone
In Android Studio, select your phone in the device dropdown and click the green **Run ▶** button.
- **Expect:** After a short build, "EV Tracker" opens on the phone and stays installed as a normal app.

### Step 3.6 (alternative to 3.4–3.5): Make an APK file without a cable
1. In Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
2. When it finishes, click **locate** in the popup. The file is `android\app\build\outputs\apk\debug\app-debug.apk`.
3. Copy the file to the phone (Google Drive, USB or email) and open it there. Allow **"Install unknown apps"** for the app you opened it from.
- **Expect:** The phone installs "EV Tracker".
- **Note:** This is a *debug* APK, which is fine for you and your testers. It can't go on the Play Store (see Part 4).

**Command-line option** (the same result as 3.6, for scripting):
```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"; $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"; cd android; .\gradlew.bat assembleDebug; cd ..
```
- **Expect:** `BUILD SUCCESSFUL` after 1–2 minutes (longer the first time), and the APK at `android\app\build\outputs\apk\debug\app-debug.apk`.

### How updates reach the phone (route B)
Change the code, run `npm run android:sync`, then click **Run ▶** again (or rebuild the APK). The app updates in place and keeps its data. If you changed the icon (`public/icon.svg`), run `npm run android:icons` first.

### Important: data does not move between routes
The PWA (route A) and the APK (route B) store data separately, even on the same phone. To move data, open **Settings** in one and save a backup: **Download backup** in the PWA, or **Save backup file** in the APK, which opens Android's share menu so you can pick Drive, Files or email. Then use **Restore from a file** in the other. **Copy backup** and **paste a backup** also work in both.

---

## Part 4: Later, publishing on the Play Store (not part of the MVP)

These steps are for later. Each one needs a decision from you first.
1. **Pick the final app name and app ID.** The ID (`appId` in `capacitor.config.ts`, currently a placeholder) can never change after the first release.
2. **Create an upload key** (Android Studio: **Build → Generate Signed App Bundle**). Back the key up; losing it blocks future updates.
3. **Build a release App Bundle** (`.aab`), not a debug APK.
4. **Create a Google Play Console account** (one-time fee) and fill in the store listing, privacy policy and content rating.
5. **Payments:** a one-time purchase inside a Play Store app must use Google Play Billing. Check the policy at that time.

---

## Troubleshooting quick table

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm` is not recognized | Node.js isn't installed or isn't on PATH | Install Node 24 LTS, then reopen PowerShell |
| Tests fail after `git pull` | Dependencies changed | `npm install`, then `npm test` |
| Phone shows an old version (PWA) | The service worker cache updates on the next open | Close the app completely and reopen it with a connection |
| Phone shows an old version (APK) | You skipped the sync | `npm run android:sync`, then Run ▶ again |
| Gradle sync fails with a Java/JDK error | Wrong JDK | Android Studio: **Settings → Build Tools → Gradle → Gradle JDK** → pick the bundled **jbr** |
| "App not installed" on the phone | An older copy is signed differently | Uninstall the old EV Tracker first (back up your data before) |
