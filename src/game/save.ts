// Settings and small bits of progress, kept in this browser only (localStorage). No React.
// This is the only file that writes anything down: never a picture, a sound or a name.

const PREFIX = 'mueve-el-sol.';

export interface Settings {
  sound: boolean;
  upper: boolean; // every text in capitals, the first letters children learn
}

export const DEFAULT_SETTINGS: Settings = { sound: true, upper: false };

type KV = Pick<Storage, 'getItem' | 'setItem'>;

/** Private windows may refuse storage: then things last until the page closes. */
const memory = new Map<string, string>();
const memoryStore: KV = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };

function kv(): KV {
  try {
    const s = globalThis.localStorage;
    s.setItem(PREFIX + 'test', '1');
    return s;
  } catch {
    return memoryStore;
  }
}

export function loadValue(key: string): unknown {
  try {
    return JSON.parse(kv().getItem(PREFIX + key) ?? 'null');
  } catch {
    return null;
  }
}

export function saveValue(key: string, value: string | number | boolean | Settings) {
  try {
    kv().setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage full or blocked: the game goes on without saving
  }
}

export function loadSettings(): Settings {
  const raw = loadValue('ajustes.v1');
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const bool = (k: keyof Settings) => (typeof s[k] === 'boolean' ? (s[k] as boolean) : DEFAULT_SETTINGS[k]);
  return { sound: bool('sound'), upper: bool('upper') };
}

export const saveSettings = (s: Settings) => saveValue('ajustes.v1', s);
