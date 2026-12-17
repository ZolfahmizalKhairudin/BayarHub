// Phone notifications for a group's new bills (Web Push).

const KEY = 'bayarhub:push';

/** Can this browser get notifications at all? iPhone only after "Add to Home Screen". */
export function pushSupport() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return iOS ? 'ios-install' : 'none';
  }
  return 'ok';
}

const urlB64 = (s) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const groupsOn = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
};
const saveOn = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
};
export const pushOn = (code) => groupsOn().includes(code) && Notification?.permission === 'granted';

async function subscription(pushKey) {
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  return (await reg.pushManager.getSubscription()) ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(pushKey) });
}

async function send(code, method, body) {
  const res = await fetch(`/api/groups/${code}/push`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Could not save that');
}

/** Turn notifications on for a group. Throws with a message the user can act on. */
export async function enablePush(code, pushKey, member) {
  if (Notification.permission === 'denied') throw new Error('Notifications are blocked for BayarHub. Allow them in your settings first.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications weren’t allowed.');
  const sub = await subscription(pushKey);
  await send(code, 'POST', { subscription: sub.toJSON(), member });
  saveOn([...new Set([...groupsOn(), code])]);
}

/** Turn them off for a group (the phone stays signed up for other groups). */
export async function disablePush(code) {
  const reg = await navigator.serviceWorker.getRegistration('/sw.js');
  const sub = await reg?.pushManager.getSubscription();
  if (sub) await send(code, 'DELETE', { endpoint: sub.endpoint }).catch(() => {});
  saveOn(groupsOn().filter((c) => c !== code));
}
