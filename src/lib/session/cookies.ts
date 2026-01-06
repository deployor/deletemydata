import { cookies } from "next/headers";

export type SendFromMode = "own" | "disposable";

export type SenderSettings = {
  identityEmail: string;
  sendFromMode: SendFromMode;

  fromEmail: string;

  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPass?: string;

  disposableLocalPart?: string;
};

const COOKIE_NAME = "sgaw_settings_v1";

export async function getSenderSettingsFromCookies(): Promise<SenderSettings | null> {
  const store = await cookies();
  const c = store.get(COOKIE_NAME);
  if (!c?.value) return null;
  try {
    const parsed: unknown = JSON.parse(c.value);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as SenderSettings;
  } catch {
    return null;
  }
}

export async function setSenderSettingsCookie(settings: SenderSettings) {
  const store = await cookies();
  store.set({
    name: COOKIE_NAME,
    value: JSON.stringify(settings),
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30d
  });
}

export async function clearSenderSettingsCookie() {
  const store = await cookies();
  store.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
