import { useState } from 'react';
import {
  Lock,
  KeyRound,
  Send,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  ArrowRightLeft,
} from 'lucide-react';
import { formatLongValue } from '../utils/crypto';

export default function UserPanel({
  role,
  label,
  mode,
  pValue,
  gValue,
  localState,
  publishedPublicKey,
  peerPublishedPublicKey,
  keysMatchVerified,
  onGenerateKey,
  onCustomPrivateKey,
  onPublishKey,
}) {
  const [showPrivate, setShowPrivate] = useState(mode === 'educational');

  const isA = role === 'A';
  const privSymbol = isA ? 'a' : 'b';
  const pubSymbol = isA ? 'A' : 'B';
  const peerPubSymbol = isA ? 'B' : 'A';
  const avatarSrc = isA ? './images/alice-avatar.jpg' : './images/bob-avatar.jpg';

  const theme = isA
    ? {
        border: 'border-indigo-500/35',
        glow: 'shadow-indigo-500/10',
        headerBg: 'bg-gradient-to-r from-indigo-950/80 via-slate-900/90 to-slate-900/80 border-indigo-500/25',
        avatarRing: 'border-indigo-400/80 shadow-indigo-500/30',
        btn: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/25',
        outlineBtn: 'border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/15',
        accentText: 'text-indigo-400',
        pubText: 'text-indigo-200',
      }
    : {
        border: 'border-teal-500/35',
        glow: 'shadow-teal-500/10',
        headerBg: 'bg-gradient-to-r from-teal-950/80 via-slate-900/90 to-slate-900/80 border-teal-500/25',
        avatarRing: 'border-teal-400/80 shadow-teal-500/30',
        btn: 'bg-teal-600 hover:bg-teal-500 text-white shadow-md shadow-teal-500/25',
        outlineBtn: 'border-teal-500/40 text-teal-300 hover:bg-teal-500/15',
        accentText: 'text-teal-400',
        pubText: 'text-teal-200',
      };

  const isPublishedAndCurrent =
    Boolean(localState.publicKey) && publishedPublicKey === localState.publicKey;

  const canShowShortFormula =
    mode === 'educational' && String(pValue).length <= 8 && String(localState.privatePreview || '').length <= 8;

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border bg-slate-900/80 shadow-xl backdrop-blur-xl transition ${theme.border} ${theme.glow}`}
    >
      {/* Card Header with 3D Avatar */}
      <div className={`flex items-center justify-between border-b px-4 py-3.5 ${theme.headerBg}`}>
        <div className="flex items-center gap-3">
          <img
            src={avatarSrc}
            alt={label}
            className={`h-11 w-11 shrink-0 rounded-full border-2 object-cover shadow-md ${theme.avatarRing}`}
          />
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">{label}</h2>
            <p className="text-xs text-slate-400">
              {isPublishedAndCurrent ? 'Public key published on Firebase' : 'Waiting to publish public key'}
            </p>
          </div>
        </div>

        {localState.fingerprint && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              keysMatchVerified
                ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300 shadow-sm shadow-emerald-500/20'
                : 'border-sky-500/40 bg-sky-500/15 text-sky-300'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {keysMatchVerified ? 'Keys Match!' : 'Key Derived'}
          </span>
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Private Key Section */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-100">
                Private Key (<code className="font-mono">{privSymbol}</code>)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                <Lock className="h-3 w-3" />
                Stays Local — Never Sent
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowPrivate((v) => !v)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                title={showPrivate ? 'Hide private key' : 'Reveal private key'}
              >
                {showPrivate ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={onGenerateKey}
                className={`inline-flex items-center gap-1.5 rounded-lg border bg-slate-900 px-2.5 py-1 text-xs font-semibold transition ${theme.outlineBtn}`}
              >
                <RefreshCw className="h-3 w-3" />
                Generate
              </button>
            </div>
          </div>

          {mode === 'educational' && showPrivate ? (
            <div className="flex items-center gap-2.5">
              <span className="shrink-0 whitespace-nowrap font-mono text-xs font-bold text-slate-400">
                {privSymbol} =
              </span>
              <input
                type="text"
                value={localState.privatePreview || ''}
                onChange={(e) => onCustomPrivateKey(e.target.value)}
                placeholder="e.g. 6"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs font-semibold text-white outline-none focus:border-indigo-500"
              />
            </div>
          ) : (
            <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 font-mono text-xs text-slate-200">
              {localState.privatePreview
                ? showPrivate
                  ? formatLongValue(localState.privatePreview, 44)
                  : '••••••••••••••••••••••••••••••••'
                : 'Click "Generate" to create private key'}
            </div>
          )}
        </div>

        {/* Public Key & Exchange Action */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <KeyRound className={`h-4 w-4 ${theme.accentText}`} />
              <span className="text-xs font-bold text-slate-100">
                Public Key (<code className="font-mono">{pubSymbol}</code>)
              </span>
            </div>

            <button
              type="button"
              disabled={!localState.publicKey || isPublishedAndCurrent}
              onClick={onPublishKey}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${theme.btn}`}
            >
              <Send className="h-3.5 w-3.5" />
              {isPublishedAndCurrent ? 'Published' : 'Publish / Exchange Key'}
            </button>
          </div>

          {canShowShortFormula && localState.publicKey && (
            <p className="mb-2 font-mono text-[11px] text-slate-400">
              {pubSymbol} = g^{privSymbol} mod p = {gValue}^{localState.privatePreview} mod {pValue} ={' '}
              <span className="font-bold text-white">{localState.publicKey}</span>
            </p>
          )}

          <div
            className={`break-all rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs ${theme.pubText}`}
          >
            {localState.publicKey
              ? mode === 'educational'
                ? localState.publicKey
                : formatLongValue(localState.publicKey, 52)
              : 'Not computed yet'}
          </div>
        </div>

        {/* Peer Key & Shared Secret Derivation */}
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-300">
              <ArrowRightLeft className="h-3.5 w-3.5 text-slate-400" />
              Received Peer Public Key ({peerPubSymbol})
            </span>
            <span className="font-mono font-bold text-white">
              {peerPublishedPublicKey ? formatLongValue(peerPublishedPublicKey, 20) : 'Waiting...'}
            </span>
          </div>

          <div className="border-t border-slate-800 pt-2.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">
                Shared Secret (<code className="font-mono">s</code>)
              </span>
              {canShowShortFormula && localState.sharedSecret && peerPublishedPublicKey && (
                <span className="font-mono text-[11px] text-slate-400">
                  s = {peerPublishedPublicKey}^{localState.privatePreview} mod {pValue}
                </span>
              )}
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-xs font-bold text-amber-300">
              {localState.sharedSecret
                ? formatLongValue(localState.sharedSecret, 44)
                : 'Awaiting both keys'}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Derived AES-256-GCM Fingerprint
              </span>
              <span className="text-[11px] text-slate-400">HKDF-SHA256</span>
            </div>
            <div
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold tracking-wider ${
                localState.fingerprint
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-slate-900 text-slate-500'
              }`}
            >
              {localState.fingerprint || 'Not derived yet'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
