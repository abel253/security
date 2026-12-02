import { useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Lock,
  Palette,
  Network,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { formatLongValue } from '../utils/crypto';

export default function ProtocolVisualizer({
  mode,
  pValue,
  gValue,
  pubA,
  pubB,
  keysMatchVerified,
  viewMode,
  onRunTextbookDemo,
}) {
  const [tab, setTab] = useState('live');

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/75 shadow-2xl shadow-black/40 backdrop-blur-xl">
      {/* Hero Banner with Custom 3D Illustration */}
      <div className="relative overflow-hidden border-b border-slate-800/90">
        <img
          src="./images/dh-hero.jpg"
          alt="Diffie-Hellman cryptographic key exchange visual"
          className="h-44 w-full object-cover object-center opacity-55 sm:h-52"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060B18]/95 via-[#060B18]/75 to-[#060B18]/90" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />

        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:flex-row sm:items-end sm:p-7">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-200 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Zero-Knowledge Key Exchange Visualizer
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Establish a Shared Secret Over an Untrusted Network
            </h2>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              Alice and Bob exchange only public values over Firebase while keeping private exponents local — deriving an identical <span className="font-semibold text-emerald-300">AES-256-GCM</span> session key that eavesdropper Eve cannot compute.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-0">
            {viewMode === 'presenter' && (
              <button
                type="button"
                onClick={onRunTextbookDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-teal-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 active:scale-[0.99]"
              >
                <Sparkles className="h-4 w-4" />
                Run Textbook Demo (p=23, g=5)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Switcher: Live Protocol Bridge vs Paint Mixing Analogy */}
      <div className="cyber-grid p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-700/80 bg-slate-950/80 p-1">
            <button
              type="button"
              onClick={() => setTab('live')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'live'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              Live Protocol Diagram
            </button>
            <button
              type="button"
              onClick={() => setTab('paint')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'paint'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Color-Mixing Analogy
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold ${
                keysMatchVerified
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  keysMatchVerified ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {keysMatchVerified ? 'Encrypted AES-256 Tunnel Active' : 'Awaiting Key Exchange Completion'}
            </span>
          </div>
        </div>

        {tab === 'live' ? (
          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-11">
            {/* Alice Node */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-3.5 lg:col-span-3">
              <img
                src="./images/alice-avatar.jpg"
                alt="User A (Alice)"
                className="h-14 w-14 shrink-0 rounded-full border-2 border-indigo-400/70 object-cover shadow-md shadow-indigo-500/20"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">User A (Alice)</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-rose-300">
                  <Lock className="h-3 w-3 shrink-0" />
                  Private <code className="font-mono font-bold">a</code> stays local
                </p>
                <p className="mt-1 truncate font-mono text-xs text-indigo-300">
                  Public A: {pubA ? formatLongValue(pubA, 14) : 'Not sent'}
                </p>
              </div>
            </div>

            {/* Channel A -> Cloud */}
            <div className="hidden flex-col items-center justify-center lg:col-span-1 lg:flex">
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full w-1/3 rounded-full ${
                    pubA ? 'animate-packet bg-indigo-400' : 'bg-slate-700'
                  }`}
                />
              </div>
              <span className="mt-1.5 font-mono text-[10px] font-semibold text-indigo-300">
                A →
              </span>
            </div>

            {/* Center Untrusted Firebase & Eve */}
            <div className="relative flex flex-col items-center rounded-2xl border border-amber-500/35 bg-slate-950/90 p-3.5 text-center lg:col-span-3">
              <div className="flex items-center gap-3">
                <img
                  src="./images/eve-avatar.jpg"
                  alt="Eavesdropper (Eve)"
                  className="h-12 w-12 rounded-full border-2 border-amber-500/60 object-cover shadow-md shadow-amber-500/20"
                />
                <div className="text-left">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Public Channel / Eve
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Sees only{' '}
                    <code className="font-mono text-amber-200">
                      {mode === 'ecdh' ? 'ECDH P-256' : `p=${formatLongValue(pValue, 8)}, g=${gValue}`}
                    </code>
                    , <code className="font-mono text-indigo-300">A</code>,{' '}
                    <code className="font-mono text-teal-300">B</code>
                  </p>
                </div>
              </div>

              <div
                className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                  keysMatchVerified
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {keysMatchVerified ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    Eve Blocked — Ciphertext Only
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                    Listening on Untrusted Network
                  </>
                )}
              </div>
            </div>

            {/* Channel Cloud <- B */}
            <div className="hidden flex-col items-center justify-center lg:col-span-1 lg:flex">
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full w-1/3 rounded-full ${
                    pubB ? 'animate-packet bg-teal-400' : 'bg-slate-700'
                  }`}
                />
              </div>
              <span className="mt-1.5 font-mono text-[10px] font-semibold text-teal-300">
                ← B
              </span>
            </div>

            {/* Bob Node */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-teal-500/35 bg-slate-950/80 p-3.5 lg:col-span-3">
              <img
                src="./images/bob-avatar.jpg"
                alt="User B (Bob)"
                className="h-14 w-14 shrink-0 rounded-full border-2 border-teal-400/70 object-cover shadow-md shadow-teal-500/20"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">User B (Bob)</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-rose-300">
                  <Lock className="h-3 w-3 shrink-0" />
                  Private <code className="font-mono font-bold">b</code> stays local
                </p>
                <p className="mt-1 truncate font-mono text-xs text-teal-300">
                  Public B: {pubB ? formatLongValue(pubB, 14) : 'Not sent'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Paint Mixing Analogy */
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 sm:grid-cols-3">
            <div className="space-y-2 rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-3.5">
              <p className="text-xs font-bold text-indigo-300">1. Alice&apos;s Secret Mix</p>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="h-6 w-6 rounded-full bg-amber-400 ring-2 ring-white/20" title="Public Base (p, g)" />
                <span>+</span>
                <span className="h-6 w-6 rounded-full bg-rose-500 ring-2 ring-white/20" title="Alice Secret (a)" />
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                <span className="h-7 w-7 rounded-full bg-orange-500 ring-2 ring-indigo-300/60" title="Public Mix A" />
              </div>
              <p className="text-[11px] text-slate-400">
                Public Yellow + Secret Red = <strong className="text-orange-300">Public Orange (A)</strong>. Eve cannot un-mix it!
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-teal-500/30 bg-teal-950/20 p-3.5">
              <p className="text-xs font-bold text-teal-300">2. Bob&apos;s Secret Mix</p>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="h-6 w-6 rounded-full bg-amber-400 ring-2 ring-white/20" title="Public Base (p, g)" />
                <span>+</span>
                <span className="h-6 w-6 rounded-full bg-sky-500 ring-2 ring-white/20" title="Bob Secret (b)" />
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                <span className="h-7 w-7 rounded-full bg-emerald-500 ring-2 ring-teal-300/60" title="Public Mix B" />
              </div>
              <p className="text-[11px] text-slate-400">
                Public Yellow + Secret Blue = <strong className="text-emerald-300">Public Green (B)</strong>. Exchanged openly.
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
              <p className="text-xs font-bold text-emerald-300">3. Identical Final Secret</p>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="h-6 w-6 rounded-full bg-emerald-500 ring-2 ring-white/20" />
                <span>+</span>
                <span className="h-6 w-6 rounded-full bg-rose-500 ring-2 ring-white/20" />
                <span>=</span>
                <span className="h-7 w-7 rounded-full bg-amber-900 ring-2 ring-emerald-400" title="Shared Secret (s)" />
              </div>
              <p className="text-[11px] text-slate-400">
                Both add their secret color to the peer&apos;s mix to produce the <strong className="text-emerald-300">same secret color (s)</strong>!
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
