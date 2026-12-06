// Gadgets/Aecg_IndexedDbStore.ts
// Generic key/value repository over IndexedDB. One shared instance per
// database + object store (multiton), so the connection is opened only once.
// IndexedDB is used instead of localStorage because documents can be several MB.

export interface IndexedDbStoreOptions {
  strDbName: string;
  strStoreName: string;
  strKeyPath: string;
  arrIndexes?: string[];
  intVersion?: number;
}

export class AecIndexedDbStore<TObjValue> {
  private static hshInstances = new Map<string, AecIndexedDbStore<unknown>>();
  private objDbPromise: Promise<IDBDatabase> | null = null;
  private readonly objOptions: IndexedDbStoreOptions;

  private constructor(objOptions: IndexedDbStoreOptions) {
    this.objOptions = objOptions;
  }

  static getInstance<TObjValue>(
    objOptions: IndexedDbStoreOptions,
  ): AecIndexedDbStore<TObjValue> {
    const strKey = `${objOptions.strDbName}/${objOptions.strStoreName}`;
    let objInstance = AecIndexedDbStore.hshInstances.get(strKey);
    if (!objInstance) {
      objInstance = new AecIndexedDbStore<unknown>(objOptions);
      AecIndexedDbStore.hshInstances.set(strKey, objInstance);
    }
    return objInstance as AecIndexedDbStore<TObjValue>;
  }

  private open(): Promise<IDBDatabase> {
    if (this.objDbPromise) return this.objDbPromise;
    const { strDbName, strStoreName, strKeyPath, arrIndexes = [], intVersion = 1 } =
      this.objOptions;

    this.objDbPromise = new Promise<IDBDatabase>((fncResolve, fncReject) => {
      const objRequest = indexedDB.open(strDbName, intVersion);
      objRequest.onupgradeneeded = () => {
        const objDb = objRequest.result;
        if (!objDb.objectStoreNames.contains(strStoreName)) {
          const objStore = objDb.createObjectStore(strStoreName, { keyPath: strKeyPath });
          arrIndexes.forEach((strIndex) => objStore.createIndex(strIndex, strIndex));
        }
      };
      objRequest.onsuccess = () => fncResolve(objRequest.result);
      objRequest.onerror = () => fncReject(objRequest.error);
    }).catch((ex) => {
      // Allow a retry on the next call instead of caching the failure.
      this.objDbPromise = null;
      throw ex;
    });
    return this.objDbPromise;
  }

  private async run<TObjResult>(
    strMode: IDBTransactionMode,
    fncAction: (objStore: IDBObjectStore) => IDBRequest<TObjResult>,
  ): Promise<TObjResult> {
    const objDb = await this.open();
    return new Promise<TObjResult>((fncResolve, fncReject) => {
      const objTransaction = objDb.transaction(this.objOptions.strStoreName, strMode);
      const objRequest = fncAction(objTransaction.objectStore(this.objOptions.strStoreName));
      objTransaction.oncomplete = () => fncResolve(objRequest.result);
      objTransaction.onerror = () => fncReject(objTransaction.error ?? objRequest.error);
      objTransaction.onabort = () => fncReject(objTransaction.error ?? new Error("Transaction aborted"));
    });
  }

  async get(strKey: IDBValidKey): Promise<TObjValue | undefined> {
    return (await this.run("readonly", (objStore) => objStore.get(strKey))) as
      | TObjValue
      | undefined;
  }

  async getAllByIndex(strIndex: string, objValue: IDBValidKey): Promise<TObjValue[]> {
    return (await this.run("readonly", (objStore) =>
      objStore.index(strIndex).getAll(objValue),
    )) as TObjValue[];
  }

  async put(objValue: TObjValue): Promise<TObjValue> {
    await this.run("readwrite", (objStore) => objStore.put(objValue));
    return objValue;
  }
}
