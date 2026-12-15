# hushenv

## 0.5.3

### Patch Changes

- [#56](https://github.com/hushenv/hushenv/pull/56) [`681901a`](https://github.com/hushenv/hushenv/commit/681901a922473f4ca0a4c6c42628f6e796a3c1e2) Thanks [@lasalasa](https://github.com/lasalasa)! - `hushenv run` no longer passes `HUSHENV_MASTER_KEY` to the command it starts.

  With the key supplied through the environment (CI, containers), the child
  process inherited it along with the resolved secrets. An app that logged or
  reported its environment would leak the key that decrypts the whole vault. The
  child now receives the resolved values only.

  If the command you run calls `hushenv` again, that nested call no longer sees
  the key in this mode. Keychain-based setups are unaffected.

- Updated dependencies []:
  - @hushenv/vault-core@0.5.3

## 0.5.2

### Patch Changes

- [#59](https://github.com/hushenv/hushenv/pull/59) [`8145701`](https://github.com/hushenv/hushenv/commit/81457016dc68ede8d4e4ce4a02e393af045a5e49) Thanks [@lasalasa](https://github.com/lasalasa)! - Require `cross-spawn` 7.1.1 or later, which fixes three command and argument
  injection issues on Windows in the library `hushenv run` uses to start your
  command (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f).

  Fresh installs already resolved to a fixed version; this raises the minimum so
  existing installs pick it up on upgrade. macOS and Linux were not affected.

- Updated dependencies []:
  - @hushenv/vault-core@0.5.2

## 0.5.1

### Patch Changes

- [#52](https://github.com/hushenv/hushenv/pull/52) [`8db414a`](https://github.com/hushenv/hushenv/commit/8db414a9514c2b498796b1e23f2e1967ebdf579c) Thanks [@lasalasa](https://github.com/lasalasa)! - Fix `hushenv init` being able to replace a master key that still protects the
  vault, which made every stored secret unrecoverable.

  - A keychain that cannot be read (locked, no secret service, native module
    failed to load) is no longer treated as "no key stored".
  - `init` never generates a new key while the vault holds secrets. It stops with
    an explanation instead; an empty or missing vault behaves as before, including
    the `HUSHENV_MASTER_KEY` fallback on machines without a keychain.
  - `run`/`get`/`set` now report "could not read the OS keychain" with the
    underlying reason, instead of telling you to run `hushenv init`.

  `vault-core` gains `KeychainAccessError`. `hasStoredMasterKey()` and
  `getMasterKey()` now throw it when the keychain is unreadable (previously
  `false` / `NotInitializedError`).

- Updated dependencies [[`8db414a`](https://github.com/hushenv/hushenv/commit/8db414a9514c2b498796b1e23f2e1967ebdf579c)]:
  - @hushenv/vault-core@0.5.1

## 0.5.0

### Minor Changes

- [#33](https://github.com/hushenv/hushenv/pull/33) [`0d41561`](https://github.com/hushenv/hushenv/commit/0d4156113c5bc98f3e202bc6ac2869d5e54caa6e) Thanks [@lasalasa](https://github.com/lasalasa)! - Add **per-project grants** with strict mode — the final v1 feature. Authorize
  which secrets a project directory may resolve at `run` time; ungranted refs are
  blocked (exit 2) with a `hushenv grant` hint.

  - `hushenv grant <name...>` / `revoke <name...>` (`--project <dir>`),
    `hushenv grants` (list, never values), `hushenv strict [on|off]`.
  - **Exact-directory** matching (canonical path). A project with any grant is
    scoped to exactly its allow-list; projects with no grants follow the global
    `strict` setting (off by default — backwards-compatible; on blocks them).
  - `run` enforces grants before spawning; blocked attempts are audited.
  - This closes the "`hushenv run -- env` exposes every secret" gap for scoped
    projects.

  `vault-core` gains `grantProject`/`revokeProject`/`listGrants`/`isGranted`,
  `getStrict`/`setStrict`, `canonicalProject`, and the `deniedNames` enforcement
  helper; `VaultFile` gains an optional additive `settings.strict`.

### Patch Changes

- Updated dependencies [[`0d41561`](https://github.com/hushenv/hushenv/commit/0d4156113c5bc98f3e202bc6ac2869d5e54caa6e)]:
  - @hushenv/vault-core@0.5.0

## 0.4.0

### Minor Changes

- [#28](https://github.com/hushenv/hushenv/pull/28) [`cf17b70`](https://github.com/hushenv/hushenv/commit/cf17b70b55ed7eb27fe2f53998e7b1be5d4f32e0) Thanks [@lasalasa](https://github.com/lasalasa)! - Add an append-only **audit log**. Every action
  (`init`/`set`/`get`/`rm`/`mv`/`import`/`run`) is appended to
  `~/.hushenv/audit.log`, recording names and metadata only — never secret values.
  Entries are chained with an HMAC-SHA256 keyed by the master key, so they can't be
  forged or edited without the key. View it with `hushenv log` and check integrity
  with `hushenv log --verify` (`--tail <n>`, `--json` also supported).

  `vault-core` gains a generic `appendAudit` / `readAudit` / `verifyAudit` log
  primitive (name-agnostic; the CLI supplies the event vocabulary) and
  `auditPath()` / `auditLockPath()` helpers.

### Patch Changes

- Updated dependencies [[`cf17b70`](https://github.com/hushenv/hushenv/commit/cf17b70b55ed7eb27fe2f53998e7b1be5d4f32e0)]:
  - @hushenv/vault-core@0.4.0

## 0.3.1

### Patch Changes

- [#19](https://github.com/hushenv/hushenv/pull/19) [`bb0fae4`](https://github.com/hushenv/hushenv/commit/bb0fae44cead751b385c9fce84a963ffef3a2858) Thanks [@lasalasa](https://github.com/lasalasa)! - Documentation: the per-stack guide links and the CONTRIBUTING link in the README
  now use absolute URLs, so they resolve on the npm package page and the `apps/cli`
  GitHub view. Previously the relative `docs/*.md` links 404'd anywhere the README
  was rendered outside the repo root (the README is copied into `apps/cli` for the
  npm package).
- Updated dependencies []:
  - @hushenv/vault-core@0.3.1

## 0.3.0

### Minor Changes

- [#15](https://github.com/hushenv/hushenv/pull/15) [`e932af2`](https://github.com/hushenv/hushenv/commit/e932af2c5a380b1c967634f07863d285f4a3d095) Thanks [@lasalasa](https://github.com/lasalasa)! - Add the `hushenv import` command to migrate an existing `.env` into the vault.
  It vaults plaintext values (heuristically pre-selecting secret-like ones, leaving
  config such as localhost URLs literal) and rewrites the file to `{hushenv.X}`
  refs in place, preserving comments, ordering, and EOL style. Supports
  `--dry-run`, `--all` (non-interactive), `--force`/`--skip-existing` for
  conflicts, and `--prefix` to namespace imported names. Re-running is an
  idempotent no-op. The vault is written and round-trip verified before the file
  is touched, and no `.env` backup is written (so plaintext is never persisted).

  `vault-core` gains a `setSecrets()` batch writer (one atomic save for N secrets)
  and an `isValidName()` predicate.

### Patch Changes

- Updated dependencies [[`e932af2`](https://github.com/hushenv/hushenv/commit/e932af2c5a380b1c967634f07863d285f4a3d095)]:
  - @hushenv/vault-core@0.3.0

## 0.2.1

### Patch Changes

- [#11](https://github.com/hushenv/hushenv/pull/11) [`8cd7723`](https://github.com/hushenv/hushenv/commit/8cd77231ab99471904fc67c73e51bf7065d87f91) Thanks [@lasalasa](https://github.com/lasalasa)! - Fix `hushenv --version` to report the installed package version instead of a
  hardcoded `0.1.0`. The version is now read from the package manifest at runtime,
  so it can never drift from the published release again.
- Updated dependencies []:
  - @hushenv/vault-core@0.2.1

## 0.2.0

### Minor Changes

- [#1](https://github.com/hushenv/hushenv/pull/1) [`ed7c3aa`](https://github.com/hushenv/hushenv/commit/ed7c3aab3dc2f5db94b5f0f5ffb4e5143c964657) Thanks [@lasalasa](https://github.com/lasalasa)! - Add the `mv` command (alias `rename`) to rename a secret. The value is
  re-encrypted under the new name (AES-256-GCM binds the ciphertext to its name),
  `createdAt` is preserved, and `--force` overwrites an existing destination.

### Patch Changes

- Updated dependencies [[`ed7c3aa`](https://github.com/hushenv/hushenv/commit/ed7c3aab3dc2f5db94b5f0f5ffb4e5143c964657)]:
  - @hushenv/vault-core@0.2.0

> Releases from 0.2.0 onward are generated by [Changesets](https://github.com/changesets/changesets).
> Entries below 0.2.0 are imported history.

## 0.1.2

### Patch Changes

- Documentation: per-stack integration guides (Next.js, NestJS, Express, Vite,
  Python, Go, PHP/Laravel, Ruby/Rails, Rust), README badges, and a comparison
  table.

## 0.1.1

### Patch Changes

- Maintenance release (version bump only).

## 0.1.0

### Minor Changes

- Initial public release under Apache-2.0. `{hushenv.X}` reference resolution in
  `.env` files with the `init`, `set`, `get`, `ls`, `rm`, and `run` commands;
  master key stored in the OS keychain; values held AES-256-GCM-encrypted in
  `~/.hushenv/vault.json`.
- Strip a leading BOM from `--stdin` secret values.
