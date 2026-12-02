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
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/80 shadow-xl shadow-black/30 backdrop-blur-xl">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-800/80 bg-slate-950/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30">
            <MessageSquareLock className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">
              Step 4: Encrypted Chat &amp; AES-GCM Tamper Test
            </h2>
            <p className="text-xs text-slate-400">
              Messages are encrypted in the browser with a random 96-bit IV before leaving for Firebase.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleWrongKey}
          className={`inline-flex items-center gap-1.5 self-start rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition sm:self-auto ${
            wrongKeyMode
              ? 'border-rose-400 bg-rose-600 text-white shadow-md shadow-rose-500/30'
              : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
          }`}
          title="Attempt decryption with an incorrect AES-256 key to demonstrate authentication failure"
        >
          <KeyRound className="h-3.5 w-3.5" />
          {wrongKeyMode ? 'Wrong Key Active (Restore Real Key)' : 'Simulate Wrong Key'}
        </button>
      </div>

      {/* Composers */}
      <div className="border-b border-slate-800/80 bg-slate-950/40 p-4 sm:p-5">
        {!readyToChat && (
          <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-200">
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
                className="w-full rounded-xl border border-indigo-500/40 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!userAKey || !draftA.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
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
                className="w-full rounded-xl border border-teal-500/40 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!userBKey || !draftB.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-teal-500/20 transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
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
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/40 py-8 text-center text-xs text-slate-400">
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
                    ? 'border-rose-500/50 bg-rose-950/20'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={isFromA ? './images/alice-avatar.jpg' : './images/bob-avatar.jpg'}
                      alt={`User ${msg.sender}`}
                      className="h-6 w-6 rounded-full border border-slate-700 object-cover"
                    />
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-xs font-bold text-white ${
                        isFromA ? 'bg-indigo-600' : 'bg-teal-600'
                      }`}
                    >
                      User {msg.sender} → User {msg.sender === 'A' ? 'B' : 'A'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                    {msg.tampered && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                        <AlertTriangle className="h-3 w-3" />
                        Ciphertext Tampered in Transit
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onTamperMessage(msg)}
                    disabled={msg.tampered}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {msg.tampered ? 'Tampered' : 'Simulate Tampering'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {/* Wire Payload (Ciphertext + IV) */}
                  <div className="rounded-xl border border-slate-800 bg-[#050914] p-3.5 text-xs text-slate-200">
                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-300">
                      <Lock className="h-3.5 w-3.5" />
                      Transmitted Over Network / Firebase
                    </div>
                    <div className="space-y-1.5 font-mono text-[11px]">
                      <div>
                        <span className="text-slate-500">IV (Hex): </span>
                        <span className="text-sky-300">{msg.ivHex}</span>
                      </div>
                      <div className="break-all">
                        <span className="text-slate-500">Ciphertext (Base64): </span>
                        <span className="text-emerald-300">{msg.ciphertext}</span>
                      </div>
                      <div className="break-all">
                        <span className="text-slate-500">Ciphertext (Hex): </span>
                        <span className="text-slate-300">{formatLongValue(msg.ciphertextHex, 58)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Recipient Decryption Output */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 text-xs">
                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-300">
                      <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                      Recipient (User {msg.sender === 'A' ? 'B' : 'A'}) Decryption Output
                    </div>

                    {!dec || dec.pending ? (
                      <p className="text-slate-400">
                        Waiting for User {msg.sender === 'A' ? 'B' : 'A'} to derive the shared AES-256 key...
                      </p>
                    ) : dec.ok ? (
                      <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2.5 text-sm font-semibold text-emerald-200">
                        {dec.plaintext}
                      </div>
                    ) : (
                      <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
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
