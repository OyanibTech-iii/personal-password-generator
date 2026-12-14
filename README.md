# PPGA (Personal Password Generator App)
<img width="1920" height="1039" alt="image" src="https://github.com/user-attachments/assets/b34d7063-213a-48ea-a987-803e66037049" />

A client-side **React + Vite (TypeScript)** strong password generator built around a structured **`6 + 4 + 2 + salt`** concatenation model, backed by the Web Crypto API (`crypto.getRandomValues` and `crypto.subtle`) with an iOS/macOS-inspired frosted glass interface.

---

## Features

- **Structured Password Engine (`6 + 4 + 2 + salt`)**: Concatenates three customizable random segments (default `6`, `4`, and `2` characters) followed by a trailing salt (default `4` characters, `16` total).
- **Guaranteed Character Classes**: Base segments strictly guarantee at least one lowercase letter (`a-z`), uppercase letter (`A-Z`), number (`0-9`), and special character (`!@#$%^&*()-_=+[]{}|;:,.<>?`), shuffled via cryptographically secure Fisher-Yates so no positional pattern leaks.
- **Strict Minimum Length**: Enforces a hard **8-character minimum** across both the generator engine and UI steppers (excluding delimiters).
- **Flexible Trailing Salt**:
  - **Auto Salt**: Cryptographically random trailing salt (`2` to `16` characters) with selectable `Alphanumeric`, `Hex`, or `Full Mixed` character sets.
  - **Custom Salt**: Append your own custom salt string at the end, or enable **Derive salted SHA-256 suffix** to hash `base:customSalt` via Web Crypto `SHA-256` into a compact hex suffix (`4` to `16` hex characters).
- **Unbiased Cryptographic Randomness**: Uses `crypto.getRandomValues` with rejection sampling to avoid modulo bias (never `Math.random()`).
- **Session Uniqueness & Batch Mode**: Maintains an in-memory `Set<string>` during the active session to guarantee zero duplicates, with single (`1`) or batch (`5` / `10`) generation.
- **Real-Time Strength & Entropy Analysis**: Displays strength classification (`Weak`, `Fair`, `Good`, `Strong`, `Very Strong`), entropy in bits, offline crack-time estimate, and a 6-point verification checklist.
- **Privacy First**: Runs 100% in the browser with zero network calls and zero `localStorage` persistence.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React 19 + TypeScript 5.8 |
| Build Tool | Vite 6 |
| Icons | Phosphor Icons (`@phosphor-icons/react`) |
| Cryptography | Browser / Node Web Crypto API (`crypto.getRandomValues`, `crypto.subtle.digest`) |
| Testing | Vitest 3 (headless CLI runner) |

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (tested on Node v26.12.1)
- **npm** 10+

### Installation

```bash
npm install
```

### Development Server

```bash
npm run dev
```

### Production Build & Preview

```bash
npm run build
npm run preview
```

### Browser Extension Build (Free Personal Use)

Build a 100% offline Manifest V3 browser extension into `dist-extension/`:

```bash
npm run build:extension
```

To install it on your own browser for free (Chrome, Edge, Brave, Arc, or Opera):

1. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Turn on **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `dist-extension` folder inside this project.
4. Pin **PPGA** to your browser toolbar and click its icon anytime to open the compact popup generator.

### Running Tests

```bash
# Single headless run
npm test

# Watch mode
npm run test:watch
```

---

## Project Structure

```text
password_generator/
├── index.html                           # App entry point and typography import
├── package.json                         # Scripts and dependencies
├── tsconfig.json                        # Root TypeScript references
├── tsconfig.app.json                    # Application strict TypeScript config
├── tsconfig.node.json                   # Build/test config TypeScript settings
├── vite.config.ts                       # Vite configuration
├── vitest.config.ts                     # Headless Vitest configuration
└── src/
    ├── main.tsx                         # React DOM bootstrap
    ├── App.tsx                          # App state, session vault, and popover orchestration
    ├── index.css                        # Frosted glass theme, Apple Dark Mode tokens, scrollbars, popovers
    ├── components/
    │   ├── ActionPopovers.tsx           # Portal-based status (copy/generate) and delete confirm popovers
    │   ├── ConfigPanel.tsx              # Segment steppers, delimiters, char classes, salt, and batch controls
    │   ├── PasswordDisplay.tsx          # Password output, mask/copy actions, and 4-column inspector breakdown
    │   ├── SessionHistory.tsx           # In-memory session vault with inspect, copy, delete, and clear all
    │   └── StrengthMeter.tsx            # Strength tier, entropy bits, crack estimate, and checklist
    └── lib/
        ├── cryptoRandom.ts              # Unbiased CSPRNG, Fisher-Yates shuffle, SHA-256 helper
        ├── passwordGenerator.ts         # 6 + 4 + 2 + salt generator, min-length guardrail, batch uniqueness
        ├── strengthAnalyzer.ts          # Entropy calculation, crack-time estimation, and categorization
        └── __tests__/
            ├── passwordGenerator.test.ts
            └── strengthAnalyzer.test.ts
```

---

## Password Architecture

### Default Formula

```text
[Segment 1: 6 chars] + [Segment 2: 4 chars] + [Segment 3: 2 chars] + [Trailing Salt: 4 chars]
```

1. **Active Pool Selection**: Combines enabled character pools (`lowercase`, `uppercase`, `numbers`, `special`), optionally filtering ambiguous lookalike characters (`0`, `O`, `1`, `l`, `I`).
2. **Minimum Length Guardrail**: `enforceMinimumPasswordLength(config)` verifies that `seg1 + seg2 + seg3 + effectiveSaltLength >= 8`. If any combination would produce fewer than 8 characters, `segment1Length` is automatically topped up to preserve the 8-character floor.
3. **Guaranteed Class Coverage**: At least one character is sampled from every enabled character pool using rejection-sampled `getSecureRandomInt`.
4. **Uniform Shuffling**: All base characters (`seg1 + seg2 + seg3`) are shuffled using cryptographically secure Fisher-Yates before slicing into `segment1`, `segment2`, and `segment3`.
5. **Trailing Salt**:
   - **Auto mode**: Samples `autoSaltLength` characters uniformly from the selected salt charset (`alphanumeric`, `hex`, or `mixed`).
   - **Custom mode**: Appends the trimmed custom string directly, or computes `SHA-256(baseConcat + ":" + customSalt)` and appends the leading hex characters when **Derive salted SHA-256 suffix** is enabled.
6. **Concatenation & Uniqueness**: Joins `[segment1, segment2, segment3, salt]` with the selected delimiter (direct concatenation `""` by default) and checks against the session `Set<string>` to guarantee uniqueness.

---

## Strength & Entropy Evaluation

`analyzePasswordStrength` evaluates every generated password using effective character-pool entropy:

$$H = L \times \log_2(N)$$

Where $L$ is password length and $N$ is the combined size of detected character classes (lowercase `26`, uppercase `26`, numbers `10`, special `26`; maximum `88`).

| Category | Criteria |
| :--- | :--- |
| **Very Strong** | Entropy >= 85 bits, all 4 character classes, length >= 12, trailing salt present |
| **Strong** | Entropy >= 68 bits, all 4 character classes, length >= 12 |
| **Good** | Entropy >= 50 bits, at least 3 classes, length >= 10 |
| **Fair** | Entropy >= 35 bits, length >= 8 |
| **Weak** | Below Fair thresholds |

Crack-time estimates model an offline brute-force cluster testing $10^{10}$ guesses per second against 50% of the keyspace ($2^{H - 1} / 10^{10}$ seconds). Actual resistance is significantly higher on slow key-derivation functions (Argon2id, bcrypt, scrypt) and lower on fast unsalted hashes (MD5, NTLM) attacked by multi-GPU rigs.

---

## Core Module API Reference

### `src/lib/cryptoRandom.ts`
- `getSecureRandomInt(max: number): number`: Uniform random integer in `[0, max)` using rejection sampling.
- `pickRandomChar(charset: string): string`: Picks one unbiased random character from `charset`.
- `randomCharsFromPool(charset: string, count: number): string[]`: Samples `count` random characters.
- `secureShuffle<T>(items: readonly T[]): T[]`: Returns a new Fisher-Yates shuffled array.
- `sha256Hex(input: string): Promise<string>`: Lowercase hex SHA-256 digest via `crypto.subtle.digest`.

### `src/lib/passwordGenerator.ts`
- `MIN_PASSWORD_LENGTH = 8`: Hard minimum character count.
- `DEFAULT_PASSWORD_CONFIG`: Default `6 + 4 + 2 + 4` auto-salt configuration.
- `enforceMinimumPasswordLength(config: PasswordConfig): PasswordConfig`: Clamps/adjusts config so total characters are always >= 8.
- `generatePassword(config?, seenPasswords?): Promise<GeneratedPassword>`: Generates one unique structured password.
- `generatePasswordBatch(config?, count?, seenPasswords?): Promise<GeneratedPassword[]>`: Generates `1` to `50` unique passwords.

### `src/lib/strengthAnalyzer.ts`
- `analyzePasswordStrength(input: string | GeneratedPassword, hasSaltOverride?): StrengthReport`: Returns category, normalized score (`0` to `100`), entropy bits, crack-time estimate, requirement checks, and `isStrongCompliant`.

---

## Security & Privacy Notes

- **Zero Persistence**: Generated passwords and session history live only in React state and an in-memory `Set<string>`. Closing or refreshing the tab clears everything immediately.
- **No External API Calls**: All cryptographic operations run locally inside the browser's Web Crypto engine.
- **Clipboard Hygiene**: Copy actions write only when explicitly triggered by the user.

---

## Deployment (GitHub Pages)

Automated deployment is configured in `.github/workflows/deploy.yml`:

1. Every push to `main` runs `npm ci`, `npm test`, and `npm run build` with `base: '/personal-password-generator/'`.
2. In your GitHub repository, go to **Settings > Pages** and set **Build and deployment > Source** to **GitHub Actions**.
3. Once the workflow succeeds, the live site is served at:
   `https://oyanibtech-iii.github.io/personal-password-generator/`
