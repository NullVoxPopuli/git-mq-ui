const { contextBridge, ipcRenderer } = require("electron");

/**
 * The page gets these calls and nothing else from Node.
 * The shape is `GitMqBridge` in app/bridge.ts.
 */
contextBridge.exposeInMainWorld("gitMq", {
  getRepo: () => ipcRenderer.invoke("repo:get"),
  setRepo: (path) => ipcRenderer.invoke("repo:set", path),
  chooseRepo: () => ipcRenderer.invoke("repo:choose"),
  snapshot: () => ipcRenderer.invoke("mq:snapshot"),
  items: (params) => ipcRenderer.invoke("mq:items", params),
  events: (params) => ipcRenderer.invoke("mq:events", params),
  commit: (sha) => ipcRenderer.invoke("mq:commit", sha),
  log: (path) => ipcRenderer.invoke("mq:log", path),
  action: (name, id, owner) => ipcRenderer.invoke("mq:action", name, id, owner),
});
