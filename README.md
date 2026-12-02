# Diffie–Hellman Secure Communication Lab

An interactive, presentation-ready web application built with **React (Vite)**, **Tailwind CSS**, the **Web Crypto API (`window.crypto.subtle`)**, and **Firebase Realtime Database** (with zero-config **Local Demo Mode** fallback). It visually demonstrates how two users establish a shared secret over an untrusted network using **Diffie–Hellman (DH)** key exchange and use it for **AES-256-GCM** authenticated encrypted messaging.

---

## Features

- **Side-by-Side Presenter View & Multi-Tab Room Mode**:
  - **Side-by-Side Presenter View**: Displays User A (Alice) and User B (Bob) on a single screen for live classroom demonstrations, including a one-click textbook example (`p = 23, g = 5, a = 6, b = 15 => s = 2`).
  - **Multi-Tab Room Mode**: Join a shared Room ID across multiple browser tabs (via `BroadcastChannel` locally or across devices with Firebase Realtime Database).
- **4-Step Interactive Workflow Banner**:
  1. Agree on Public Parameters (`p`, `g` or `ECDH P-256`)
  2. Generate Local Private Keys (`a`, `b`) & Compute Public Keys (`A`, `B`)
  3. Exchange Public Keys & Derive Identical Shared Secret (`s`)
  4. Derive AES-256-GCM Key (via HKDF-SHA256) & Encrypt / Decrypt Messages
- **Three Cryptographic Modes**:
  - **Educational DH (BigInt)**: Customizable or preset prime `p` and generator `g` (`p = 23, g = 5`, `p = 7919, g = 7`, `p = 104729, g = 2`, or custom validated prime).
  - **Strong Modular DH (1536-bit)**: Uses the standard **RFC 3526 Group 5** 1536-bit safe prime (`g = 2`) with 256-bit secret exponents.
  - **Web Crypto ECDH (P-256)**: Uses browser-native `window.crypto.subtle` Elliptic Curve Diffie–Hellman (`secp256r1`) with compact 65-byte public keys.
- **Network / Eavesdropper Inspector**:
  - Displays the exact JSON stored in Firebase (`p`, `g`, `publicKeyA`, `publicKeyB`, `iv`, `ciphertext`), proving that private keys, shared secrets, AES keys, and plaintext never leave the browser.
- **Encrypted Chat & Tamper Detection**:
  - Encrypts messages with a fresh 96-bit random IV per message using **AES-256-GCM**.
  - Includes **Simulate Tampering** (flips a byte in transit to trigger AES-GCM authentication tag failure) and **Simulate Wrong Key** buttons.

---

## Mathematical Overview

### 1. Classic Modular Diffie–Hellman

1. **Public Parameters**: Alice and Bob agree on a prime modulus $p$ and generator $g$ ($2 \le g < p$).
2. **Private Keys (Never Transmitted)**:
   - Alice chooses secret $a$.
   - Bob chooses secret $b$.
3. **Public Keys (Sent Over Network / Firebase)**:
   - Alice computes $A = g^a \bmod p$.
   - Bob computes $B = g^b \bmod p$.
4. **Shared Secret**:
   - Alice computes $s = B^a \bmod p = (g^b)^a \bmod p$.
   - Bob computes $s = A^b \bmod p = (g^a)^b \bmod p$.
   - Because modular exponentiation commutes, both obtain the exact same secret $s$.
5. **Symmetric Key Derivation**:
   - The raw shared secret $s$ is fed into **HKDF-SHA256** (`crypto.subtle.deriveBits`) to produce a uniform 256-bit **AES-GCM** key.

> **Security Note**: Small primes like $p = 23$ are strictly for classroom math verification and can be brute-forced immediately. Real deployments require $\ge 2048$-bit primes or **ECDH (P-256)**.

---

## Architecture

```mermaid
flowchart LR
  subgraph BrowserA["User A Browser (Local Only)"]
    PrivA["Private Key a\nShared Secret s\nAES-256 Key"]
    CryptoA["src/utils/crypto.js\nBigInt DH / ECDH + HKDF + AES-GCM"]
  end

  subgraph Firebase["Untrusted Network / Firebase Realtime DB"]
    Wire["rooms/{roomId}\nmeta: { mode, p, g }\nparticipants: { A: pubA, B: pubB }\nmessages: { iv, ciphertext }"]
  end

  subgraph BrowserB["User B Browser (Local Only)"]
    PrivB["Private Key b\nShared Secret s\nAES-256 Key"]
    CryptoB["src/utils/crypto.js\nBigInt DH / ECDH + HKDF + AES-GCM"]
  end

  CryptoA -- "Publish A & Ciphertext" --> Wire
  Wire -- "Receive B & Ciphertext" --> CryptoB
  CryptoB -- "Publish B & Ciphertext" --> Wire
  Wire -- "Receive A & Ciphertext" --> CryptoA
```

### Project Structure

```text
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD deployment
├── .env.example                   # Firebase environment variable template
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx                    # Application state & room orchestration
    ├── index.css                  # Tailwind CSS v4 entry
    ├── main.jsx
    ├── components/
    │   ├── HeaderBar.jsx          # Connection badge, Presenter/Multi-Tab switcher
    │   ├── WorkflowBanner.jsx     # 4-step tracker & parameter controls
    │   ├── UserPanel.jsx          # User A / User B key cards & match badge
    │   ├── NetworkInspector.jsx   # Live Firebase/network JSON eavesdropper view
    │   └── EncryptedChat.jsx      # AES-GCM encrypt/decrypt & tamper simulator
    ├── services/
    │   └── firebase.js            # Firebase Realtime DB + Local Demo fallback
    └── utils/
        └── crypto.js              # BigInt DH, RFC 3526, ECDH, HKDF, AES-GCM
```

---

## Running Locally

### 1. Install and Start (Works Immediately in Local Demo Mode)

```bash
npm install
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`). Even without Firebase configured, **Side-by-Side Presenter View** works immediately and **Multi-Tab Room Mode** syncs across browser tabs via `BroadcastChannel` + `localStorage`.

### 2. Build for Production

```bash
npm run build
npm run preview
```

---

## Firebase Realtime Database Setup (Optional for Cross-Device Live Sync)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable **Realtime Database** (start in test mode during setup, then apply the rules below).
3. Register a **Web App** in Project Settings and copy your config values.
4. Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

5. Restart `npm run dev`. The top header badge will automatically switch from **Local Demo Mode** to **Firebase Live**.

### Recommended Firebase Realtime Database Security Rules

These rules restrict writes to valid room structures (`meta`, `participants/A`, `participants/B`, `messages`) and enforce payload size limits so arbitrary data cannot be stored:

```json
{
  "rules": {
    "rooms": {
      "$roomId": {
        ".read": true,
        ".write": true,
        "meta": {
          ".validate": "newData.hasChildren(['mode', 'updatedAt'])"
        },
        "participants": {
          "$role": {
            ".validate": "($role === 'A' || $role === 'B') && (!newData.exists() || (newData.hasChildren(['publicKey', 'publishedAt']) && newData.child('publicKey').isString() && newData.child('publicKey').val().length <= 4096))"
          }
        },
        "messages": {
          "$msgId": {
            ".validate": "newData.hasChildren(['sender', 'iv', 'ciphertext', 'timestamp']) && (newData.child('sender').val() === 'A' || newData.child('sender').val() === 'B') && newData.child('ciphertext').isString() && newData.child('ciphertext').val().length <= 16384"
          }
        },
        "$other": {
          ".validate": false
        }
      }
    }
  }
}
```

> Note: Because this educational app demonstrates unauthenticated public key exchange over an untrusted database, `.read` is public on `rooms/$roomId`—specifically proving that even with full read access to Firebase, an attacker cannot decrypt messages or recover private keys. For production apps, enable Firebase Authentication and add `auth != null` checks, plus digital signatures / certificates to prevent active Man-in-the-Middle (MITM) attacks.

---

## Pushing to GitHub & Deploying to GitHub Pages

### 1. Push Code to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Diffie-Hellman Secure Communication Lab"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Deploy via GitHub Pages (Included Workflow)

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) with `base: './'` configured in `vite.config.js`:

1. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. *(Optional for Firebase Live)* In **Settings → Secrets and variables → Actions**, add your `VITE_FIREBASE_*` repository secrets.
3. Every push to `main` will automatically build and publish the site to GitHub Pages.
