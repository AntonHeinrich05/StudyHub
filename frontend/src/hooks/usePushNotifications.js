import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";

const urlB64ToUint8 = (b64) => {
  const padding = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Web-Push subscription (works in background once installed as PWA on Android/iOS 16.4+). */
export function usePushNotifications() {
  const [permission, setPermission] = useState(typeof Notification !== "undefined" ? Notification.permission : "unsupported");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!pushSupported()) return;
    navigator.serviceWorker.register("/sw.js").then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      setSubscribed(!!sub);
    }).catch(() => {});
  }, []);

  const subscribe = useCallback(async () => {
    if (!pushSupported()) throw new Error("Dieser Browser unterstützt keine Push-Benachrichtigungen. Auf iPhone: Seite zum Home-Bildschirm hinzufügen.");
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") throw new Error("Benachrichtigungen wurden nicht erlaubt.");
      const { data } = await api.get("/push/config");
      if (!data.public_key) throw new Error("Push ist auf dem Server nicht konfiguriert (VAPID-Keys fehlen).");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8(data.public_key) }));
      await api.post("/push/subscribe", sub.toJSON());
      setSubscribed(true);
    } finally {
      setBusy(false);
    }
  }, []);

  const unsubscribe = useCallback(async () => {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await api.post("/push/unsubscribe", { endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
    }
    setSubscribed(false);
  }, []);

  const test = useCallback(async () => (await api.post("/push/test")).data, []);

  return { permission, subscribed, busy, subscribe, unsubscribe, test, supported: pushSupported() };
}
