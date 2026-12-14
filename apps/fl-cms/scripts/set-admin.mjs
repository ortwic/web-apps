import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { config } from 'dotenv';
config({ path: ".env.local" });

const { SERVICE_ACCOUNT_PATH, PROJECT_ID, TARGET_UID, TARGET_EMAIL, FIREBASE_AUTH_EMULATOR_HOST } = process.env;
const emulated = Boolean(FIREBASE_AUTH_EMULATOR_HOST);
// The user the app creates when you log in against the emulator (see app.store.ts)
const EMULATOR_USER_EMAIL = 'john.doe@example.com';

function initApp() {
    if (SERVICE_ACCOUNT_PATH) {
        const serviceAccount = JSON.parse(readFileSync(SERVICE_ACCOUNT_PATH, "utf8"));
        return admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    }
    if (emulated && PROJECT_ID) {
        // The emulator needs no credentials, only the project ID it was started with
        return admin.initializeApp({ projectId: PROJECT_ID });
    }
    throw new Error('Set SERVICE_ACCOUNT_PATH (real project), or PROJECT_ID together with FIREBASE_AUTH_EMULATOR_HOST (emulator).');
}

async function resolveUid(auth) {
    if (TARGET_UID) {
        return TARGET_UID;
    }
    const email = TARGET_EMAIL || (emulated ? EMULATOR_USER_EMAIL : undefined);
    if (!email) {
        throw new Error('Set TARGET_UID or TARGET_EMAIL.');
    }
    return (await auth.getUserByEmail(email)).uid;
}

try {
    initApp();
    const auth = admin.auth();
    const uid = await resolveUid(auth);

    await auth.setCustomUserClaims(uid, { role: "admin" });
    console.log("Done.\n");

    const user = await auth.getUser(uid);
    console.log('Custom claims:', user.customClaims);
    process.exit(0);
} catch (error) {
    if (emulated && error.code === 'auth/user-not-found') {
        console.error('User not found in the emulator. Log in once in the app to create the user, and make sure the emulator was started with the same project ID as used here (--project / PROJECT_ID / service account).\n');
    }
    console.error(error);
    process.exit(1);
}
