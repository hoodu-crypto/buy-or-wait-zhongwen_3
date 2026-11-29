const APP_SCOPE = self.registration.scope;

self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {}
  const notification = payload.notification && typeof payload.notification === "object"
    ? payload.notification
    : payload;
  const detail = notification.data && typeof notification.data === "object"
    ? notification.data
    : payload.data && typeof payload.data === "object"
      ? payload.data
      : payload;
  const itemId = detail.itemId ?? detail.item_id ?? detail.productId ?? detail.item?.id ?? null;
  const messageId = detail.messageId ?? detail.message_id ?? detail.message?.id ?? null;
  const eventType = detail.event ?? detail.type ?? detail.eventType ?? payload.eventType ?? "";
  const body = notification.body ?? payload.body ?? detail.body ?? "새 알림이 도착했어요.";
  const tag = notification.tag ?? payload.tag ?? detail.tag;
  const target = notification.navigate ?? detail.url ?? payload.url ?? "";
  const notificationData = {
    ...detail,
    itemId: itemId == null ? "" : String(itemId),
    messageId: messageId == null ? "" : String(messageId),
    eventType: String(eventType),
    url: target
  };

  event.waitUntil(self.registration.showNotification(notification.title ?? "BUY OR WAIT?", {
    body,
    tag,
    data: notificationData,
    ...(target ? { navigate: target } : {})
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const data = event.notification.data || {};
  const scopeURL = new URL(APP_SCOPE);
  let target = new URL(data.url || APP_SCOPE);
  if (target.origin !== scopeURL.origin || !target.pathname.startsWith(scopeURL.pathname)) {
    target = new URL(APP_SCOPE);
  }
  if (!data.url && data.itemId) {
    target.searchParams.set("bowItemId", data.itemId);
    if (data.messageId) target.searchParams.set("bowMessageId", data.messageId);
    if (data.eventType) target.searchParams.set("bowPushType", data.eventType);
  }
  event.waitUntil((async () => {
    const windows = await clients.matchAll({type:"window",includeUncontrolled:true});
    const app = windows.find(w => w.url.startsWith(APP_SCOPE));
    if (app) {
      try {
        const navigated = await app.navigate(target.href);
        return (navigated || app).focus();
      } catch (_) {
        return clients.openWindow(target.href);
      }
    }
    return clients.openWindow(target.href);
  })());
});
