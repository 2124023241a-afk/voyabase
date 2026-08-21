import webpush from "web-push";

export interface PushSubscriptionData {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface WebPushConfig {
  subject: string;
  publicKey: string;
  privateKey: string;
}

export function webPushConfig(): WebPushConfig | null {
  const subject = process.env.VAPID_SUBJECT;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!subject || !publicKey || !privateKey) return null;
  return { subject, publicKey, privateKey };
}

export async function sendPushNotification(
  subscription: PushSubscriptionData,
  payload: { title: string; body: string; url: string },
): Promise<boolean> {
  const config = webPushConfig();
  if (!config) return false;
  webpush.setVapidDetails(
    config.subject,
    config.publicKey,
    config.privateKey,
  );
  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
        },
      },
      JSON.stringify(payload),
    );
    return true;
  } catch {
    return false;
  }
}

export function isValidPushSubscription(value: unknown): value is PushSubscriptionData {
  if (!value || typeof value !== "object") return false;
  const sub = value as Record<string, unknown>;
  if (typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint)) {
    return false;
  }
  const keys = sub.keys as Record<string, unknown> | undefined;
  if (!keys || typeof keys.p256dh !== "string" || typeof keys.auth !== "string") {
    return false;
  }
  if (!keys.p256dh || !keys.auth) return false;
  return true;
}