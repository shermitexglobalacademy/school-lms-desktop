const { app, BrowserWindow, Menu, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { autoUpdater } = require("electron-updater"); // ✅ Added for auto updates

let mainWindow;
let splash;

function createWindow() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, "shermitex_global.ico")
    : path.join(__dirname, "shermitex_global.ico");

  // Splash screen
  splash = new BrowserWindow({
    width: 500,
    height: 400,
    frame: false,
    alwaysOnTop: true,
    transparent: true,
    center: true,
    resizable: false,
  });

  const splashHTML = `
    <html>
      <head>
        <style>
          body { display:flex; justify-content:center; align-items:center; flex-direction:column; height:100%; margin:0; background:#fff; font-family:Arial,sans-serif; }
          .logo { width:150px; height:150px; background:url('file://${iconPath}') no-repeat center center; background-size:contain; margin-bottom:20px; }
          .loader { border:6px solid #f3f3f3; border-top:6px solid #800000; border-radius:50%; width:50px; height:50px; animation:spin 1s linear infinite; margin-top:20px; }
          @keyframes spin { 0% { transform: rotate(0deg);} 100% { transform: rotate(360deg);} }
          h2 { color:#800000; margin:0; }
        </style>
      </head>
      <body>
        <div class="logo"></div>
        <h2>Loading Shermitex Global Academy...</h2>
        <div class="loader"></div>
      </body>
    </html>
  `;
  splash.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHTML)}`);

  // Main window
  mainWindow = new BrowserWindow({
    width: 1420,
    height: 750,
    resizable: true,
    maximizable: true,
    center: true,
    title: "Shermitex Global Academy",
    icon: iconPath,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  Menu.setApplicationMenu(null);

  // Load React App
  if (app.isPackaged) {
    const indexPath = path
      .join(process.resourcesPath, "app.asar", "build", "index.html")
      .replace(/build\\build|build\/build/, "build");

    console.log("📦 Loading production build from:", indexPath);

    if (fs.existsSync(indexPath)) {
      mainWindow
        .loadFile(indexPath, { hash: "/login" })
        .then(() => {
          if (splash && !splash.isDestroyed()) splash.close();
          mainWindow.show();
        })
        .catch((err) => handleLoadError(err, indexPath));
    } else {
      handleLoadError(new Error("index.html not found"), indexPath);
    }
  } else {
    const devURL = process.env.ELECTRON_START_URL || "http://localhost:3000/login";
    console.log("🚀 Loading development URL:", devURL);

    mainWindow
      .loadURL(devURL)
      .then(() => {
        if (splash && !splash.isDestroyed()) splash.close();
        mainWindow.show();
      })
      .catch((err) => handleLoadError(err, devURL));

    mainWindow.webContents.openDevTools();
  }

  mainWindow.webContents.on("did-fail-load", (e, code, desc) => {
    console.error("❌ Failed to load content:", code, desc);
    handleLoadError(desc);
  });

  mainWindow.webContents.on("crashed", () => {
    console.error("💥 Renderer crashed");
    dialog.showErrorBox(
      "Renderer Crash",
      "The window became unresponsive and crashed. Please restart the app."
    );
  });

  mainWindow.on("unresponsive", () => {
    console.warn("⚠️ Window unresponsive");
  });
}

// Error handler
function handleLoadError(error, attemptedPath = "") {
  console.error("❌ Load error:", error);
  const errorHTML = `
    <html>
      <head>
        <title>Load Error</title>
        <style>
          body { font-family: Arial; text-align:center; padding:50px; background:#fafafa; }
          h1 { color:#800000; }
        </style>
      </head>
      <body>
        <h1>⚠️ Failed to load the app</h1>
        <p>Attempted path: <code>${attemptedPath}</code></p>
        <p>Error: <code>${error.message || error}</code></p>
      </body>
    </html>
  `;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(errorHTML)}`);
  } else {
    dialog.showErrorBox("Load Error", error.message || String(error));
  }
}

app.whenReady().then(() => {
  createWindow();

  // ✅ Check for updates automatically at startup
  autoUpdater.checkForUpdatesAndNotify();
});

// ✅ Auto Updater event listeners
autoUpdater.on("update-available", () => {
  dialog.showMessageBox({
    type: "info",
    title: "Update Available",
    message: "A new version is being downloaded.",
  });
});

autoUpdater.on("update-downloaded", () => {
  dialog
    .showMessageBox({
      type: "info",
      title: "Update Ready",
      message: "A new version is ready. Restart now?",
      buttons: ["Restart", "Later"],
    })
    .then((result) => {
      if (result.response === 0) autoUpdater.quitAndInstall();
    });
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
