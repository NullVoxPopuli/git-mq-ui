import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } from "electron";

import { action, events, isRepo, itemDetail, items, readLog, snapshot } from "./git-mq.js";
import { usePathOfLoginShell } from "./shell-path.js";

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, "../dist");
const devServer = process.env.GIT_MQ_UI_DEV_SERVER;
const settingsPath = () => join(app.getPath("userData"), "settings.json");

/**
 * The app runs on its own scheme instead of file://,
 * so the router can use real paths and links keep their query params.
 */
protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function repoFromArgs() {
  const flag = process.argv.find((arg) => arg.startsWith("--repo="));

  return flag ? resolve(flag.slice("--repo=".length)) : process.env.GIT_MQ_UI_REPO;
}

async function loadSettings() {
  try {
    return JSON.parse(await readFile(settingsPath(), "utf8"));
  } catch {
    return {};
  }
}

async function saveSettings(settings) {
  await writeFile(settingsPath(), JSON.stringify(settings, null, 2));
}

let currentRepo;

async function setRepo(path) {
  if (!(await isRepo(path))) {
    throw new Error(`Not a git repository: ${path}`);
  }

  currentRepo = path;

  const settings = await loadSettings();
  const recent = (settings.recent ?? []).filter((entry) => entry !== path);

  recent.unshift(path);
  await saveSettings({ ...settings, repo: path, recent: recent.slice(0, 10) });

  return path;
}

function requireRepo() {
  if (!currentRepo) {
    throw new Error("Choose a repository first.");
  }

  return currentRepo;
}

function serveDist() {
  protocol.handle("app", (request) => {
    const { pathname } = new URL(request.url);
    const file = resolve(dist, `.${decodeURIComponent(pathname)}`);
    const inside = relative(dist, file);
    const isAsset = inside && !inside.startsWith("..") && /\.[a-z0-9]+$/i.test(inside);

    /**
     * Every path without a file extension is a route, so it gets index.html.
     */
    return net.fetch(pathToFileURL(isAsset ? file : join(dist, "index.html")).href);
  });
}

function registerIpc() {
  ipcMain.handle("repo:get", async () => {
    const settings = await loadSettings();

    return { repo: currentRepo ?? null, recent: settings.recent ?? [] };
  });
  ipcMain.handle("repo:set", (_event, path) => setRepo(path));
  ipcMain.handle("repo:choose", async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(window, {
      title: "Choose a repository that uses git-mq",
      properties: ["openDirectory"],
    });

    if (result.canceled || !result.filePaths[0]) return null;

    return setRepo(result.filePaths[0]);
  });
  ipcMain.handle("mq:snapshot", () => snapshot(requireRepo()));
  ipcMain.handle("mq:items", (_event, params) => items(requireRepo(), params));
  ipcMain.handle("mq:events", (_event, params) => events(requireRepo(), params));
  ipcMain.handle("mq:commit", (_event, sha) => itemDetail(requireRepo(), sha));
  ipcMain.handle("mq:log", (_event, path) => readLog(requireRepo(), path));
  ipcMain.handle("mq:action", (_event, name, id, owner) => action(requireRepo(), name, id, owner));
}

async function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 840,
    title: "git-mq",
    webPreferences: {
      preload: join(here, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);

    return { action: "deny" };
  });

  await window.loadURL(devServer ?? "app://git-mq-ui/");
}

app.whenReady().then(async () => {
  if (process.platform !== "win32") await usePathOfLoginShell();

  const fromArgs = repoFromArgs();
  const saved = (await loadSettings()).repo;

  for (const candidate of [fromArgs, saved]) {
    if (!candidate) continue;

    try {
      await setRepo(candidate);

      break;
    } catch {
      /**
       * A saved repository can be gone, so the UI asks for another one.
       */
    }
  }

  serveDist();
  registerIpc();
  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
