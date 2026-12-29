const { app, BrowserWindow, session } = require('electron');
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
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(['media', 'mediaKeySystem'].includes(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return ['media', 'mediaKeySystem'].includes(permission);
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });