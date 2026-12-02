import { useEffect, useState } from 'react';
import {
  Send,
  Lock,
  Unlock,
  AlertTriangle,
  ShieldAlert,
  MessageSquareLock,
  KeyRound,
} from 'lucide-react';
import { decryptAesGcm, deriveAesGcmKey, formatLongValue } from '../utils/crypto';

export default function EncryptedChat({
  viewMode,
  activeRole,
  userAKey,
  userBKey,
  messages,
  onSendMessage,
  onTamperMessage,
}) {
  const [draftA, setDraftA] = useState('');
  const [draftB, setDraftB] = useState('');
  const [wrongKeyMode, setWrongKeyMode] = useState(false);
  const [wrongKey, setWrongKey] = useState(null);
  const [decryptedMap, setDecryptedMap] = useState({});

  const readyToChat =
    viewMode === 'presenter'
      ? Boolean(userAKey && userBKey)
      : Boolean(activeRole === 'A' ? userAKey : userBKey);

  const handleToggleWrongKey = async () => {
    if (wrongKeyMode) {
      setWrongKeyMode(false);
      setWrongKey(null);
      return;
    }
    const fakeBytes = new Uint8Array(32).fill(0x42);
    const { aesKey } = await deriveAesGcmKey(fakeBytes, 'WRONG-ATTACKER-KEY');
    setWrongKey(aesKey);
    setWrongKeyMode(true);
  };

  // Decrypt every message using the recipient's AES-256-GCM key (or active tab's key in multi-tab mode)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = {};
      for (const msg of messages) {
        const recipientRole = msg.sender === 'A' ? 'B' : 'A';
        let keyToUse =
          viewMode === 'presenter'
            ? recipientRole === 'A'
              ? userAKey
              : userBKey
            : activeRole === 'A'
              ? userAKey
              : userBKey;

        if (wrongKeyMode && wrongKey) {
          keyToUse = wrongKey;
        }

        if (!keyToUse) {
          results[msg.id] = {
            pending: true,
            recipientRole,
          };
          continue;
        }

        const res = await decryptAesGcm(keyToUse, msg.iv, msg.ciphertext);
        results[msg.id] = {
          ...res,
          recipientRole,
        };
      }
      if (!cancelled) setDecryptedMap(results);
    })();
    return () => {
      cancelled = true;
    };
  }, [messages, viewMode, activeRole, userAKey, userBKey, wrongKeyMode, wrongKey]);

  const handleSubmit = async (sender, text, clearFn) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    await onSendMessage(sender, trimmed);
    clearFn('');
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white/95 shadow-lg shadow-blue-900/5 backdrop-blur-xl">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-blue-100 bg-gradient-to-r from-emerald-50/70 via-white to-blue-50/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-500/25">
            <MessageSquareLock className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Step 4: Encrypted Chat &amp; AES-GCM Tamper Test
            </h2>
            <p className="text-xs text-slate-600">
              Messages are encrypted in the browser with a random 96-bit IV before leaving for Firebase.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleWrongKey}
          className={`inline-flex items-center gap-1.5 self-start rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition sm:self-auto ${
            wrongKeyMode
              ? 'border-rose-500 bg-rose-600 text-white shadow-sm shadow-rose-500/25'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
          title="Attempt decryption with an incorrect AES-256 key to demonstrate authentication failure"
        >
          <KeyRound className="h-3.5 w-3.5" />
          {wrongKeyMode ? 'Wrong Key Active (Restore Real Key)' : 'Simulate Wrong Key'}
        </button>
      </div>

      {/* Composers */}
      <div className="border-b border-slate-100 bg-blue-50/35 p-4 sm:p-5">
        {!readyToChat && (
          <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
            Complete Steps 1–3 above (publish both public keys so both users derive their AES-256 key) before sending encrypted messages.
          </div>
        )}

        <div
          className={`grid grid-cols-1 gap-3 ${
            viewMode === 'presenter' ? 'md:grid-cols-2' : ''
          }`}
        >
          {(viewMode === 'presenter' || activeRole === 'A') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit('A', draftA, setDraftA);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                disabled={!userAKey}
                value={draftA}
                onChange={(e) => setDraftA(e.target.value)}
                placeholder="Type a secret message as User A (Alice)..."
                className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 disabled:bg-slate-100"
              />
              <button
                type="submit"
                disabled={!userAKey || !draftA.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Encrypt &amp; Send
              </button>
            </form>
          )}

          {(viewMode === 'presenter' || activeRole === 'B') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit('B', draftB, setDraftB);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                disabled={!userBKey}
                value={draftB}
                onChange={(e) => setDraftB(e.target.value)}
                placeholder="Type a secret message as User B (Bob)..."
                className="w-full rounded-xl border border-teal-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-500 disabled:bg-slate-100"
              />
              <button
                type="submit"
                disabled={!userBKey || !draftB.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-teal-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Encrypt &amp; Send
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Message Transformation & Decryption Feed */}
      <div className="space-y-3 p-4 sm:p-5">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-blue-200 bg-blue-50/30 py-8 text-center text-xs text-slate-500">
            No encrypted messages yet. Send a message above to inspect its IV, ciphertext, and live AES-GCM decryption.
          </div>
        ) : (
          messages.map((msg) => {
            const dec = decryptedMap[msg.id];
            const isFromA = msg.sender === 'A';

            return (
              <div
                key={msg.id}
                className={`rounded-xl border p-4 transition ${
                  msg.tampered || (dec && !dec.pending && !dec.ok)
                    ? 'border-rose-300 bg-rose-50/70'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={isFromA ? './images/alice-avatar.jpg' : './images/bob-avatar.jpg'}
                      alt={`User ${msg.sender}`}
                      className="h-6 w-6 rounded-full border border-slate-300 object-cover"
                    />
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-xs font-bold text-white ${
                        isFromA ? 'bg-indigo-600' : 'bg-teal-600'
                      }`}
                    >
                      User {msg.sender} → User {msg.sender === 'A' ? 'B' : 'A'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                    {msg.tampered && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                        <AlertTriangle className="h-3 w-3" />
                        Ciphertext Tampered in Transit
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onTamperMessage(msg)}
                    disabled={msg.tampered}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {msg.tampered ? 'Tampered' : 'Simulate Tampering'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {/* Wire Payload (Ciphertext + IV) */}
                  <div className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-slate-900 to-blue-950 p-3.5 text-xs text-slate-100 shadow-xs">
                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-300">
                      <Lock className="h-3.5 w-3.5" />
                      Transmitted Over Network / Firebase
                    </div>
                    <div className="space-y-1.5 font-mono text-[11px]">
                      <div>
                        <span className="text-slate-400">IV (Hex): </span>
                        <span className="text-sky-300">{msg.ivHex}</span>
                      </div>
                      <div className="break-all">
                        <span className="text-slate-400">Ciphertext (Base64): </span>
                        <span className="text-emerald-300">{msg.ciphertext}</span>
                      </div>
                      <div className="break-all">
                        <span className="text-slate-400">Ciphertext (Hex): </span>
                        <span className="text-slate-300">{formatLongValue(msg.ciphertextHex, 58)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Recipient Decryption Output */}
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-700">
                      <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                      Recipient (User {msg.sender === 'A' ? 'B' : 'A'}) Decryption Output
                    </div>

                    {!dec || dec.pending ? (
                      <p className="text-slate-500">
                        Waiting for User {msg.sender === 'A' ? 'B' : 'A'} to derive the shared AES-256 key...
                      </p>
                    ) : dec.ok ? (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-950">
                        {dec.plaintext}
                      </div>
                    ) : (
                      <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        <span>{dec.error}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
