import * as SecureStore from 'expo-secure-store';

/** Largest piece stored under one secure-storage key, safely below Android's 2048-byte value limit. */
export const CHUNK_SIZE = 1800;

/**
 * Key that holds how many chunks a stored value was split into.
 *
 * @param key Storage key requested by Supabase.
 */
function countKey(key: string): string {
  return `${key}.count`;
}

/**
 * Key of one chunk of a stored value.
 *
 * @param key Storage key requested by Supabase.
 * @param index Zero-based chunk position.
 */
function chunkKey(key: string, index: number): string {
  return `${key}.${index}`;
}

/**
 * Splits a value into pieces that each fit in one secure-storage entry (Story_002, ADR002).
 *
 * The value is URL-encoded first so every character is a single byte; Android limits
 * secure-storage values by bytes, and names with accents or non-Latin letters would
 * otherwise take more bytes than characters.
 *
 * @param value Text to store, e.g. the serialized Supabase session.
 * @returns One or more chunks; an empty value still produces one empty chunk.
 */
export function splitIntoChunks(value: string): string[] {
  const encoded = encodeURIComponent(value);
  const chunks: string[] = [];
  for (let start = 0; start < encoded.length; start += CHUNK_SIZE) {
    chunks.push(encoded.slice(start, start + CHUNK_SIZE));
  }
  return chunks.length > 0 ? chunks : [''];
}

/**
 * Reads how many chunks are stored for a key.
 *
 * @param key Storage key requested by Supabase.
 * @returns The chunk count, or 0 when nothing (valid) is stored.
 */
async function readChunkCount(key: string): Promise<number> {
  const raw = await SecureStore.getItemAsync(countKey(key));
  const count = raw === null ? 0 : Number.parseInt(raw, 10);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

/**
 * Deletes chunks `from` … `to - 1` of a key.
 *
 * @param key Storage key requested by Supabase.
 * @param from First chunk index to delete.
 * @param to Index after the last chunk to delete.
 */
async function deleteChunks(key: string, from: number, to: number): Promise<void> {
  for (let index = from; index < to; index += 1) {
    await SecureStore.deleteItemAsync(chunkKey(key, index));
  }
}

/**
 * Supabase auth storage backed by Android secure storage (Keystore), used to keep users
 * logged in until they log out (Story_002, ADR002, BR-SESSION-001, BR-SESSION-002).
 *
 * Supabase stores its whole session as one JSON string, which is often larger than one
 * secure-storage value may be. Values are therefore stored as numbered chunks plus a
 * chunk count, and joined again when read. Nothing is written to unencrypted storage.
 */
export const secureSessionStorage = {
  /**
   * Reads and joins a stored value.
   *
   * @returns The value, or `null` when nothing is stored, a chunk is missing, or the
   *   value cannot be read or decoded (Keystore error, corrupted data; code review R-06).
   *   In all these cases the user is treated as logged out and simply logs in again,
   *   instead of the app hanging at start.
   */
  async getItem(key: string): Promise<string | null> {
    try {
      const count = await readChunkCount(key);
      if (count === 0) return null;

      const chunks: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const chunk = await SecureStore.getItemAsync(chunkKey(key, index));
        if (chunk === null) return null;
        chunks.push(chunk);
      }
      return decodeURIComponent(chunks.join(''));
    } catch {
      return null;
    }
  },

  /**
   * Stores a value as chunks, then removes chunks left over from a previous, longer value.
   *
   * Writing is not atomic (code review R-07): if the app is killed halfway, old and new
   * chunks can be mixed. Reading such a value fails to decode or yields an invalid
   * session, which Supabase discards, so the worst case is that the user logs in again.
   */
  async setItem(key: string, value: string): Promise<void> {
    const previousCount = await readChunkCount(key);
    const chunks = splitIntoChunks(value);

    for (let index = 0; index < chunks.length; index += 1) {
      await SecureStore.setItemAsync(chunkKey(key, index), chunks[index]);
    }
    await SecureStore.setItemAsync(countKey(key), String(chunks.length));
    await deleteChunks(key, chunks.length, previousCount);
  },

  /**
   * Removes a value and all of its chunks.
   */
  async removeItem(key: string): Promise<void> {
    const count = await readChunkCount(key);
    await deleteChunks(key, 0, count);
    await SecureStore.deleteItemAsync(countKey(key));
  },
};
