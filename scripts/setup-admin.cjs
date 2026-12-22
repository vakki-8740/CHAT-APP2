// Run ONLY as an authorized Firebase project owner, with application-default credentials.
// Password is supplied through the environment; never store it in this file.
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const projectId = process.env.GOOGLE_CLOUD_PROJECT;
const password = process.env.NEW_ADMIN_PASSWORD;
if (!projectId || !password || password.length < 12) {
    console.error('GOOGLE_CLOUD_PROJECT and a NEW_ADMIN_PASSWORD of at least 12 characters are required.');
    process.exit(1);
}
initializeApp({ credential: applicationDefault(), projectId });
(async () => {
    const auth = getAuth();
    let user;
    try { user = await auth.getUserByEmail('admin@chat.local'); }
    catch (err) {
        if (err.code !== 'auth/user-not-found') throw err;
        user = await auth.createUser({ email: 'admin@chat.local', password, displayName: 'Admin' });
    }
    await auth.updateUser(user.uid, { password, disabled: false });
    await auth.setCustomUserClaims(user.uid, { ...(user.customClaims || {}), admin: true });
    await auth.revokeRefreshTokens(user.uid);
    console.log('Admin password and role configured. Sign in again with the new password. UID:', user.uid);
})().catch((err) => { console.error('Admin setup failed:', err.message); process.exitCode = 1; });
