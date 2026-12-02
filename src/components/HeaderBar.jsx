import {
  ShieldCheck,
  Radio,
  HardDrive,
  Columns2,
  Users,
  RotateCcw,
  Copy,
  Check,
} from 'lucide-react';
import { useState } from 'react';

export default function HeaderBar({
  firebaseLive,
  viewMode,
  onViewModeChange,
  roomId,
  onRoomIdChange,
  activeRole,
  onActiveRoleChange,
  onResetRoom,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyRoomLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomId);
      url.searchParams.set('view', 'multi');
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-blue-100/90 bg-white/85 shadow-sm shadow-blue-900/5 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand & Connection Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/25">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="bg-gradient-to-r from-slate-900 via-blue-900 to-teal-800 bg-clip-text text-lg font-extrabold tracking-tight text-transparent sm:text-xl">
                Diffie–Hellman Secure Communication Lab
              </h1>
              {firebaseLive ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 shadow-xs">
                  <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-600" />
                  Firebase Live
                </span>
              ) : (
                <span
                  title="Running in local fallback mode (in-memory + BroadcastChannel). Add VITE_FIREBASE_* keys in .env for cross-device sync."
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  Local Demo Mode
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600">
              End-to-end key agreement (DH / ECDH) + HKDF-SHA256 + AES-256-GCM encrypted messaging
            </p>
          </div>
        </div>

        {/* Controls: View Mode Switcher, Room ID & Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-blue-100 bg-blue-50/70 p-1">
            <button
              type="button"
              onClick={() => onViewModeChange('presenter')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'presenter'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Side-by-Side Presenter
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('multi')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'multi'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Multi-Tab Room
            </button>
          </div>

          {viewMode === 'multi' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-2xs">
                <span className="mr-1.5 font-medium text-slate-500">Room:</span>
                <input
                  type="text"
                  value={roomId}
                  onChange={(e) => onRoomIdChange(e.target.value)}
                  placeholder="demo-room"
                  className="w-24 bg-transparent font-mono font-semibold text-slate-900 outline-none"
                />
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => onActiveRoleChange('A')}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    activeRole === 'A'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  User A
                </button>
                <button
                  type="button"
                  onClick={() => onActiveRoleChange('B')}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    activeRole === 'B'
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  User B
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyRoomLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                title="Copy URL to open in a second browser tab or device"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Share Link
                  </>
                )}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onResetRoom}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-blue-200 hover:bg-blue-50/60"
            title="Reset keys and messages in this room"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </header>
  );
}
