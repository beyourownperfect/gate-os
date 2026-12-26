import type { AppData, Asset, BackupPayload, SerializedAsset, StoreName } from '../types/models';
import { STORE_NAMES, loadAllData, mergeData, nowIso } from './db';

const DATA_URL_RE = /^data:[^,]*;base64,[A-Za-z0-9+/]+=*$/;

export async function blobToDataUrl(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error('Could not read attachment.'));
      reader.readAsDataURL(blob);
    });
  }
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const mime = blob.type || 'application/octet-stream';
  return `data:${mime};base64,${btoa(binary)}`;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch?.[1] || 'application/octet-stream';
  const raw = atob(b64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    arr[i] = raw.charCodeAt(i);
  }
  return new Blob([arr], { type: mime });
}

export function validateBackup(input: unknown): BackupPayload {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('This file is not a valid GATE OS backup.');
  }

  const data = input as Record<string, unknown>;
  if (data.format !== 'gate-os-backup') {
    throw new Error('Unsupported backup format.');
  }
  if (!Number.isInteger(data.version) || (data.version !== 1 && data.version !== 2)) {
    throw new Error('Unsupported backup version.');
  }
  if (!data.records || typeof data.records !== 'object' || Array.isArray(data.records)) {
    throw new Error('Backup records section is missing or invalid.');
  }

  const records = data.records as Record<string, unknown>;
  const allowedStores = new Set<string>(STORE_NAMES);
  const optionalStores = new Set<string>(['cards', 'mistakes', 'noteRevisions']);

  for (const key of Object.keys(records)) {
    if (!allowedStores.has(key)) {
      throw new Error(`Backup contains an unknown data section: ${key}.`);
    }
    if (!Array.isArray(records[key])) {
      throw new Error(`Backup section "${key}" must be a list.`);
    }
  }

  for (const storeName of STORE_NAMES) {
    const section = records[storeName];
    if (!Array.isArray(section)) {
      if (!optionalStores.has(storeName)) {
        throw new Error(`Backup is incomplete: "${storeName}" data is missing.`);
      }
      continue;
    }

    for (const row of section) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        throw new Error(`Backup section "${storeName}" contains an invalid record.`);
      }
      const record = row as Record<string, unknown>;
      if (typeof record.id !== 'string' || !record.id.trim()) {
        throw new Error(`Backup section "${storeName}" contains a record without a valid id.`);
      }
      if (storeName === 'assets') {
        if (typeof record.blob !== 'string' || !DATA_URL_RE.test(record.blob)) {
          throw new Error('Backup contains an invalid attachment.');
        }
      }
    }
  }

  return data as unknown as BackupPayload;
}

export async function exportBackup(): Promise<BackupPayload> {
  const allData = await loadAllData();
  const records: BackupPayload['records'] = {};

  for (const storeName of STORE_NAMES) {
    if (storeName === 'assets') {
      const serialized: SerializedAsset[] = await Promise.all(
        allData.assets.map(async (asset) => ({
          ...asset,
          blob: await blobToDataUrl(asset.blob),
        })),
      );
      records.assets = serialized;
    } else {
      (records as Record<StoreName, unknown>)[storeName] = allData[storeName];
    }
  }

  return {
    format: 'gate-os-backup',
    version: 2,
    exportedAt: nowIso(),
    records,
  };
}

// Check a backup file and turn its pictures back into files. Saves nothing.
export function readBackup(raw: unknown): AppData {
  const validated = validateBackup(raw);
  const prepared: Partial<AppData> = {};

  for (const storeName of STORE_NAMES) {
    const section = validated.records[storeName];
    if (storeName === 'assets') {
      const items = (section as SerializedAsset[] | undefined) ?? [];
      prepared.assets = items.map((item) => ({
        ...item,
        blob: dataUrlToBlob(item.blob),
      })) as Asset[];
    } else {
      (prepared as Record<string, unknown>)[storeName] = Array.isArray(section) ? section : [];
    }
  }

  return prepared as AppData;
}

export async function restoreBackup(raw: unknown): Promise<void> {
  await mergeData(readBackup(raw));
}
