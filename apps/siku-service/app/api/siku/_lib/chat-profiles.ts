import { getPool } from './db';

export interface SettingsDb {
  query(
    queryText: string,
    values?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

export interface ChatProfileData {
  id: string;
  name: string;
  system_prompt: string;
  enabled_skills: string[];
  updatedAt: string | null;
}

const CACHE_TTL_MS = 10_000;

interface ProfilesCache {
  profiles: Record<string, ChatProfileData>;
  expiresAt: number;
}

let cache: ProfilesCache | null = null;

export function __resetProfilesCacheForTests(): void {
  cache = null;
}

export async function getChatProfiles(
  pool: SettingsDb | null = getPool(),
): Promise<Record<string, ChatProfileData>> {
  if (!pool) return {}; // Fail-open (or return defaults if possible, handled by caller)
  const now = Date.now();
  if (cache && cache.expiresAt > now) return cache.profiles;

  try {
    const result = await pool.query(
      'SELECT id, name, system_prompt, enabled_skills, updated_at FROM siku_chat_profiles',
    );
    const profiles: Record<string, ChatProfileData> = {};
    for (const row of result.rows) {
      const id = String(row.id);
      profiles[id] = {
        id,
        name: String(row.name),
        system_prompt: String(row.system_prompt),
        enabled_skills: Array.isArray(row.enabled_skills) ? (row.enabled_skills as string[]) : [],
        updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : null,
      };
    }
    cache = { profiles, expiresAt: now + CACHE_TTL_MS };
    return profiles;
  } catch (err) {
    console.error('[siku] getChatProfiles falló:', err instanceof Error ? err.message : err);
    return cache?.profiles || {}; // Devolver caché obsoleta si falla o vacío
  }
}

export async function getChatProfile(
  profileId: string,
  pool: SettingsDb | null = getPool(),
): Promise<ChatProfileData | null> {
  const profiles = await getChatProfiles(pool);
  return profiles[profileId] || null;
}

export async function upsertChatProfile(
  pool: SettingsDb,
  profile: {
    id: string;
    name: string;
    system_prompt: string;
    enabled_skills: string[];
  },
): Promise<void> {
  await pool.query(
    `INSERT INTO siku_chat_profiles (id, name, system_prompt, enabled_skills, updated_at)
     VALUES ($1, $2, $3, $4::jsonb, now())
     ON CONFLICT (id) DO UPDATE
       SET name = EXCLUDED.name,
           system_prompt = EXCLUDED.system_prompt,
           enabled_skills = EXCLUDED.enabled_skills,
           updated_at = now()`,
    [profile.id, profile.name, profile.system_prompt, JSON.stringify(profile.enabled_skills)],
  );
  cache = null; // Invalidate
}

export async function deleteChatProfile(pool: SettingsDb, profileId: string): Promise<void> {
  await pool.query('DELETE FROM siku_chat_profiles WHERE id = $1', [profileId]);
  cache = null; // Invalidate
}
