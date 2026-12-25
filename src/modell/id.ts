/** Zufällige ID. Anders als crypto.randomUUID auch ohne HTTPS nutzbar, z. B. beim Testen im WLAN. */
export function neueId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
