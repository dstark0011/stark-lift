import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export const isNative = Capacitor.isNativePlatform();

export const tap = () => {
  if (isNative) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
};
export const success = () => {
  if (isNative) Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  else navigator.vibrate?.(30);
};
export const buzz = () => {
  if (isNative) Haptics.vibrate({ duration: 600 }).catch(() => {});
  else navigator.vibrate?.([300, 150, 300]);
};

const REST_ID = 4242;
let permAsked = false;
export async function ensureNotifyPermission() {
  if (!isNative || permAsked) return;
  permAsked = true;
  try {
    const p = await LocalNotifications.checkPermissions();
    if (p.display !== 'granted') await LocalNotifications.requestPermissions();
    await LocalNotifications.createChannel({
      id: 'rest',
      name: 'Rest timer',
      importance: 5,
      vibration: true,
      sound: undefined,
    });
  } catch {}
}
export async function scheduleRest(at: number, exName: string) {
  if (!isNative) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REST_ID,
          title: 'Rest over 💪',
          body: `Time for your next set${exName ? ' of ' + exName : ''}`,
          schedule: { at: new Date(at), allowWhileIdle: true },
          channelId: 'rest',
        },
      ],
    });
  } catch {}
}
export async function cancelRest() {
  if (!isNative) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] });
  } catch {}
}

export async function saveAndShare(filename: string, content: string, mime: string) {
  if (isNative) {
    const r = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: filename, url: r.uri, dialogTitle: 'Save or share backup' });
    return;
  }
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function pickFile(accept: string): Promise<string | null> {
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = accept;
    i.onchange = async () => {
      const f = i.files?.[0];
      resolve(f ? await f.text() : null);
    };
    i.click();
  });
}
