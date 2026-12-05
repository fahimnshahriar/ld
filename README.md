# MN LD Search

LD search app (Bulk / Sample) with a floating button for Add new, Export and Import, automatic update from a local file or folder, and a Windows tray helper.

    index.html, app.js, style.css, sw.js, manifest.webmanifest, icons/   the app (GitHub Pages)
    apps-script/Code.gs                                                  goes into your Google Sheet
    windows/                                                             notification-area helper

## 1. Google Sheet (do this first)
The app already contains this web app link:
`https://script.google.com/macros/s/AKfycbyeYjpRSphW6oEeOYdOK6CvZuADtp-3LfKQ4tqu4TbNNdpEG9lA2BK9rW-6quaTb9EE/exec`

1. Open your Sheet > Extensions > Apps Script. Keep a copy of your old code, then replace Code.gs with `apps-script/Code.gs` and Save.
2. Deploy > Manage deployments > select the deployment with the link above > pencil (Edit) > Version: **New version** > Execute as **Me**, access **Anyone** > Deploy.
   This keeps the same link. Do not use "New deployment" (that makes a different link).
3. Recommended: Project Settings > Script properties > add `PIN`. Searching stays open; adding, importing and file sync then need the PIN.

**Warning:** the link is inside the app files, so on a public GitHub repository anyone can read your database. Without a PIN they can also add and change records.

## 2. GitHub
1. github.com > New repository (for example `ld-search`), **Public**.
2. "uploading an existing file" > unzip this package and drag **everything inside the folder** into the page > Commit.
3. Settings > Pages > Source: "Deploy from a branch" > Branch `main`, folder `/ (root)` > Save.
4. After a minute or two the app is at `https://YOURNAME.github.io/ld-search/`

Do not upload your Excel files or database to the repository.
Updating an earlier upload: upload all the files again over the old ones.

## 3. Install through Chrome
1. Open the address in Chrome.
2. Click the install icon at the right of the address bar (or + > Local file > Install app). On Android: menu > Add to Home screen > Install.
3. The first page is the search box. It reads from the online database; nothing to set up.

## 4. Local file auto update (computer)
1. + > Local file > **Connect Excel file** or **Connect folder**. If Chrome offers "Allow on every visit", choose it.
2. Changes are read every 1, 5 or 15 minutes **while the app is running**. Folders include subfolders (3 levels).

Rules:
- A sheet needs an `LD` header. A `FACTORY` column means Bulk, an `ORDER` column means Sample. Otherwise the file or sheet name must contain "bulk", "recipe folder" or "sample".
- New LD: added. Changed row: updated (can be switched off). Empty cells never erase data.
- An LD that appears on several rows is never overwritten; it is counted as "skipped".
- Deleting a row or a file does not delete anything in the database.
- Before the first automatic change of a day a `BACKUP_AUTO_...` tab is made; the newest 3 are kept for each database.
- Files exported by the app (`..._LD_Wise_Recipe_Folder_...`) are ignored inside a connected folder.
- The first time, test with a copy of one file.

## 5. Notification area instead of taskbar (Windows)
Chrome cannot do this by itself, so use the helper:
1. Copy the `windows` folder to a permanent place, for example `D:\LDSearch\windows`.
2. Double-click `install-tray.bat` and paste your GitHub Pages address.
3. The app opens without a taskbar button, with an icon near the clock (it may be under the ^ arrow; drag it out).

- **Minimize** hides it; sync keeps running. Click the tray icon to bring it back.
- **Closing with X quits the app** and stops sync until you open it again from the tray icon.
- It starts with Windows. Open it with this helper, not with Chrome's own app shortcut.
- To remove: tray icon > Exit, then delete the "MN LD Search" shortcuts (Desktop, and Win+R > `shell:startup`).
- If your office PC blocks scripts, ask IT.
