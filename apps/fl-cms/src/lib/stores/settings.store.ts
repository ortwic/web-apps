import json from 'json5';
import { BehaviorSubject } from 'rxjs';
import { EMULATOR_HOSTNAME, getProjectKey } from '../utils/app.helper';
import type { AppConfig, AppSettings } from './settings.type';

export const CONFIG_KEY = 'firelighter-settings';
export const DefaultAppSettings: AppSettings = {
    selectedProjectId: '',
    firebaseConfigs: {
        localhost: {
            apiKey: 'default',
            authDomain: `http://${EMULATOR_HOSTNAME}:9099`,
            databaseURL: `http://${EMULATOR_HOSTNAME}:8080`,
            projectId: 'your-project-id',
            storageBucket: `http://${EMULATOR_HOSTNAME}:8188`,
            messagingSenderId: 'default',
            appId: `1:2:${EMULATOR_HOSTNAME}:4`
        }
    }
};
export function createSettingsStore() {
    const settings = new BehaviorSubject<AppSettings>(DefaultAppSettings);

    function load(): AppSettings {
        const value = localStorage.getItem(CONFIG_KEY);
        return value && json.parse<AppSettings>(value) || DefaultAppSettings;
    }

    function save(next: AppSettings): AppSettings {
        settings.next(next);
        localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
        return next;
    }

    return {
        settings$: settings.asObservable(),

        load,

        /** Publishes the persisted settings without writing them back. */
        restore(): AppSettings {
            const next = load();
            settings.next(next);
            return next;
        },

        anySettings(): boolean {
            return localStorage.getItem(CONFIG_KEY) !== null;
        },

        saveSelectedProjectId(projectId: string): AppSettings {
            const next = load();
            next.selectedProjectId = projectId;
            return save(next);
        },

        saveFirebaseConfig(config: AppConfig): AppSettings {
            const next = load();

            const key = getProjectKey(config);
            next.firebaseConfigs[key] = config;
            next.selectedProjectId = key;

            return save(next);
        },

        removeFirebaseConfig(config: AppConfig): AppSettings {
            const next = load();

            const key = getProjectKey(config);
            delete next.firebaseConfigs[key];
            next.selectedProjectId = Object.keys(next.firebaseConfigs).at(0) ?? '';

            return save(next);
        },
    };
}

export const settingsStore = createSettingsStore();
