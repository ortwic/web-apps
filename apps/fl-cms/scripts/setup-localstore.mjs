// Starts the Firebase emulators of the local test environment and makes sure the emulator user
// (see userForEmulator in src/lib/stores/app.store.ts) exists and has the role "admin", which the
// security rules in firebase/ require. 
//
// Stop with Ctrl+C: the data is exported to firestore.local on exit and imported on the next start.
import admin from 'firebase-admin';
import { spawn } from 'child_process';
import { readFileSync } from 'fs';
import { setTimeout as sleep } from 'timers/promises';

// "demo-" is Firebase's convention for projects without real resources
const PROJECT_ID = 'demo-fl-cms';
// keep in sync with userForEmulator in src/lib/stores/app.store.ts
const USER = { email: 'john.doe@example.com', password: 'password', displayName: 'John Doe' };

const firebaseJson = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8'));
const authHost = `127.0.0.1:${firebaseJson.emulators?.auth?.port ?? 9099}`;

// Extra arguments are passed to the Firebase CLI, e.g. `pnpm fbem --only auth`
const args = [
    'emulators:start',
    '--only', 'auth,firestore,storage',
    '--project', PROJECT_ID,
    '--import', 'firestore.local',
    '--export-on-exit',
    ...process.argv.slice(2)
];

const firebase = spawn('firebase', args, { stdio: 'inherit', shell: process.platform === 'win32' });
firebase.on('error', (error) => {
    console.error(error.code === 'ENOENT'
        ? 'Firebase CLI not found. Install it with: npm i -g firebase-tools'
        : error);
    process.exit(1);
});
firebase.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));

// Ctrl+C is sent to the whole process group, so the CLI gets it itself, exports the data and exits.
// Do not forward it: a second SIGINT makes the CLI stop at once, without the export.
// Without a terminal (IDE stop button, kill) send SIGTERM, which is forwarded as one SIGINT.
process.on('SIGINT', () => {});
for (const signal of ['SIGTERM', 'SIGHUP']) {
    process.on(signal, () => firebase.kill('SIGINT'));
}

async function waitForAuthEmulator(timeoutMs = 120_000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        try {
            await fetch(`http://${authHost}/`);
            return true;
        } catch {
            await sleep(500);
        }
    }
    return false;
}

async function seedUser() {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = authHost;
    admin.initializeApp({ projectId: PROJECT_ID });
    const auth = admin.auth();

    const user = await auth.getUserByEmail(USER.email).catch((error) => {
        if (error.code === 'auth/user-not-found') {
            return auth.createUser(USER);
        }
        throw error;
    });
    if (user.customClaims?.role !== 'admin') {
        await auth.setCustomUserClaims(user.uid, { role: 'admin' });
    }
    console.log(`\nEmulator user ${USER.email} is ready (role=admin).\n`);
}

try {
    if (await waitForAuthEmulator()) {
        await seedUser();
    } else {
        console.error('Auth emulator did not come up, the emulator user was not created.');
    }
} catch (error) {
    console.error('Could not create the emulator user:', error);
}
