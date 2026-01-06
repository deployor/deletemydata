function randomString(len: number) {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < len; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

/**
 * Generates a deterministic-ish disposable local-part.
 *
 * NOTE: This does not create an inbox by itself.
 * For a real disposable flow we will send via Resend from a verified domain.
 */
export function generateDisposableLocalPart() {
  return `sgaw-${randomString(12)}`;
}
