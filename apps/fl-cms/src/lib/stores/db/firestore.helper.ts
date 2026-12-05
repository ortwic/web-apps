import { Timestamp } from 'firebase/firestore';
import { combineLatest, map, Observable, of, shareReplay } from 'rxjs';
import { appAdapter$ } from '../app.store';
import { DocumentStore } from './document.service';
import { SchemaStore } from './schema.service';
import type { Collection, Entity } from '../../models/schema.type';

export const SCHEMA_DEFAULT_NAME = '__schema';

export const currentFirestore$ = appAdapter$.pipe(
    map((app) => app.getFirestore()),
    shareReplay({ bufferSize: 1, refCount: true }),
);

export function createSchemaStore(name = SCHEMA_DEFAULT_NAME): Observable<SchemaStore> {
    return currentFirestore$.pipe(
        map((store) => new SchemaStore(new DocumentStore<Collection>(store, name))),
        shareReplay({ bufferSize: 1, refCount: true }),
    );
}

export function createDocumentStore<T extends Entity>(path: Observable<string | undefined> | string | undefined): Observable<DocumentStore<T>> {
    const path$ = path instanceof Observable ? path : of(path);
    return combineLatest([currentFirestore$, path$]).pipe(
        map(([store, path]) => new DocumentStore<T>(store, path))
    );
}

export function timestampToIsoDate<T>(value: T): string | T {
    if (value && typeof value === 'object' && 'seconds' in value && 'nanoseconds' in value) {
        const ts = new Timestamp(Number(value.seconds), Number(value.nanoseconds));
        return ts.toDate().toISOString();
    }
    return value;
}
