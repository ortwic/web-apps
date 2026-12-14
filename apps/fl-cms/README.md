<a name="readme-top"></a>

# 🔥 Fl-CMS (aka Firelighter CMS) 🔥

A minimal and lean browser-based headless CMS for [Firebase](https://firebase.google.com/) simular to [FireCMS](https://app.firecms.co) Firestore --- built
with Svelte 4 and delivered as a PWA.

**Live Demo:** 
- Prod: [fl-cms.web.app](https://fl-cms.web.app)
- Beta: [firelighter-cms.web.app](https://firelighter-cms.web.app)

## Why Fl-CMS?

I wanted a Firestore CMS that is:

-   **simple**
-   **fast**
-   **React-free**
-   **and works directly in the browser without any backend layer**

Existing tools like [FireCMS](https://app.firecms.co) or [Flamelink](https://flamelink.io) are powerful, but I wasn't happy with the UX
and the complexity for smaller projects. I also preferred a non-React
stack and wanted better handling for sub-collections and simpler content
editing as well a simple access to images on the firebase storage.

Fl-CMS tries to solve this by focusing on:

-   minimalism
-   intuitive editing
-   full PWA support

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Features

First of all the UI is much simpler. You can create subcollections just like 
`foo/bar/baz` which will create a collection `foo` with a subcollection `bar` with another nested subcollection `baz`.

-   ⚡ **Runs fully in the browser** --- no server required
-   📄 **Headless CMS for Firestore** (reads/writes your data directly)
-   🔧 **Uses the same property model format as FireCMS**
-   🔍 **Automatically generates property definitions from existing documents**
-   🖥️ **Clean UI with simple support for nested sub-collections**
-   ✏️ **Simple, uncluttered content editing simular to WordPress**
-   💾 **Backup or migrate your data from JSON**
-   🏝️ **Integrated [storage management](./docs/images/fl-cms_media.png) for your images**
-   📁 **Metadata stored directly in your Firestore** (`__schema`)
-   📱 **PWA support** --- can be installed on desktop/mobile
-   🛠️ **Built with Svelte 4 (SPA)**


<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Screenshot / Preview

![preview](./docs/images/fl-cms_index.png)


<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Quick Start

``` bash
git clone https://github.com/ortwic/web-apps.git
cd web-apps/apps/fl-cms
npm install
npm run dev
```

Then open the app in your browser:
http://localhost:5000

Want to try out or test Fl-CMS without touching real data? See [Local Test Environment](#local-test-environment-firebase-emulator).

### Firebase Setup

Add your connection info in the settings page. They'll be stored in local storage of your browser only!

``` js
const firebaseConfig = {
    apiKey: 'AIzaSy...DGo4k',
    authDomain: 'myapp-project-123.firebaseapp.com',
    databaseURL: 'https://myapp-project-123.firebaseio.com',
    projectId: 'myapp-project-123',
    storageBucket: 'myapp-project-123.appspot.com',
    messagingSenderId: '123456789',
    appId: '1:123456789:web:ec2e...94d0',
    measurementId: 'G-12345',
    customEditRole: 'admin'
};
```

**Please note that editRole is an additional feature of Fl-CMS.**

![settings](./docs/images/fl-cms_settings.png)


### Authentication Setup

Authentication is the same as used by your project. So make sure your user has sufficient permissions to read and write contents in firestore.

Currently Google is supported only. (Contribute others if you like)

<span style="font-size: large;text-transform: uppercase;
    letter-spacing: .15rem;">**Important Detail**</span>

If you like to use the app online via [fl-cms.web.app](https://fl-cms.web.app) or [firelighter-cms.web.app](https://firelighter-cms.web.app), 
you have to allow those domains for authentication!

![firebase auth config](./docs/images/firebase_auth-config.png)

Otherwise you must host the instance yourself. 
See the official [firebase documentation](https://firebase.google.com/docs/hosting).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Usage

### 1. Connect your Firebase project

Sign in and select the Firestore project you want to manage.

### 2. Auto-generated schema

Property definitions are generated automatically and stored in:

    __schema / <collection>

### 3. Edit content

Work with [collections](./docs/images/fl-cms_list.png), [documents](./docs/images/fl-cms_content.png), and nested sub-collections easily.


### 4. Data models

Fl-CMS uses mostly the same datamodels as those defined in the [FireCMS API](https://firecms.co/docs/collections/). There are some differences though.

* Most advanced features (like validation) are not supported yet
* The StringProperty was segregated into 
  * UrlProperty `url` and 
  * FileProberty `file` containing the storage config
* The ArrayProperty can be from one type only
  * The ArrayProperty with oneOf properties is a BlockSetProperty of `set` now
* The KeyValue-Type (MapProperty) can define an array of column definitions
* Check out `properties.simple.ts` from the sources for more details

<p align="right">(<a href="#readme-top">back to top</a>)</p>


## Local Test Environment (Firebase Emulator)

Fl-CMS has no Firestore of its own, it always works on the Firestore of *your* project. The Firebase emulator is only a local sandbox to try out and test Fl-CMS itself without touching real data.

`pnpm fbem` runs it under the demo project `demo-fl-cms`. The `demo-` prefix is Firebase's convention for projects without real resources, so the emulators never access a real project.

### Prerequisites

- [Firebase CLI](https://firebase.google.com/docs/cli) (`npm i -g firebase-tools`)
- Java (JDK), required by the Firestore and Storage emulators. See the [emulator docs](https://firebase.google.com/docs/emulator-suite/install_and_configure) for the minimum version.

### Sandbox with the demo project

#### 1. Start the emulators

```bash
pnpm fbem
```

This starts the Auth, Firestore and Storage emulators under the project ID `demo-fl-cms` and makes sure that the emulator user `john.doe@example.com` (password `password`) exists and has the custom claim `role: "admin"`. The rules in `firebase/` require this claim for **reading** Firestore (`firestore.rules`) and for **writing** to Storage (`storage.rules`), so without it the CMS can't read content and uploads are denied.

| Service      | Port                                     |
| ------------ | ---------------------------------------- |
| Auth         | 9099                                     |
| Firestore    | 8080                                     |
| Storage      | 8188                                     |
| Emulator UI  | http://localhost:4000 (Firebase default) |

The data of all emulators, including the user and its claim, is imported from and exported to `firestore.local` (git-ignored). The export happens on exit, so stop the emulators with <kbd>Ctrl</kbd>+<kbd>C</kbd>. If you delete the folder, the user is created again on the next start.

#### 2. Point the app to the emulator

Open the settings page, select the `localhost` entry and set `projectId` to the project ID the emulators run under:

```js
const firebaseConfig = {
    apiKey: 'default',
    authDomain: 'http://localhost:9099',
    databaseURL: 'http://localhost:8080',
    projectId: 'demo-fl-cms',
    storageBucket: 'http://localhost:8188',
    messagingSenderId: 'default',
    appId: '1:2:localhost:4'
};
```

Each service switches to its emulator when `localhost` appears in `authDomain` (Auth), `databaseURL` (Firestore) or `storageBucket` (Storage). In emulator mode `customEditRole` is ignored: the UI checks no role, only the security rules do.

#### 3. Log in

Click login. No Google popup opens in emulator mode: the app signs in as the emulator user from step 1.

### Emulator of another project

To test Fl-CMS against the emulator of a project you manage (e.g. `song-repo`), start the emulators of that project instead of `pnpm fbem`, with its project ID and its security rules. Then:

1. In the Fl-CMS settings use the `localhost` entry with `projectId` set to that project ID. Adjust `authDomain`, `databaseURL` and `storageBucket` if its emulators use other ports than 9099, 8080 and 8188.
2. Log in once. This creates the emulator user in the Auth emulator of that project.
3. In the `.env.local` of Fl-CMS set `PROJECT_ID` to that project ID and `FIREBASE_AUTH_EMULATOR_HOST` to host and port of its Auth emulator:

   ```env
   FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
   PROJECT_ID=song-repo
   ```

4. Run `pnpm setup:admin`. Without `TARGET_UID` or `TARGET_EMAIL` it grants `role: "admin"` to the emulator user. No service account is needed for the emulator (if `SERVICE_ACCOUNT_PATH` is set, its project ID is used instead of `PROJECT_ID`). Then sign in again, because the claim is part of the ID token.

`PROJECT_ID` and the project ID the emulators were started with must be identical. The security rules of that project apply, so check that they accept the claim `role: "admin"` that the script sets.

### Troubleshooting

| Symptom | Cause and fix |
| ------- | ------------- |
| `pnpm fbem` prints `Firebase CLI not found` | Install it with `npm i -g firebase-tools`. |
| Content can't be read or uploads are denied | The user has no admin claim in its token. With `pnpm fbem` the claim is set at every start, so stop the emulators with <kbd>Ctrl</kbd>+<kbd>C</kbd>, start again and sign in again. For the emulator of another project run `pnpm setup:admin` and sign in again. |
| `setup:admin` prints `User not found in the emulator` | Either the user doesn't exist yet (log in once), or the project IDs differ: `PROJECT_ID` (or the service account) must equal the project ID the emulators were started with. In that case the emulator also logs `Multiple projectIds are not recommended in single project mode`. |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Access Control (RBAC)

Fl-CMS relies on your Firebase project's own Firestore and Storage Security Rules to restrict write access. By default, any authenticated user can read and write data. To limit write access to specific users, Firebase [Custom Claims](https://firebase.google.com/docs/auth/admin/custom-claims) are used. 

**Fl-CMS checks the `admin` role by default to grant write access.**

### Prerequisites

- Node.js installed locally
- A Firebase **Service Account Key** for your project  
  → Firebase Console → Project Settings → Service Accounts → *Generate new private key*  
  ⚠️ Keep this file outside your repository and never commit it.

### 1. Set your admin role (once per project)

> Using the emulator? See [Local Test Environment](#local-test-environment-firebase-emulator). No service account is needed there.

Create a `.env.local` file in the project root (already in `.gitignore`):
```env
SERVICE_ACCOUNT_PATH=/absolute/path/to/serviceAccountKey.json
TARGET_UID=your-firebase-user-uid
```

> Your UID can be found in Firebase Console → Authentication → Users.

Then run:
```bash
pnpm setup:admin
```

### 2. Verify the claim was set

Check in **Firebase Console → Authentication → Users** → click your user → confirm "Custom claims" shows:
```json
{"role": "admin"}
```

After signing out and back in (or after token refresh), the new role takes effect.

### 3. Deploy Firestore & Storage Security Rules

The rules are located in `firestore.rules` and `storage.rules`. Deploy them via Firebase CLI:
```bash
firebase deploy --only firestore:rules,storage
```

Or paste the rules manually in **Firebase Console → Firestore → Rules** and **Storage → Rules**.

### Note

Since Fl-CMS runs fully in the browser without a backend, role assignment is done once via a local script. The Security Rules are the actual enforcement layer — the UI only reflects the permissions already granted by Firebase.

## Known Bugs and Limitations

- [ ] No advanced role/permission system
- [ ] Best for small to medium-sized projects
- [ ] Missing implementations
    - [ ] No field-level validation rules and no other "special" property settings from FireCMS
    - [ ] Missing image URL resolution in list view

See also the [roadmap](./ROADMAP.md).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Contributing

Contributions are welcome!
Open issues, send PRs, and follow standard TypeScript + Svelte
conventions.

## License

[License](./LICENSE.md)

<p align="right">(<a href="#readme-top">back to top</a>)</p>
