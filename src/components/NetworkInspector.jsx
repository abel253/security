import { useState } from 'react';
import { Eye, ShieldAlert, Copy, Check, Database } from 'lucide-react';
import { formatLongValue } from '../utils/crypto';

export default function NetworkInspector({ roomId, roomState, firebaseLive }) {
  const [copied, setCopied] = useState(false);

  const wireSnapshot = {
    path: `rooms/${roomId}`,
    transport: firebaseLive ? 'Firebase Realtime Database' : 'Local Demo Store (BroadcastChannel)',
    meta: {
      mode: roomState.meta?.mode,
      ...(roomState.meta?.mode !== 'ecdh'
        ? {
            p: formatLongValue(roomState.meta?.p, 36),
            g: roomState.meta?.g,
          }
        : { curve: 'P-256' }),
    },
    participants: {
      A: roomState.participants?.A
        ? { publicKey: formatLongValue(roomState.participants.A.publicKey, 40) }
        : null,
      B: roomState.participants?.B
        ? { publicKey: formatLongValue(roomState.participants.B.publicKey, 40) }
        : null,
    },
    messages: Object.values(roomState.messages || {}).map((m) => ({
      id: m.id,
      sender: m.sender,
      iv: m.iv,
      ciphertext: formatLongValue(m.ciphertext, 42),
      tampered: Boolean(m.tampered),
    })),
  };

  const jsonText = JSON.stringify(wireSnapshot, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(roomState, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/80 text-slate-100 shadow-xl shadow-black/30 backdrop-blur-xl">
      <div className="flex flex-col gap-3 border-b border-slate-800 bg-slate-950/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <Eye className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">
              Network &amp; &ldquo;What Firebase / Eavesdroppers See&rdquo; Inspector
            </h2>
            <p className="text-xs text-slate-400">
              Live JSON payload stored in the database — notice no private keys, shared secrets, or plaintext ever appear here.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 sm:self-auto"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied Raw JSON' : 'Copy Full JSON'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-3">
        {/* Live Wire JSON */}
        <div className="lg:col-span-2">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <Database className="h-3.5 w-3.5 text-amber-400" />
            Public Database State (<code className="font-mono text-amber-300">rooms/{roomId}</code>)
          </div>
          <pre className="max-h-72 overflow-auto rounded-xl border border-slate-800 bg-[#050914] p-4 font-mono text-xs leading-relaxed text-emerald-300">
            {jsonText}
          </pre>
        </div>

        {/* Attacker / Eve Analysis Box with 3D Avatar */}
        <div className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 to-slate-950/90 p-4">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="./images/eve-avatar.jpg"
                alt="Eavesdropper (Eve)"
                className="h-12 w-12 shrink-0 rounded-full border-2 border-amber-500/60 object-cover shadow-md shadow-amber-500/20"
              />
              <div>
                <div className="flex items-center gap-1.5 text-amber-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Why Eavesdropper (Eve) Fails
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400">Intercepting Firebase is useless</p>
              </div>
            </div>

            <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
              <li>
                <span className="font-semibold text-white">1. Discrete Log Hard Problem:</span> Eve sees{' '}
                <code className="font-mono text-amber-300">p, g, A, B</code>, but without private{' '}
                <code className="font-mono text-rose-300">a</code> or{' '}
                <code className="font-mono text-rose-300">b</code>, computing{' '}
                <code className="font-mono text-emerald-300">s = g^(ab) mod p</code> is infeasible for large primes or ECDH curves.
              </li>
              <li>
                <span className="font-semibold text-white">2. Zero-Knowledge Server:</span> Firebase only relays public keys, random 96-bit IVs, and AES-GCM ciphertext.
              </li>
              <li>
                <span className="font-semibold text-white">3. Tamper Detection:</span> If an attacker edits ciphertext in Firebase, AES-GCM&apos;s 128-bit authentication tag rejects it immediately.
              </li>
            </ul>
          </div>

          <div className="mt-4 rounded-lg border border-slate-800 bg-[#050914] px-3 py-2 text-[11px] text-slate-400">
            Hidden locally: <code className="font-mono text-rose-400">a, b, s, AES-256 Key, Plaintext</code>
          </div>
        </div>
      </div>
    </section>
  );
}
