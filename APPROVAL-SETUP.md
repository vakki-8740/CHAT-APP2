# Account approval deployment notes — do not deploy without testing

This changes sign-up, admin sign-in, Firestore and Storage authorization. The old admin PIN was included in client-side code and is not an acceptable approval boundary. The new admin account uses a strong Firebase Auth password and the `admin: true` custom claim. Existing profiles with no `approvalStatus` remain active. Newly created profiles are pending. Firebase Authentication accounts are still created immediately, but pending users should have no access to chat, media, or call data.

IMPORTANT: Firestore and Storage authorization received basic emulator tests; this package has NOT been end-to-end tested against a real Firebase project or real devices. Validate in a separate staging Firebase project first, including signup, pending isolation, approval, rejection, existing users, uploads, calls, video APIs, and the admin panel. Back up configuration and understand rollback before production deployment. You must deploy both Firestore and Storage rules, frontend, and API together. Old clients cannot register after the new rules require pending status. Once new frontend is live with old rules, account approval is not secure. Plan a maintenance window; don't leave a mixed deployment live.

## Set up the admin (project owner only)

Use Google Cloud Shell logged in as a project owner. Verify the selected Firebase/Cloud project ID. In a new temporary directory, install the Admin SDK (`npm install firebase-admin`). Copy `scripts/setup-admin.cjs` into that directory so Node can resolve firebase-admin; inspect the script before running it. Set GOOGLE_CLOUD_PROJECT to the verified project ID. Set NEW_ADMIN_PASSWORD via `read -s` in the terminal, export it, run `node setup-admin.cjs`, and then `unset NEW_ADMIN_PASSWORD`. Do not place the password in a file or chat. Use a long, unique password (the script requires 12+ characters). The script finds or creates `admin@chat.local`, resets its password, sets the privileged custom claim, and revokes refresh tokens. This changes the admin password and revokes existing admin sessions. Existing old PIN-based admin login will no longer work. If an old admin account might have been compromised, review your Firebase and app configuration.

In the new admin panel use the NEW admin password, not the old app PIN. In Users, approve or reject pending accounts. Rejected users can subsequently be approved. No Firebase Authentication account is deleted when a request is rejected.

Set custom claims and verify admin access before updating rules; force a fresh sign-in after claim changes. Test deployment and restoration order in staging. Do not deploy these changes without access to Firebase Console or Cloud Shell for recovery.

## Caveats

- Firestore rules decide access; changing React UI alone does not protect data.
- Previous user accounts without approvalStatus are intentionally treated as approved; audit these users first.
- Server routes now check the Firebase ID token and read the current user's profile before allowing ordinary user requests. A missing/unreadable profile fails closed.
- The Telegram registration alert is best-effort and can be missed if delivery fails. Uploads/streaming and rules need real end-to-end validation. Existing signed video URLs and older media links may have separate access characteristics; review them before treating the app as private.
- The single pending-request check uses browser-local storage, so clearing browser data, using incognito, or using another browser bypasses it. Approval is still enforced server-side.
- Presence is best effort, can be delayed on mobile, and multiple tabs share one state.
- Authentication signup remains enabled and can create pending Firebase Auth accounts, so this does not eliminate signup abuse or quotas.
