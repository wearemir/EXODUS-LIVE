const { app, BrowserWindow } = require('electron');
const path = require('node:path');
function createWindow() {
  const win = new BrowserWindow({
    width: 1500, height: 940, minWidth: 1050, minHeight: 700,
    backgroundColor: '#080808',
    title: 'EXODUS LIVE',
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  win.loadURL(process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173');
}
app.whenReady().then(() => {
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });