import type { CollectionReference, DocumentData, Firestore, Query, QueryConstraint, QueryDocumentSnapshot, SnapshotOptions } from 'firebase/firestore';
import { collection, onSnapshot, doc, writeBatch, query, getDocs, setDoc, startAfter, limit, getCountFromServer } from 'firebase/firestore';
import { collectionData, docData, collectionCount } from 'rxfire/firestore';
import { of, Observable } from 'rxjs';
import { shareReplay, startWith } from 'rxjs/operators';
import type { DocumentContract } from '../../contracts/document.contract';
import type { Entity } from '../../models/schema.type';
import { showError } from '../notification.store';

export interface PageResult<T, TCursor> {
    docs: T[];
    nextCursor: TCursor | null;
}

// firestore does not like undefined values so omit them
const omitUndefinedFields = (data: Record<string, unknown>) => {
    Object.keys(data).forEach((key) => {
        if (data[key] === undefined || data[key] === null) {
            delete data[key];
        } else if (typeof data[key] === 'object') {
            omitUndefinedFields(data[key] as Record<string, unknown>);
        }
    });
    return data;
};

const MERGE_DEFAULT = true;
const snapshotOptions: SnapshotOptions = {
    serverTimestamps: 'none'
};

export class DocumentStore<T extends Entity> implements DocumentContract<T> {
    /** Live documents of the collection. The Firestore listener exists only while subscribed. */
    readonly documents$: Observable<T[]>;

    constructor(private store: Firestore | null, 
        public readonly path: string | undefined
    ) {
        this.documents$ = this.listenToCollection().pipe(
            startWith([]),
            shareReplay({ bufferSize: 1, refCount: true }),
        );
    }

    private listenToCollection(): Observable<T[]> {
        const pathValid = this.path && this.path.split('/').length % 2 > 0;
        if (!pathValid) {
            console.warn(`Invalid path: ${this.path}`);
        }

        if (!this.store || !pathValid) {
            return of();
        }
        return new Observable<T[]>((subscriber) =>
            onSnapshot(
                collection(this.store!, this.path!),
                (snapshot) => {
                    subscriber.next(snapshot.docs.map((d) => (<T>{ id: d.id, ...d.data() })));
                },
                (error) => {
                    const reason = error instanceof Error ? error.message : String(error);
                    showError( `Cannot read "${this.path}": ${reason}`);
                    // Firestore ends the listener after an error. Complete instead of error, so
                    // the last value stays and the next subscription starts a fresh listener.
                    subscriber.complete();
                }
            )
        );
    }

    countDocuments(): Observable<number> {
        const ref = collection(this.store!, this.path!);
        return collectionCount(ref).pipe(shareReplay(1));
    }

    public getDocuments(...constraints: QueryConstraint[]): Observable<T[]> {
        if (this.store && this.path) {
            const query = this.createQuery<T>(...constraints);
            return collectionData<T>(query, { idField: 'id' }).pipe(startWith([]));
        }
        return of([]);
    }

    public async getDocumentsAsync<T extends DocumentData>(
        cursor?: QueryDocumentSnapshot<T> | null,
        pageSize?: number,
        ...constraints: QueryConstraint[]
    ): Promise<PageResult<T, QueryDocumentSnapshot<T>>> {
        if (this.store && this.path) {
            if (cursor && !pageSize) {
                throw new Error('Cursor requires page size');
            }

            const pageConstraints: QueryConstraint[] = [
                ...constraints,
                ...(pageSize ? [limit(pageSize)] : []),
                ...(cursor ? [startAfter(cursor)] : []),
            ];
            
            const query = this.createQuery<T>(...pageConstraints);
            const snapshot = await getDocs(query);
            const docs = snapshot.docs.map((doc) => ({
                ...doc.data(snapshotOptions),
                id: doc.id
            }));

            const nextCursor =
                pageSize && snapshot.docs.length > 0 && snapshot.docs.length >= pageSize
                    ? snapshot.docs[snapshot.docs.length - 1]
                    : null;

            return { docs, nextCursor };
        }
        return { docs: [], nextCursor: null };
    }
    
    private createQuery<T extends DocumentData>(...constraints: QueryConstraint[]): Query<T> {
        const items = collection(this.store!, this.path!) as CollectionReference<T>;
        return query<T, DocumentData>(items, ...constraints);
    }
    
    public getDocument(id?: string): Observable<T | null> {
        if (id && this.store && this.path) {
            const docRef = doc(this.store, this.path, id);
            return docData(docRef, { idField: 'id' }) as Observable<T | null>;
        }
        return of(null);
    }

    public async setDocument(document: T, merge = MERGE_DEFAULT): Promise<boolean> {
        if (this.store && this.path) {
            const docRef = doc(this.store, this.path, document.id);
            await setDoc(docRef, omitUndefinedFields(document), { merge });
            return true;
        }
        return false;
    }

    async setDocuments(...documents: T[]): Promise<boolean> {
        if (this.store && this.path && documents.length) {
            const batch = writeBatch(this.store);

            const commitedData = documents.map((data) => {
                if (!data.id) {
                    throw new Error('Document id field is required!');
                }

                const dataWithoutNullValues = omitUndefinedFields(data);
                const docRef = doc(this.store!, this.path!, data.id);
                batch.set(docRef, dataWithoutNullValues, { merge: MERGE_DEFAULT });
                return dataWithoutNullValues;
            });

            try {            
                await batch.commit();
            } catch (error: any) {
                console.error(error);
                console.debug(commitedData);
                showError(error.message);                
            }
            return true;
        }
        return false;
    }

    async removeDocuments(...ids: string[]): Promise<boolean> {
        if (this.store && this.path) {
            const batch = writeBatch(this.store);

            ids.forEach((id) => {
                const docRef = doc(this.store!, this.path!, id);
                batch.delete(docRef);                
            });

            await batch.commit();
            return true;
        }
        return false;
    }
}

