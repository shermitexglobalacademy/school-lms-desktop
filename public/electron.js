// electron.js
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  // ✅ Correct icon path for both dev & packaged builds
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'shermitex_global.ico')
    : path.join(__dirname, 'public', 'shermitex_global.ico');

  // ✅ Create the main window
  mainWindow = new BrowserWindow({
    width: 1420,
    height: 750,
    resizable: true,
    maximizable: true,
    center: true,
    title: "Shermitex Global Academy",
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false
    },
  });

  // ✅ Load React app depending on environment
  if (app.isPackaged) {
    // Production build - works inside ASAR
    const indexPath = path.join(__dirname, 'build', 'index.html');
    mainWindow.loadFile(indexPath).catch(err => {
      console.error('❌ Failed to load index.html:', err);
    });
  } else {
    // Development mode
    mainWindow.loadURL('http://localhost:3000');
  }

  // ✅ Remove the default application menu
  Menu.setApplicationMenu(null);

  // (Optional) Open DevTools automatically in dev mode
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
