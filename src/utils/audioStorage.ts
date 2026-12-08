import { StoredAudioRecord, UploadedAudioMeta } from '../types';

const DB_NAME = 'medicall_id_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'audio_files';

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB tidak didukung pada peramban ini.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Gagal membuka penyimpanan audio lokal.'));
  });
}

export async function listStoredAudio(): Promise<UploadedAudioMeta[]> {
  const db = await openAudioDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();

    req.onsuccess = () => {
      const records = (req.result || []) as StoredAudioRecord[];
      const mapped: UploadedAudioMeta[] = records
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((rec) => ({
          id: rec.id,
          slot: rec.slot,
          kind: rec.kind,
          name: rec.name,
          fileName: rec.fileName,
          mimeType: rec.mimeType,
          sizeBytes: rec.sizeBytes,
          createdAt: rec.createdAt,
          objectUrl: URL.createObjectURL(rec.blob),
        }));
      resolve(mapped);
    };

    req.onerror = () =>
      reject(req.error || new Error('Gagal membaca daftar file audio.'));
  });
}

export async function saveAudioRecord(
  record: StoredAudioRecord
): Promise<UploadedAudioMeta> {
  const db = await openAudioDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    // Jika slot bukan 'library', hapus entri slot yang sama sebelumnya agar 1 slot = 1 file aktif
    const processSave = () => {
      const putReq = store.put(record);
      putReq.onsuccess = () => {
        resolve({
          id: record.id,
          slot: record.slot,
          kind: record.kind,
          name: record.name,
          fileName: record.fileName,
          mimeType: record.mimeType,
          sizeBytes: record.sizeBytes,
          createdAt: record.createdAt,
          objectUrl: URL.createObjectURL(record.blob),
        });
      };
      putReq.onerror = () =>
        reject(putReq.error || new Error('Gagal menyimpan berkas audio.'));
    };

    if (record.slot !== 'library') {
      const allReq = store.getAll();
      allReq.onsuccess = () => {
        const existing = (allReq.result || []) as StoredAudioRecord[];
        for (const item of existing) {
          if (item.slot === record.slot && item.id !== record.id) {
            store.delete(item.id);
          }
        }
        processSave();
      };
      allReq.onerror = () => processSave();
    } else {
      processSave();
    }
  });
}

export async function deleteAudioRecord(id: string): Promise<void> {
  const db = await openAudioDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () =>
      reject(req.error || new Error('Gagal menghapus berkas audio.'));
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
