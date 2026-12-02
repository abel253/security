import { useState } from 'react';
import {
  CheckCircle2,
  Sliders,
  BookOpen,
  Cpu,
  Shield,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { DH_PRESETS, MODE_METADATA, formatLongValue } from '../utils/crypto';

const STEPS = [
  {
    number: 1,
    title: 'Agree on Public Parameters',
    subtitle: 'Public p, g (or ECDH P-256)',
  },
  {
    number: 2,
    title: 'Generate Private & Public Keys',
    subtitle: 'Private a, b stay local; A, B computed',
  },
  {
    number: 3,
    title: 'Exchange Keys & Derive Secret',
    subtitle: 'Both compute identical s = B^a = A^b mod p',
  },
  {
    number: 4,
    title: 'Derive AES-256 & Chat',
    subtitle: 'HKDF -> AES-GCM encrypt & decrypt',
  },
];

export default function WorkflowBanner({
  currentStep,
  completedSteps,
  mode,
  presetId,
  pValue,
  gValue,
  paramError,
  onSelectMode,
  onSelectPreset,
  onApplyCustomParams,
}) {
  const paramKey = `${pValue}:${gValue}`;
  const [draft, setDraft] = useState({ key: paramKey, p: pValue, g: gValue });
  const [showCompare, setShowCompare] = useState(false);

  const customP = draft.key === paramKey ? draft.p : pValue;
  const customG = draft.key === paramKey ? draft.g : gValue;

  const activeMeta = MODE_METADATA[mode] || MODE_METADATA.educational;

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    onApplyCustomParams(customP, customG);
  };

  return (
    <section className="space-y-4">
      {/* 4-Step Interactive Progress Banner */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-xl shadow-black/25 backdrop-blur-xl sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => {
            const isDone = completedSteps.includes(step.number);
            const isActive = currentStep === step.number;

            return (
              <div
                key={step.number}
                className={`flex items-start gap-3 rounded-xl border p-3.5 transition ${
                  isDone
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : isActive
                      ? 'border-indigo-400/50 bg-indigo-500/15 ring-1 ring-indigo-400/30'
                      : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isDone
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                      : isActive
                        ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                        : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="h-4 w-4" /> : step.number}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white sm:text-sm">
                    Step {step.number}: {step.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{step.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 1 Configuration Bar: Crypto Mode & Public Parameters */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-xl shadow-black/25 backdrop-blur-xl sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Mode Selector */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Sliders className="h-3.5 w-3.5 text-indigo-400" />
              Cryptographic Mode
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'educational', label: 'Educational DH (BigInt)', icon: BookOpen },
                { id: 'strong_dh', label: 'Strong DH (1536-bit)', icon: Shield },
                { id: 'ecdh', label: 'Web Crypto ECDH (P-256)', icon: Cpu },
              ].map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectMode(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-indigo-400 bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                        : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-600 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Public Parameters Controls */}
          {mode !== 'ecdh' ? (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  Preset Parameters
                </label>
                <select
                  value={presetId}
                  onChange={(e) => {
                    const selected = DH_PRESETS.find((p) => p.id === e.target.value);
                    if (selected) {
                      setDraft({ key: `${selected.p}:${selected.g}`, p: selected.p, g: selected.g });
                      onSelectPreset(selected);
                    }
                  }}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-100 outline-none focus:border-indigo-500"
                >
                  {DH_PRESETS.filter((preset) =>
                    mode === 'strong_dh' ? preset.mode === 'strong_dh' : preset.mode === 'educational'
                  ).map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                  {presetId === 'custom' && <option value="custom">Custom (p, g)</option>}
                </select>
              </div>

              {mode === 'educational' && (
                <form onSubmit={handleCustomSubmit} className="flex flex-wrap items-end gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Prime Modulus (p)
                    </label>
                    <input
                      type="text"
                      value={customP}
                      onChange={(e) => setDraft({ key: paramKey, p: e.target.value, g: customG })}
                      className="w-24 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Generator (g)
                    </label>
                    <input
                      type="text"
                      value={customG}
                      onChange={(e) => setDraft({ key: paramKey, p: customP, g: e.target.value })}
                      className="w-20 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
                  >
                    Apply p, g
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-xs text-indigo-200">
              <span className="font-semibold text-white">Public Curve:</span>{' '}
              <code className="font-mono font-bold text-indigo-300">NIST P-256 (secp256r1)</code> via{' '}
              <code className="font-mono text-teal-300">window.crypto.subtle</code>
            </div>
          )}
        </div>

        {/* Active Public Parameters Summary & Security Note */}
        <div className="mt-4 flex flex-col gap-2 border-t border-slate-800/80 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="font-bold text-white">{activeMeta.name}:</span>
            {mode !== 'ecdh' ? (
              <>
                <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-indigo-300">
                  p = {formatLongValue(pValue, 22)}
                </span>
                <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-teal-300">
                  g = {gValue}
                </span>
              </>
            ) : (
              <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-indigo-300">
                Curve = P-256 (256-bit)
              </span>
            )}
            <span className="text-slate-400">— {activeMeta.securityNote}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
          >
            Compare Modes
            {showCompare ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {paramError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            {paramError}
          </div>
        )}

        {showCompare && (
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3.5">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2 pr-4 font-semibold">Mode</th>
                  <th className="pb-2 pr-4 font-semibold">Math / API</th>
                  <th className="pb-2 pr-4 font-semibold">Public Key Size</th>
                  <th className="pb-2 font-semibold">Best Use</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                <tr>
                  <td className="py-2 pr-4 font-semibold text-white">Educational DH</td>
                  <td className="py-2 pr-4 font-mono text-indigo-300">BigInt g^a mod p</td>
                  <td className="py-2 pr-4">5–17 bits (tiny)</td>
                  <td className="py-2">Whiteboard &amp; classroom verification (not secure)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-semibold text-white">Strong Modular DH</td>
                  <td className="py-2 pr-4 font-mono text-indigo-300">RFC 3526 MODP (BigInt)</td>
                  <td className="py-2 pr-4">1536 bits (~192 bytes)</td>
                  <td className="py-2">Demonstrating real finite-field DH with 256-bit exponents</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-semibold text-white">ECDH (P-256)</td>
                  <td className="py-2 pr-4 font-mono text-teal-300">Web Crypto SubtleCrypto</td>
                  <td className="py-2 pr-4">65 bytes (uncompressed point)</td>
                  <td className="py-2">Modern TLS 1.3 / production key agreement (~128-bit security)</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
