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
    <section className="overflow-hidden rounded-3xl border border-blue-200/80 bg-white/90 shadow-xl shadow-blue-900/10 backdrop-blur-xl">
      {/* Hero Banner with Custom 3D Illustration + Royal Blue Security Overlay */}
      <div className="relative overflow-hidden border-b border-blue-100 bg-gradient-to-r from-blue-900 via-indigo-800 to-teal-800">
        <img
          src="./images/dh-hero.jpg"
          alt="Diffie-Hellman cryptographic key exchange visual"
          className="h-44 w-full object-cover object-center opacity-50 mix-blend-lighten sm:h-52"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950/85 via-indigo-900/60 to-teal-900/75" />

        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:flex-row sm:items-end sm:p-7">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/35 bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-100 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Zero-Knowledge Key Exchange Visualizer
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Establish a Shared Secret Over an Untrusted Network
            </h2>
            <p className="text-xs leading-relaxed text-blue-100 sm:text-sm">
              Alice and Bob exchange only public values over Firebase while keeping private exponents local — deriving an identical <span className="font-semibold text-emerald-300">AES-256-GCM</span> session key that eavesdropper Eve cannot compute.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-0">
            {viewMode === 'presenter' && (
              <button
                type="button"
                onClick={onRunTextbookDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-blue-950/30 transition hover:brightness-110 active:scale-[0.99]"
              >
                <Sparkles className="h-4 w-4" />
                Run Textbook Demo (p=23, g=5)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Switcher: Live Protocol Bridge vs Paint Mixing Analogy */}
      <div className="cyber-grid bg-gradient-to-br from-blue-50/75 via-white/95 to-teal-50/75 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-blue-100 bg-white/90 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setTab('live')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'live'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Color-Mixing Analogy
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold shadow-2xs ${
                keysMatchVerified
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  keysMatchVerified ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {keysMatchVerified ? 'Encrypted AES-256 Tunnel Active' : 'Awaiting Key Exchange Completion'}
            </span>
          </div>
        </div>

        {tab === 'live' ? (
          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-11">
            {/* Alice Node */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-indigo-200 bg-white/95 p-3.5 shadow-sm shadow-indigo-900/5 lg:col-span-3">
              <img
                src="./images/alice-avatar.jpg"
                alt="User A (Alice)"
                className="h-14 w-14 shrink-0 rounded-full border-2 border-indigo-500 object-cover shadow-md shadow-indigo-500/20"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">User A (Alice)</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                  <Lock className="h-3 w-3 shrink-0" />
                  Private <code className="font-mono font-bold">a</code> stays local
                </p>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-indigo-700">
                  Public A: {pubA ? formatLongValue(pubA, 14) : 'Not sent'}
                </p>
              </div>
            </div>

            {/* Channel A -> Cloud */}
            <div className="hidden flex-col items-center justify-center lg:col-span-1 lg:flex">
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                <div
                  className={`h-full w-1/3 rounded-full ${
                    pubA ? 'animate-packet bg-indigo-500' : 'bg-indigo-200'
                  }`}
                />
              </div>
              <span className="mt-1.5 font-mono text-[10px] font-bold text-indigo-700">
                A →
              </span>
            </div>

            {/* Center Untrusted Firebase & Eve */}
            <div className="relative flex flex-col items-center rounded-2xl border border-amber-200 bg-white/95 p-3.5 text-center shadow-sm shadow-amber-900/5 lg:col-span-3">
              <div className="flex items-center gap-3">
                <img
                  src="./images/eve-avatar.jpg"
                  alt="Eavesdropper (Eve)"
                  className="h-12 w-12 rounded-full border-2 border-amber-500 object-cover shadow-md shadow-amber-500/20"
                />
                <div className="text-left">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Public Channel / Eve
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Sees only{' '}
                    <code className="font-mono font-semibold text-amber-700">
                      {mode === 'ecdh' ? 'ECDH P-256' : `p=${formatLongValue(pValue, 8)}, g=${gValue}`}
                    </code>
                    , <code className="font-mono font-semibold text-indigo-700">A</code>,{' '}
                    <code className="font-mono font-semibold text-teal-700">B</code>
                  </p>
                </div>
              </div>

              <div
                className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                  keysMatchVerified
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {keysMatchVerified ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Eve Blocked — Ciphertext Only
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    Listening on Untrusted Network
                  </>
                )}
              </div>
            </div>

            {/* Channel Cloud <- B */}
            <div className="hidden flex-col items-center justify-center lg:col-span-1 lg:flex">
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-teal-100">
                <div
                  className={`h-full w-1/3 rounded-full ${
                    pubB ? 'animate-packet bg-teal-500' : 'bg-teal-200'
                  }`}
                />
              </div>
              <span className="mt-1.5 font-mono text-[10px] font-bold text-teal-700">
                ← B
              </span>
            </div>

            {/* Bob Node */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-teal-200 bg-white/95 p-3.5 shadow-sm shadow-teal-900/5 lg:col-span-3">
              <img
                src="./images/bob-avatar.jpg"
                alt="User B (Bob)"
                className="h-14 w-14 shrink-0 rounded-full border-2 border-teal-500 object-cover shadow-md shadow-teal-500/20"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">User B (Bob)</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                  <Lock className="h-3 w-3 shrink-0" />
                  Private <code className="font-mono font-bold">b</code> stays local
                </p>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-teal-700">
                  Public B: {pubB ? formatLongValue(pubB, 14) : 'Not sent'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Paint Mixing Analogy */
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-blue-100 bg-white/90 p-4 shadow-xs sm:grid-cols-3">
            <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
              <p className="text-xs font-bold text-indigo-800">1. Alice&apos;s Secret Mix</p>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <span className="h-6 w-6 rounded-full bg-amber-400 shadow-xs ring-2 ring-white" title="Public Base (p, g)" />
                <span>+</span>
                <span className="h-6 w-6 rounded-full bg-rose-500 shadow-xs ring-2 ring-white" title="Alice Secret (a)" />
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="h-7 w-7 rounded-full bg-orange-500 shadow-sm ring-2 ring-white" title="Public Mix A" />
              </div>
              <p className="text-[11px] text-slate-600">
                Public Yellow + Secret Red = <strong className="text-orange-700">Public Orange (A)</strong>. Eve cannot un-mix it!
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
              <p className="text-xs font-bold text-teal-800">2. Bob&apos;s Secret Mix</p>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <span className="h-6 w-6 rounded-full bg-amber-400 shadow-xs ring-2 ring-white" title="Public Base (p, g)" />
                <span>+</span>
                <span className="h-6 w-6 rounded-full bg-sky-500 shadow-xs ring-2 ring-white" title="Bob Secret (b)" />
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="h-7 w-7 rounded-full bg-emerald-500 shadow-sm ring-2 ring-white" title="Public Mix B" />
              </div>
              <p className="text-[11px] text-slate-600">
                Public Yellow + Secret Blue = <strong className="text-emerald-700">Public Green (B)</strong>. Exchanged openly.
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <p className="text-xs font-bold text-emerald-800">3. Identical Final Secret</p>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <span className="h-6 w-6 rounded-full bg-emerald-500 shadow-xs ring-2 ring-white" />
                <span>+</span>
                <span className="h-6 w-6 rounded-full bg-rose-500 shadow-xs ring-2 ring-white" />
                <span>=</span>
                <span className="h-7 w-7 rounded-full bg-amber-800 shadow-sm ring-2 ring-emerald-400" title="Shared Secret (s)" />
              </div>
              <p className="text-[11px] text-slate-600">
                Both add their secret color to the peer&apos;s mix to produce the <strong className="text-emerald-800">same secret color (s)</strong>!
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
