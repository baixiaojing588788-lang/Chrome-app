// Pretty Card 后台 service worker：右键菜单 + 侧边栏开关

// 点击工具栏图标即打开侧边栏
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "pretty-card-selection",
    title: "用 Pretty Card 生成卡片",
    contexts: ["selection"]
  });
});

// 让点击插件图标直接打开 side panel
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((e) => console.warn("setPanelBehavior:", e));

// 右键菜单：把选中文字存起来，并打开侧边栏
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "pretty-card-selection") return;
  const text = (info.selectionText || "").trim();
  // 存到 session storage，侧边栏页面读取（带时间戳确保 onChanged 一定触发）
  await chrome.storage.session.set({ pendingText: text, pendingAt: Date.now() });
  if (tab && tab.windowId != null) {
    try { await chrome.sidePanel.open({ windowId: tab.windowId }); }
    catch (e) { console.warn("sidePanel.open:", e); }
  }
});
