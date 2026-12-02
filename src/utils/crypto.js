/**
 * Cryptography utilities for the Diffie-Hellman Secure Communication Lab.
 * Supports:
 * 1. Educational BigInt Modular Exponentiation DH (customizable p, g)
 * 2. Strong Modular DH (RFC 3526 Group 5 1536-bit safe prime)
 * 3. Web Crypto ECDH (P-256)
 * 4. HKDF-SHA256 key derivation + AES-256-GCM authenticated encryption
 */

const RFC3526_1536_HEX =
  'FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD1' +
  '29024E088A67CC74020BBEA63B139B22514A08798E3404DD' +
  'EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245' +
  'E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED' +
  'EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3D' +
  'C2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F' +
  '83655D23DCA3AD961C62F356208552BB9ED529077096966D' +
  '670C354E4ABC9804F1746C08CA237327FFFFFFFFFFFFFFFF';

export const RFC3526_1536_PRIME = BigInt('0x' + RFC3526_1536_HEX).toString(10);

export const DH_PRESETS = [
  {
    id: 'classic-23',
    label: 'Classic Classroom (p = 23, g = 5)',
    mode: 'educational',
    p: '23',
    g: '5',
    bitLength: 5,
    description: 'Tiny prime ideal for verifying g^a mod p by hand during a presentation.',
  },
  {
    id: 'medium-7919',
    label: 'Medium Prime (p = 7919, g = 7)',
    mode: 'educational',
    p: '7919',
    g: '7',
    bitLength: 13,
    description: 'Four-digit prime showing modular wrap-around while remaining human-readable.',
  },
  {
    id: 'large-104729',
    label: '6-Digit Prime (p = 104729, g = 2)',
    mode: 'educational',
    p: '104729',
    g: '2',
    bitLength: 17,
    description: 'Larger educational prime demonstrating non-trivial discrete logarithms.',
  },
  {
    id: 'rfc3526-1536',
    label: 'RFC 3526 Group 5 (1536-bit Safe Prime)',
    mode: 'strong_dh',
    p: RFC3526_1536_PRIME,
    g: '2',
    bitLength: 1536,
    description: 'Standard 1536-bit safe prime with 256-bit secret exponents.',
  },
];

export const MODE_METADATA = {
  educational: {
    id: 'educational',
    name: 'Educational DH (BigInt)',
    shortName: 'Educational DH',
    securityNote:
      'Small primes (like p = 23) allow hand verification of A = g^a mod p, but can be brute-forced in microseconds. Never use small primes in production.',
    keyExchangeType: 'Modular Exponentiation (Z_p*)',
  },
  strong_dh: {
    id: 'strong_dh',
    name: 'Strong Modular DH (1536-bit)',
    shortName: 'Strong DH',
    securityNote:
      'Uses RFC 3526 Group 5 (1536-bit safe prime, ~96-112 bit classical security) with 256-bit random private exponents. Computing discrete logs is infeasible for an eavesdropper.',
    keyExchangeType: 'RFC 3526 1536-bit MODP',
  },
  ecdh: {
    id: 'ecdh',
    name: 'Web Crypto ECDH (P-256)',
    shortName: 'ECDH P-256',
    securityNote:
      'Modern Elliptic Curve Diffie-Hellman via window.crypto.subtle (NIST P-256). Achieves ~128-bit security with compact 65-byte public keys instead of 1536+ bit integers.',
    keyExchangeType: 'Elliptic Curve (secp256r1)',
  },
};

// --- Byte / Encoding Helpers ---

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex) {
  const clean = hex.trim().replace(/^0x/i, '');
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error('Invalid hexadecimal string');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function bigIntToBytes(value) {
  let hex = BigInt(value).toString(16);
  if (hex.length % 2 !== 0) hex = '0' + hex;
  return hexToBytes(hex);
}

function getRandomBigIntBelow(maxExclusive) {
  const bitLen = maxExclusive.toString(2).length;
  const byteLen = Math.max(1, Math.ceil(bitLen / 8));
  const buf = new Uint8Array(byteLen);
  const mask = (1n << BigInt(bitLen)) - 1n;

  while (true) {
    crypto.getRandomValues(buf);
    const candidate = BigInt('0x' + bytesToHex(buf)) & mask;
    if (candidate < maxExclusive) return candidate;
  }
}

// --- BigInt Modular Arithmetic ---

/**
 * Fast modular exponentiation: (base ^ exponent) mod modulus
 */
export function modPow(base, exponent, modulus) {
  let b = BigInt(base);
  let e = BigInt(exponent);
  const m = BigInt(modulus);
  if (m <= 0n) throw new Error('Modulus must be positive');
  if (m === 1n) return 0n;

  let result = 1n;
  b = ((b % m) + m) % m;
  while (e > 0n) {
    if (e & 1n) {
      result = (result * b) % m;
    }
    e >>= 1n;
    b = (b * b) % m;
  }
  return result;
}

/**
 * Miller-Rabin probabilistic primality test for arbitrary-size BigInt values.
 */
export function isProbablePrime(nInput, rounds = 16) {
  const n = BigInt(nInput);
  if (n < 2n) return false;
  const smallPrimes = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
  for (const sp of smallPrimes) {
    if (n === sp) return true;
    if (n % sp === 0n) return false;
  }

  let d = n - 1n;
  let r = 0n;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    r += 1n;
  }

  for (let i = 0; i < rounds; i++) {
    const a = 2n + getRandomBigIntBelow(n - 3n);
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;

    let witnessFound = false;
    for (let j = 1n; j < r; j++) {
      x = (x * x) % n;
      if (x === n - 1n) {
        witnessFound = true;
        break;
      }
    }
    if (!witnessFound) return false;
  }
  return true;
}

/**
 * Validates custom or preset (p, g) parameters for modular Diffie-Hellman.
 */
export function validateDhParameters(pStr, gStr) {
  try {
    const cleanP = String(pStr ?? '').trim();
    const cleanG = String(gStr ?? '').trim();
    if (!/^\d+$/.test(cleanP) || !/^\d+$/.test(cleanG)) {
      return { valid: false, error: 'p and g must be positive integers.' };
    }
    const p = BigInt(cleanP);
    const g = BigInt(cleanG);

    if (p < 5n) {
      return { valid: false, error: 'Prime modulus p must be at least 5.' };
    }
    if (!isProbablePrime(p)) {
      return { valid: false, error: `p = ${cleanP.slice(0, 24)}... is not prime.` };
    }
    if (g < 2n || g >= p) {
      return { valid: false, error: 'Generator g must satisfy 2 <= g < p.' };
    }
    return { valid: true, p: p.toString(10), g: g.toString(10), bitLength: p.toString(2).length };
  } catch (err) {
    return { valid: false, error: err.message || 'Invalid parameters' };
  }
}

/**
 * Generates a secret exponent a in [2, min(p-2, 2^maxExponentBits - 1)].
 */
export function generateBigIntPrivateKey(pStr, maxExponentBits = 256) {
  const p = BigInt(pStr);
  const cap = (1n << BigInt(maxExponentBits)) - 1n;
  const upperBound = p - 2n < cap ? p - 2n : cap;
  if (upperBound <= 2n) return '2';
  const offset = getRandomBigIntBelow(upperBound - 1n);
  return (2n + offset).toString(10);
}

export function computeBigIntPublicKey(gStr, privateKeyStr, pStr) {
  return modPow(BigInt(gStr), BigInt(privateKeyStr), BigInt(pStr)).toString(10);
}

export function computeBigIntSharedSecret(peerPublicKeyStr, privateKeyStr, pStr) {
  return modPow(BigInt(peerPublicKeyStr), BigInt(privateKeyStr), BigInt(pStr)).toString(10);
}

// --- Web Crypto ECDH (P-256) ---

export async function generateEcdhKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
  const rawPrivJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  return {
    privateKey: keyPair.privateKey,
    privatePreview: rawPrivJwk.d || 'local-ecdh-key',
    publicKeyHex: bytesToHex(rawPub),
  };
}

export async function deriveEcdhSharedSecretBytes(privateCryptoKey, peerPublicHex) {
  const peerBytes = hexToBytes(peerPublicHex);
  const peerPublicKey = await crypto.subtle.importKey(
    'raw',
    peerBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: peerPublicKey },
    privateCryptoKey,
    256
  );
  return new Uint8Array(bits);
}

// --- Key Derivation (HKDF-SHA256) & AES-256-GCM ---

const HKDF_SALT = new TextEncoder().encode('diffie-hellman-lab-v1-salt');

export async function deriveAesGcmKey(sharedSecretBytes, infoText = 'DH-AES-256-GCM') {
  const ikm = await crypto.subtle.importKey('raw', sharedSecretBytes, 'HKDF', false, ['deriveBits']);
  const infoBytes = new TextEncoder().encode(infoText);

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: HKDF_SALT,
      info: infoBytes,
    },
    ikm,
    256
  );

  const rawAesBytes = new Uint8Array(derivedBits);
  const fingerprintDigest = new Uint8Array(await crypto.subtle.digest('SHA-256', rawAesBytes));
  const fingerprintHex = bytesToHex(fingerprintDigest);
  const fingerprintShort = fingerprintHex
    .slice(0, 24)
    .toUpperCase()
    .match(/.{1,4}/g)
    .join(':');

  const aesKey = await crypto.subtle.importKey(
    'raw',
    rawAesBytes,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  return {
    aesKey,
    fingerprint: fingerprintShort,
    fingerprintFull: fingerprintHex,
  };
}

export async function deriveAesFromBigIntSecret(secretStr, pStr, gStr) {
  const secretBytes = bigIntToBytes(secretStr);
  const context = `DH-MODP|p=${pStr.slice(0, 32)}|g=${gStr}`;
  const derived = await deriveAesGcmKey(secretBytes, context);
  return {
    ...derived,
    secretHex: bytesToHex(secretBytes),
  };
}

export async function encryptAesGcm(aesKey, plaintext) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoded
  );
  const cipherBytes = new Uint8Array(cipherBuffer);

  return {
    ivBase64: bytesToBase64(iv),
    ivHex: bytesToHex(iv),
    ciphertextBase64: bytesToBase64(cipherBytes),
    ciphertextHex: bytesToHex(cipherBytes),
  };
}

export async function decryptAesGcm(aesKey, ivBase64, ciphertextBase64) {
  try {
    const iv = base64ToBytes(ivBase64);
    const ciphertext = base64ToBytes(ciphertextBase64);
    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      ciphertext
    );
    const plaintext = new TextDecoder().decode(plainBuffer);
    return { ok: true, plaintext };
  } catch {
    return {
      ok: false,
      error: 'AES-GCM authentication failed: ciphertext was tampered with or the keys do not match.',
    };
  }
}

/**
 * Flips bits in the first byte of the ciphertext so AES-GCM tag verification fails deterministically.
 */
export function tamperCiphertextBase64(ciphertextBase64) {
  const bytes = base64ToBytes(ciphertextBase64);
  if (bytes.length === 0) return ciphertextBase64;
  bytes[0] = bytes[0] ^ 0xff;
  return bytesToBase64(bytes);
}

export function formatLongValue(val, maxChars = 26) {
  if (!val) return '—';
  const s = String(val);
  if (s.length <= maxChars) return s;
  const half = Math.floor((maxChars - 3) / 2);
  return `${s.slice(0, half)}...${s.slice(-half)}`;
}
