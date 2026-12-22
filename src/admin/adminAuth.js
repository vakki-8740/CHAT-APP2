import { auth, isFirebaseConfigured } from "../services/firebase";
import { AppError, toAppError } from "../services/errors";

export const ADMIN_EMAIL = "admin@chat.local";
export async function signInAdmin(password) {
    if (!password) throw new AppError("validation/password", "Enter the Admin password.");
    if (!isFirebaseConfigured || !auth) throw new AppError("config/missing", "Firebase is not configured.");
    const { signInWithEmailAndPassword, signOut } = await import("firebase/auth");
    try {
        const cred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password);
        const token = await cred.user.getIdTokenResult(true);
        if (token.claims.admin !== true) {
            await signOut(auth);
            throw new AppError("permission-denied", "Admin role is not set up. Ask the project owner to complete the admin setup.");
        }
        return cred.user;
    } catch (error) {
        if (error instanceof AppError) throw error;
        throw toAppError(error, "Could not sign in to Admin Panel.");
    }
}
export async function signOutAdmin() {
    if (!auth) return;
    const { signOut } = await import("firebase/auth");
    await signOut(auth).catch(() => {});
}
