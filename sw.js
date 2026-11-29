self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {}
  const detail = payload.data && typeof payload.data === "object" ? payload.data : payload;
  const itemId = detail.itemId ?? detail.item_id ?? detail.productId ?? detail.item?.id ?? null;
  const messageId = detail.messageId ?? detail.message_id ?? detail.message?.id ?? null;
  const eventType = detail.event ?? detail.type ?? detail.eventType ?? "";
  const body = payload.body ?? detail.body ?? "새 알림이 도착했어요.";
  const tag = payload.tag ?? detail.tag;

  event.waitUntil(self.registration.showNotification("BUY OR WAIT?", {
    body,
    tag,
    data: { itemId: itemId == null ? "" : String(itemId), messageId: messageId == null ? "" : String(messageId), eventType: String(eventType) }
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(self.registration.scope);
  const itemId = event.notification.data?.itemId;
  if (itemId) {
    target.searchParams.set("bowItemId", itemId);
    if (event.notification.data?.messageId) target.searchParams.set("bowMessageId", event.notification.data.messageId);
    if (event.notification.data?.eventType) target.searchParams.set("bowPushType", event.notification.data.eventType);
  }
  event.waitUntil((async () => {
    const windows = await clients.matchAll({type:"window",includeUncontrolled:true});
    const app = windows.find(w => w.url.startsWith(self.registration.scope));
    if (app) {
      if (itemId && app.navigate) await app.navigate(target.href);
      return app.focus();
    }
    return clients.openWindow(target.href);
  })());
});
