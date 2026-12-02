import { initializeApp, getApps } from 'firebase/app';
import {
  getDatabase,
  ref,
  onValue,
  set,
  update,
  push,
} from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function hasValidValue(val) {
  return (
    typeof val === 'string' &&
    val.trim().length > 0 &&
    !val.includes('YOUR_') &&
    !val.includes('your-')
  );
}

export function isFirebaseConfigured() {
  return (
    hasValidValue(firebaseConfig.apiKey) &&
    hasValidValue(firebaseConfig.databaseURL) &&
    hasValidValue(firebaseConfig.projectId)
  );
}

let dbInstance = null;

function getFirebaseDb() {
  if (!isFirebaseConfigured()) return null;
  if (!dbInstance) {
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    dbInstance = getDatabase(app);
  }
  return dbInstance;
}

export function createDefaultRoomState(overrides = {}) {
  return {
    meta: {
      mode: 'educational',
      presetId: 'classic-23',
      p: '23',
      g: '5',
      updatedAt: Date.now(),
      ...overrides,
    },
    participants: {
      A: null,
      B: null,
    },
    messages: {},
  };
}

// --- Local Demo Mode Store (in-memory + BroadcastChannel + localStorage sync) ---

const localRooms = new Map();
const localListeners = new Map();
const LOCAL_STORAGE_PREFIX = 'dh-lab-room:';

function sanitizeRoomId(roomId) {
  return String(roomId || 'demo-room')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 48) || 'demo-room';
}

function readLocalRoom(roomId) {
  const id = sanitizeRoomId(roomId);
  if (localRooms.has(id)) {
    return localRooms.get(id);
  }
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_PREFIX + id);
    if (saved) {
      const parsed = JSON.parse(saved);
      localRooms.set(id, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage quota / private mode issues
  }
  const initial = createDefaultRoomState();
  localRooms.set(id, initial);
  return initial;
}

function writeLocalRoom(roomId, nextState, broadcast = true) {
  const id = sanitizeRoomId(roomId);
  const cloned = structuredClone(nextState);
  localRooms.set(id, cloned);
  try {
    localStorage.setItem(LOCAL_STORAGE_PREFIX + id, JSON.stringify(cloned));
  } catch {
    // Ignore storage issues
  }

  const listeners = localListeners.get(id);
  if (listeners) {
    for (const cb of listeners) {
      cb(cloned);
    }
  }

  if (broadcast && typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel(`dh-lab-channel-${id}`);
    ch.postMessage({ type: 'ROOM_SYNC', state: cloned });
    ch.close();
  }
}

function subscribeLocalRoom(roomId, onUpdate) {
  const id = sanitizeRoomId(roomId);
  if (!localListeners.has(id)) {
    localListeners.set(id, new Set());
  }
  localListeners.get(id).add(onUpdate);
  onUpdate(readLocalRoom(id));

  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(`dh-lab-channel-${id}`);
    channel.onmessage = (event) => {
      if (event.data?.type === 'ROOM_SYNC' && event.data.state) {
        localRooms.set(id, event.data.state);
        const listeners = localListeners.get(id);
        if (listeners) {
          for (const cb of listeners) cb(event.data.state);
        }
      }
    };
  }

  const onStorage = (event) => {
    if (event.key === LOCAL_STORAGE_PREFIX + id && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        localRooms.set(id, parsed);
        onUpdate(parsed);
      } catch {
        // Ignore invalid JSON
      }
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    localListeners.get(id)?.delete(onUpdate);
    channel?.close();
    window.removeEventListener('storage', onStorage);
  };
}

// --- Unified Room API (Firebase Realtime DB with Local Demo Fallback) ---

export function subscribeToRoom(roomId, onUpdate, onError) {
  const id = sanitizeRoomId(roomId);
  const db = getFirebaseDb();

  if (!db) {
    return subscribeLocalRoom(id, onUpdate);
  }

  const roomRef = ref(db, `rooms/${id}`);
  const unsubscribe = onValue(
    roomRef,
    (snapshot) => {
      const val = snapshot.val();
      if (!val) {
        const initial = createDefaultRoomState();
        set(roomRef, initial).catch((err) => onError?.(err));
        onUpdate(initial);
        return;
      }
      onUpdate({
        meta: val.meta || createDefaultRoomState().meta,
        participants: {
          A: val.participants?.A || null,
          B: val.participants?.B || null,
        },
        messages: val.messages || {},
      });
    },
    (err) => {
      onError?.(err);
    }
  );

  return unsubscribe;
}

export async function updateRoomMeta(roomId, metaPatch) {
  const id = sanitizeRoomId(roomId);
  const db = getFirebaseDb();
  const patch = { ...metaPatch, updatedAt: Date.now() };

  if (!db) {
    const current = readLocalRoom(id);
    writeLocalRoom(id, {
      ...current,
      meta: { ...current.meta, ...patch },
    });
    return;
  }

  await update(ref(db, `rooms/${id}/meta`), patch);
}

export async function publishPublicKey(roomId, role, publicKey) {
  const id = sanitizeRoomId(roomId);
  const db = getFirebaseDb();
  const payload = {
    publicKey,
    publishedAt: Date.now(),
  };

  if (!db) {
    const current = readLocalRoom(id);
    writeLocalRoom(id, {
      ...current,
      participants: {
        ...current.participants,
        [role]: payload,
      },
    });
    return;
  }

  await set(ref(db, `rooms/${id}/participants/${role}`), payload);
}

export async function clearParticipantsAndMessages(roomId) {
  const id = sanitizeRoomId(roomId);
  const db = getFirebaseDb();

  if (!db) {
    const current = readLocalRoom(id);
    writeLocalRoom(id, {
      ...current,
      participants: { A: null, B: null },
      messages: {},
    });
    return;
  }

  await update(ref(db, `rooms/${id}`), {
    participants: { A: null, B: null },
    messages: {},
  });
}

export async function sendEncryptedMessage(roomId, messagePayload) {
  const id = sanitizeRoomId(roomId);
  const db = getFirebaseDb();
  const timestamp = Date.now();

  if (!db) {
    const current = readLocalRoom(id);
    const msgId = `msg_${timestamp}_${Math.random().toString(36).slice(2, 7)}`;
    const record = { ...messagePayload, id: msgId, tampered: false, timestamp };
    writeLocalRoom(id, {
      ...current,
      messages: {
        ...(current.messages || {}),
        [msgId]: record,
      },
    });
    return record;
  }

  const messagesRef = ref(db, `rooms/${id}/messages`);
  const newMsgRef = push(messagesRef);
  const record = {
    ...messagePayload,
    id: newMsgRef.key,
    tampered: false,
    timestamp,
  };
  await set(newMsgRef, record);
  return record;
}

export async function tamperMessageInRoom(roomId, messageId, tamperedBase64, tamperedHex) {
  const id = sanitizeRoomId(roomId);
  const db = getFirebaseDb();

  if (!db) {
    const current = readLocalRoom(id);
    const target = current.messages?.[messageId];
    if (!target) return;
    writeLocalRoom(id, {
      ...current,
      messages: {
        ...current.messages,
        [messageId]: {
          ...target,
          ciphertext: tamperedBase64,
          ciphertextHex: tamperedHex,
          tampered: true,
        },
      },
    });
    return;
  }

  await update(ref(db, `rooms/${id}/messages/${messageId}`), {
    ciphertext: tamperedBase64,
    ciphertextHex: tamperedHex,
    tampered: true,
  });
}

export async function resetRoom(roomId, metaOverrides = {}) {
  const id = sanitizeRoomId(roomId);
  const db = getFirebaseDb();
  const nextState = createDefaultRoomState(metaOverrides);

  if (!db) {
    writeLocalRoom(id, nextState);
    return;
  }

  await set(ref(db, `rooms/${id}`), nextState);
}
