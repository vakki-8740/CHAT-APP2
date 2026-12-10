// Device-local convenience lock. This is not a replacement for server-side authentication.
const KEY = "chat-app-device-face-lock-v1";
const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), (c) => c.charCodeAt(0));
const random = () => crypto.getRandomValues(new Uint8Array(32));

export function faceLockEnabled() {
    try {
        const data = JSON.parse(localStorage.getItem(KEY));
        return !!(data?.id && data?.publicKey && data?.rpId === location.hostname);
    } catch { return false; }
}

export async function faceLockAvailable() {
    return !!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials && crypto.subtle &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
}

export async function addFaceLock() {
    if (!window.isSecureContext || !window.PublicKeyCredential || !navigator.credentials || !crypto.subtle) throw new Error("Device biometric is unavailable. Use HTTPS and a supported device with screen lock enabled.");
    const credential = await navigator.credentials.create({ publicKey: {
        challenge: random(),
        rp: { name: "Chat App", id: location.hostname },
        user: { id: random(), name: "device-lock", displayName: "App device lock" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60000,
        attestation: "none"
    }});
    const publicKey = credential?.response?.getPublicKey?.();
    if (!publicKey || credential.response.getPublicKeyAlgorithm?.() !== -7) throw new Error("This browser cannot save the biometric credential. Try another supported browser.");
    localStorage.setItem(KEY, JSON.stringify({ id: encode(credential.rawId), publicKey: encode(publicKey), rpId: location.hostname }));
}

export function removeFaceLock() { localStorage.removeItem(KEY); }

// WebAuthn ECDSA signatures are DER encoded; Web Crypto expects raw r || s.
function rawSignature(input) {
    const bytes = new Uint8Array(input);
    let i = 0;
    if (bytes[i++] !== 0x30) throw new Error("Invalid biometric signature.");
    const total = bytes[i++];
    if (total !== bytes.length - 2 || bytes[i++] !== 0x02) throw new Error("Invalid biometric signature.");
    const rLength = bytes[i++]; const r = bytes.slice(i, i += rLength);
    if (bytes[i++] !== 0x02) throw new Error("Invalid biometric signature.");
    const sLength = bytes[i++]; const s = bytes.slice(i, i += sLength);
    if (i !== bytes.length || !r.length || !s.length || r.length > 33 || s.length > 33 || (r.length === 33 && r[0] !== 0) || (s.length === 33 && s[0] !== 0)) throw new Error("Invalid biometric signature.");
    const out = new Uint8Array(64);
    out.set(r.slice(-32), 32 - Math.min(32, r.length));
    out.set(s.slice(-32), 64 - Math.min(32, s.length));
    return out;
}

export async function unlockWithFace() {
    if (!faceLockEnabled()) throw new Error("Face lock is not set up on this device.");
    if (!window.isSecureContext || !window.PublicKeyCredential || !navigator.credentials || !crypto.subtle) throw new Error("Device biometric is unavailable. Use your app PIN instead.");
    const saved = JSON.parse(localStorage.getItem(KEY));
    const challenge = random();
    const credential = await navigator.credentials.get({ publicKey: {
        challenge, rpId: saved.rpId,
        allowCredentials: [{ type: "public-key", id: decode(saved.id), transports: ["internal"] }],
        userVerification: "required", timeout: 60000
    }});
    if (!credential || encode(credential.rawId) !== saved.id) throw new Error("Biometric verification failed.");
    const response = credential.response;
    const client = JSON.parse(new TextDecoder().decode(response.clientDataJSON));
    if (client.type !== "webauthn.get" || client.challenge !== encode(challenge) || client.origin !== location.origin || client.crossOrigin) throw new Error("Biometric verification failed.");
    const authData = new Uint8Array(response.authenticatorData);
    const rpHash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(saved.rpId)));
    if (authData.length < 37 || !rpHash.every((b, i) => b === authData[i]) || (authData[32] & 5) !== 5) throw new Error("Biometric verification failed.");
    const clientHash = new Uint8Array(await crypto.subtle.digest("SHA-256", response.clientDataJSON));
    const signed = new Uint8Array(authData.length + clientHash.length);
    signed.set(authData); signed.set(clientHash, authData.length);
    const key = await crypto.subtle.importKey("spki", decode(saved.publicKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, rawSignature(response.signature), signed)) throw new Error("Biometric verification failed.");
}

export function faceLockError(error) {
    if (error?.name === "NotAllowedError" || error?.name === "AbortError") return "Biometric request cancelled or timed out. Try again or use your app PIN.";
    if (error?.name === "SecurityError") return "Biometric requires HTTPS and a supported browser.";
    return error?.message || "Biometric unavailable. Please try again or use your app PIN.";
}
