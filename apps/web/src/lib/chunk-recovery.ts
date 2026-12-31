export const CHUNK_RELOAD_STORAGE_KEY = 'ekhamari_chunk_reload_at';
export const CHUNK_RELOAD_COOLDOWN_MS = 10_000;

export function isChunkLoadErrorMessage(message: string): boolean {
  if (!message) return false;
  const normalized = message.toLowerCase();
  return (
    normalized.includes('chunkloaderror') ||
    normalized.includes('loading chunk') ||
    normalized.includes('loading css chunk') ||
    normalized.includes('failed to fetch dynamically imported module') ||
    normalized.includes('/_next/static/chunks/')
  );
}

export function shouldAttemptChunkReload(
  lastReloadTimestampRaw: string | null,
  nowMs: number,
  cooldownMs: number = CHUNK_RELOAD_COOLDOWN_MS
): boolean {
  if (!lastReloadTimestampRaw) return true;
  const parsed = Number(lastReloadTimestampRaw);
  if (!Number.isFinite(parsed) || parsed <= 0) return true;
  return nowMs - parsed >= cooldownMs;
}
