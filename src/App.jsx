import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import HeaderBar from './components/HeaderBar';
import ProtocolVisualizer from './components/ProtocolVisualizer';
import WorkflowBanner from './components/WorkflowBanner';
import UserPanel from './components/UserPanel';
import NetworkInspector from './components/NetworkInspector';
import EncryptedChat from './components/EncryptedChat';
import {
  DH_PRESETS,
  computeBigIntPublicKey,
  computeBigIntSharedSecret,
  deriveAesFromBigIntSecret,
  deriveAesGcmKey,
  deriveEcdhSharedSecretBytes,
  encryptAesGcm,
  generateBigIntPrivateKey,
  generateEcdhKeyPair,
  tamperCiphertextBase64,
  validateDhParameters,
} from './utils/crypto';
import {
  clearParticipantsAndMessages,
  createDefaultRoomState,
  isFirebaseConfigured,
  publishPublicKey,
  resetRoom,
  sendEncryptedMessage,
  subscribeToRoom,
  tamperMessageInRoom,
  updateRoomMeta,
} from './services/firebase';

const EMPTY_LOCAL_USER = {
  paramTag: '',
  privateKeyObj: null,
  privatePreview: '',
  publicKey: '',
  sharedSecret: '',
  fingerprint: '',
  aesKey: null,
};

function getInitialUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') === 'multi' ? 'multi' : 'presenter';
  const room = params.get('room') || 'classroom-101';
  const role = params.get('role') === 'B' ? 'B' : 'A';
  return { view, room, role };
}

export default function App() {
  const initial = useMemo(() => getInitialUrlParams(), []);
  const firebaseLive = useMemo(() => isFirebaseConfigured(), []);

  const [viewMode, setViewMode] = useState(initial.view);
  const [roomId, setRoomId] = useState(initial.room);
  const [activeRole, setActiveRole] = useState(initial.role);

  const [roomState, setRoomState] = useState(() => createDefaultRoomState());
  const [syncError, setSyncError] = useState('');
  const [paramError, setParamError] = useState('');

  const [localA, setLocalA] = useState(EMPTY_LOCAL_USER);
  const [localB, setLocalB] = useState(EMPTY_LOCAL_USER);

  const mode = roomState.meta?.mode || 'educational';
  const presetId = roomState.meta?.presetId || 'classic-23';
  const pValue = roomState.meta?.p || '23';
  const gValue = roomState.meta?.g || '5';
  const currentParamTag = mode === 'ecdh' ? 'ecdh:P-256' : `${mode}:${pValue}:${gValue}`;

  // Subscribe to Firebase Realtime DB or Local Demo Store
  useEffect(() => {
    const unsub = subscribeToRoom(
      roomId,
      (nextState) => {
        setSyncError('');
        setRoomState(nextState);
      },
      (err) => {
        setSyncError(err?.message || 'Database connection error');
      }
    );
    return () => unsub?.();
  }, [roomId]);

  const effectiveLocalA = localA.paramTag === currentParamTag ? localA : EMPTY_LOCAL_USER;
  const effectiveLocalB = localB.paramTag === currentParamTag ? localB : EMPTY_LOCAL_USER;

  // Reactive shared-secret + AES-256-GCM derivation for a given user
  const deriveUserSecret = useCallback(
    async (publicKey, privatePreview, privateKeyObj, paramTag, peerPublicKey, setUserState) => {
      if (!publicKey || paramTag !== currentParamTag || !peerPublicKey) {
        setUserState((prev) =>
          prev.sharedSecret || prev.aesKey
            ? { ...prev, sharedSecret: '', fingerprint: '', aesKey: null }
            : prev
        );
        return;
      }

      try {
        if (mode === 'ecdh') {
          if (!privateKeyObj) return;
          const secretBytes = await deriveEcdhSharedSecretBytes(privateKeyObj, peerPublicKey);
          const { aesKey, fingerprint } = await deriveAesGcmKey(secretBytes, 'ECDH-P256-AES-256-GCM');
          const secretHex = Array.from(secretBytes, (b) => b.toString(16).padStart(2, '0')).join('');
          setUserState((prev) =>
            prev.fingerprint === fingerprint && prev.sharedSecret === secretHex
              ? prev
              : { ...prev, sharedSecret: secretHex, fingerprint, aesKey }
          );
        } else {
          if (!/^\d+$/.test(peerPublicKey) || !privatePreview) return;
          const secretStr = computeBigIntSharedSecret(peerPublicKey, privatePreview, pValue);
          const { aesKey, fingerprint } = await deriveAesFromBigIntSecret(secretStr, pValue, gValue);
          setUserState((prev) =>
            prev.fingerprint === fingerprint && prev.sharedSecret === secretStr
              ? prev
              : { ...prev, sharedSecret: secretStr, fingerprint, aesKey }
          );
        }
      } catch {
        // Ignore mismatched intermediate key formats while room resets
      }
    },
    [currentParamTag, mode, pValue, gValue]
  );

  const pubA = roomState.participants?.A?.publicKey || '';
  const pubB = roomState.participants?.B?.publicKey || '';

  useEffect(() => {
    deriveUserSecret(
      effectiveLocalA.publicKey,
      effectiveLocalA.privatePreview,
      effectiveLocalA.privateKeyObj,
      effectiveLocalA.paramTag,
      pubB,
      setLocalA
    );
  }, [
    effectiveLocalA.publicKey,
    effectiveLocalA.privatePreview,
    effectiveLocalA.privateKeyObj,
    effectiveLocalA.paramTag,
    pubB,
    deriveUserSecret,
  ]);

  useEffect(() => {
    deriveUserSecret(
      effectiveLocalB.publicKey,
      effectiveLocalB.privatePreview,
      effectiveLocalB.privateKeyObj,
      effectiveLocalB.paramTag,
      pubA,
      setLocalB
    );
  }, [
    effectiveLocalB.publicKey,
    effectiveLocalB.privatePreview,
    effectiveLocalB.privateKeyObj,
    effectiveLocalB.paramTag,
    pubA,
    deriveUserSecret,
  ]);

  // --- Key Generation & Publishing ---

  const generateKeyFor = async (role) => {
    const setter = role === 'A' ? setLocalA : setLocalB;
    if (mode === 'ecdh') {
      const pair = await generateEcdhKeyPair();
      setter({
        paramTag: currentParamTag,
        privateKeyObj: pair.privateKey,
        privatePreview: pair.privatePreview,
        publicKey: pair.publicKeyHex,
        sharedSecret: '',
        fingerprint: '',
        aesKey: null,
      });
      return;
    }

    const priv = generateBigIntPrivateKey(pValue, 256);
    const pub = computeBigIntPublicKey(gValue, priv, pValue);
    setter({
      paramTag: currentParamTag,
      privateKeyObj: null,
      privatePreview: priv,
      publicKey: pub,
      sharedSecret: '',
      fingerprint: '',
      aesKey: null,
    });
  };

  const handleCustomPrivateKey = (role, rawValue) => {
    const cleaned = rawValue.replace(/[^\d]/g, '');
    const setter = role === 'A' ? setLocalA : setLocalB;
    if (!cleaned || BigInt(cleaned) < 1n) {
      setter({
        ...EMPTY_LOCAL_USER,
        paramTag: currentParamTag,
        privatePreview: cleaned,
      });
      return;
    }

    const pub = computeBigIntPublicKey(gValue, cleaned, pValue);
    setter({
      paramTag: currentParamTag,
      privateKeyObj: null,
      privatePreview: cleaned,
      publicKey: pub,
      sharedSecret: '',
      fingerprint: '',
      aesKey: null,
    });
  };

  const handlePublishKey = async (role) => {
    const localUser = role === 'A' ? effectiveLocalA : effectiveLocalB;
    if (!localUser.publicKey) return;
    await publishPublicKey(roomId, role, localUser.publicKey);
  };

  const handleTextbookDemo = async () => {
    const classic = DH_PRESETS[0];
    setParamError('');
    await updateRoomMeta(roomId, {
      mode: 'educational',
      presetId: classic.id,
      p: classic.p,
      g: classic.g,
    });
    const pubKeyA = computeBigIntPublicKey(classic.g, '6', classic.p);
    const pubKeyB = computeBigIntPublicKey(classic.g, '15', classic.p);
    const tag = `educational:${classic.p}:${classic.g}`;

    setLocalA({
      paramTag: tag,
      privateKeyObj: null,
      privatePreview: '6',
      publicKey: pubKeyA,
      sharedSecret: '',
      fingerprint: '',
      aesKey: null,
    });
    setLocalB({
      paramTag: tag,
      privateKeyObj: null,
      privatePreview: '15',
      publicKey: pubKeyB,
      sharedSecret: '',
      fingerprint: '',
      aesKey: null,
    });

    await publishPublicKey(roomId, 'A', pubKeyA);
    await publishPublicKey(roomId, 'B', pubKeyB);
  };

  // --- Mode & Parameter Handlers ---

  const handleSelectMode = async (nextMode) => {
    setParamError('');
    setLocalA(EMPTY_LOCAL_USER);
    setLocalB(EMPTY_LOCAL_USER);
    await clearParticipantsAndMessages(roomId);

    if (nextMode === 'strong_dh') {
      const strong = DH_PRESETS.find((p) => p.mode === 'strong_dh');
      await updateRoomMeta(roomId, {
        mode: 'strong_dh',
        presetId: strong.id,
        p: strong.p,
        g: strong.g,
      });
    } else if (nextMode === 'educational') {
      const classic = DH_PRESETS[0];
      await updateRoomMeta(roomId, {
        mode: 'educational',
        presetId: classic.id,
        p: classic.p,
        g: classic.g,
      });
    } else {
      await updateRoomMeta(roomId, {
        mode: 'ecdh',
        presetId: 'ecdh-p256',
      });
    }
  };

  const handleSelectPreset = async (preset) => {
    setParamError('');
    setLocalA(EMPTY_LOCAL_USER);
    setLocalB(EMPTY_LOCAL_USER);
    await clearParticipantsAndMessages(roomId);
    await updateRoomMeta(roomId, {
      mode: preset.mode,
      presetId: preset.id,
      p: preset.p,
      g: preset.g,
    });
  };

  const handleApplyCustomParams = async (nextP, nextG) => {
    const check = validateDhParameters(nextP, nextG);
    if (!check.valid) {
      setParamError(check.error);
      return;
    }
    setParamError('');
    setLocalA(EMPTY_LOCAL_USER);
    setLocalB(EMPTY_LOCAL_USER);
    await clearParticipantsAndMessages(roomId);
    await updateRoomMeta(roomId, {
      mode: 'educational',
      presetId: 'custom',
      p: check.p,
      g: check.g,
    });
  };

  const handleResetRoom = async () => {
    setParamError('');
    setLocalA(EMPTY_LOCAL_USER);
    setLocalB(EMPTY_LOCAL_USER);
    await resetRoom(roomId, {
      mode,
      presetId,
      p: pValue,
      g: gValue,
    });
  };

  // --- Messaging & Tamper Handlers ---

  const messages = useMemo(() => {
    return Object.values(roomState.messages || {}).sort((a, b) => a.timestamp - b.timestamp);
  }, [roomState.messages]);

  const handleSendMessage = async (sender, plaintext) => {
    const senderKey = sender === 'A' ? effectiveLocalA.aesKey : effectiveLocalB.aesKey;
    if (!senderKey) return;
    const encrypted = await encryptAesGcm(senderKey, plaintext);
    await sendEncryptedMessage(roomId, {
      sender,
      iv: encrypted.ivBase64,
      ivHex: encrypted.ivHex,
      ciphertext: encrypted.ciphertextBase64,
      ciphertextHex: encrypted.ciphertextHex,
    });
  };

  const handleTamperMessage = async (msg) => {
    const tamperedB64 = tamperCiphertextBase64(msg.ciphertext);
    const bytes = Uint8Array.from(atob(tamperedB64), (c) => c.charCodeAt(0));
    const tamperedHex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    await tamperMessageInRoom(roomId, msg.id, tamperedB64, tamperedHex);
  };

  // --- Workflow Step Tracking ---

  const keysMatchVerified =
    viewMode === 'presenter'
      ? Boolean(
          effectiveLocalA.fingerprint &&
            effectiveLocalB.fingerprint &&
            effectiveLocalA.fingerprint === effectiveLocalB.fingerprint
        )
      : Boolean((activeRole === 'A' ? effectiveLocalA : effectiveLocalB).fingerprint && pubA && pubB);

  const completedSteps = useMemo(() => {
    const done = [];
    if (!paramError) done.push(1);
    const step2Done =
      viewMode === 'presenter'
        ? Boolean(effectiveLocalA.publicKey && effectiveLocalB.publicKey)
        : Boolean((activeRole === 'A' ? effectiveLocalA : effectiveLocalB).publicKey);
    if (step2Done) done.push(2);
    if (keysMatchVerified) done.push(3);
    if (messages.length > 0 && keysMatchVerified) done.push(4);
    return done;
  }, [paramError, viewMode, activeRole, effectiveLocalA, effectiveLocalB, keysMatchVerified, messages.length]);

  const currentStep = [1, 2, 3, 4].find((s) => !completedSteps.includes(s)) || 4;

  return (
    <div className="min-h-screen text-slate-100">
      <HeaderBar
        firebaseLive={firebaseLive}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        roomId={roomId}
        onRoomIdChange={(val) => setRoomId(val.trim() || 'demo-room')}
        activeRole={activeRole}
        onActiveRoleChange={setActiveRole}
        onResetRoom={handleResetRoom}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {syncError && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            Firebase Sync Warning: {syncError}
          </div>
        )}

        {/* Hero Visual Banner + Animated Key-Exchange Bridge & Color-Mixing Analogy */}
        <ProtocolVisualizer
          mode={mode}
          pValue={pValue}
          gValue={gValue}
          pubA={pubA}
          pubB={pubB}
          keysMatchVerified={keysMatchVerified}
          viewMode={viewMode}
          onRunTextbookDemo={handleTextbookDemo}
        />

        <WorkflowBanner
          currentStep={currentStep}
          completedSteps={completedSteps}
          mode={mode}
          presetId={presetId}
          pValue={pValue}
          gValue={gValue}
          paramError={paramError}
          onSelectMode={handleSelectMode}
          onSelectPreset={handleSelectPreset}
          onApplyCustomParams={handleApplyCustomParams}
        />

        {/* User A & User B Panels */}
        <section
          className={`grid grid-cols-1 gap-6 ${
            viewMode === 'presenter' ? 'lg:grid-cols-2' : 'mx-auto max-w-2xl'
          }`}
        >
          {(viewMode === 'presenter' || activeRole === 'A') && (
            <UserPanel
              role="A"
              label="User A (Alice)"
              mode={mode}
              pValue={pValue}
              gValue={gValue}
              localState={effectiveLocalA}
              publishedPublicKey={pubA}
              peerPublishedPublicKey={pubB}
              keysMatchVerified={keysMatchVerified}
              onGenerateKey={() => generateKeyFor('A')}
              onCustomPrivateKey={(val) => handleCustomPrivateKey('A', val)}
              onPublishKey={() => handlePublishKey('A')}
            />
          )}

          {(viewMode === 'presenter' || activeRole === 'B') && (
            <UserPanel
              role="B"
              label="User B (Bob)"
              mode={mode}
              pValue={pValue}
              gValue={gValue}
              localState={effectiveLocalB}
              publishedPublicKey={pubB}
              peerPublishedPublicKey={pubA}
              keysMatchVerified={keysMatchVerified}
              onGenerateKey={() => generateKeyFor('B')}
              onCustomPrivateKey={(val) => handleCustomPrivateKey('B', val)}
              onPublishKey={() => handlePublishKey('B')}
            />
          )}
        </section>

        {/* Encrypted Chat & Tamper Test */}
        <EncryptedChat
          viewMode={viewMode}
          activeRole={activeRole}
          userAKey={effectiveLocalA.aesKey}
          userBKey={effectiveLocalB.aesKey}
          messages={messages}
          onSendMessage={handleSendMessage}
          onTamperMessage={handleTamperMessage}
        />

        {/* Network / Firebase / Eavesdropper Inspector */}
        <NetworkInspector
          roomId={roomId}
          roomState={roomState}
          firebaseLive={firebaseLive}
        />
      </main>
    </div>
  );
}
