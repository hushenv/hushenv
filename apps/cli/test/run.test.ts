import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initVault, setSecret } from '@hushenv/vault-core';
import spawn from 'cross-spawn';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildChildEnv, runCommand } from '../src/commands/run';

// Capture the spawn call instead of starting a real process.
vi.mock('cross-spawn', () => ({ default: vi.fn(() => ({ on: vi.fn() })) }));

const spawnMock = vi.mocked(spawn);

describe('buildChildEnv', () => {
  it('lets the parent environment override env-file values', () => {
    const env = buildChildEnv({ A: 'file', B: 'file' }, { A: 'parent' }, 'linux');
    expect(env).toEqual({ A: 'parent', B: 'file' });
  });

  it('removes HUSHENV_MASTER_KEY inherited from the parent', () => {
    const env = buildChildEnv(
      { DB: 'x' },
      { HUSHENV_MASTER_KEY: 'k', PATH: '/bin' },
      'linux',
    );
    expect(env).toEqual({ DB: 'x', PATH: '/bin' });
  });

  it('removes HUSHENV_MASTER_KEY set by an env file', () => {
    const env = buildChildEnv({ HUSHENV_MASTER_KEY: 'k', DB: 'x' }, {}, 'linux');
    expect(env).toEqual({ DB: 'x' });
  });

  it('matches the name case-insensitively on Windows only', () => {
    const parent = { Hushenv_Master_Key: 'k', OTHER: 'y' };
    expect(buildChildEnv({}, parent, 'win32')).toEqual({ OTHER: 'y' });
    // Elsewhere a differently-cased name is a different variable.
    expect(buildChildEnv({}, parent, 'linux')).toEqual(parent);
  });

  it('does not modify the parent environment', () => {
    const parent = { HUSHENV_MASTER_KEY: 'k' };
    buildChildEnv({}, parent, 'linux');
    expect(parent).toEqual({ HUSHENV_MASTER_KEY: 'k' });
  });
});

describe('run', () => {
  let tmpHome: string;
  let envFile: string;

  beforeEach(() => {
    spawnMock.mockClear();
    tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'hushenv-run-'));
    process.env.HUSHENV_HOME = tmpHome;
    process.env.HUSHENV_MASTER_KEY = randomBytes(32).toString('base64');
    initVault();
    setSecret('DB_PASSWORD', 'hunter2');
    envFile = path.join(tmpHome, '.env');
    fs.writeFileSync(envFile, 'DATABASE_URL=postgres://app:{hushenv.DB_PASSWORD}@db\n');
  });

  afterEach(() => {
    delete process.env.HUSHENV_HOME;
    delete process.env.HUSHENV_MASTER_KEY;
    process.exitCode = undefined;
    fs.rmSync(tmpHome, { recursive: true, force: true });
  });

  it('gives the child the resolved secrets but not the master key', () => {
    runCommand([envFile], ['node', 'app.js']);

    expect(spawnMock).toHaveBeenCalledOnce();
    const [cmd, args, opts] = spawnMock.mock.calls[0] as [
      string,
      string[],
      { env: NodeJS.ProcessEnv },
    ];
    expect(cmd).toBe('node');
    expect(args).toEqual(['app.js']);
    expect(opts.env.DATABASE_URL).toBe('postgres://app:hunter2@db');
    expect(opts.env.HUSHENV_MASTER_KEY).toBeUndefined();
    // hushenv itself still has the key.
    expect(process.env.HUSHENV_MASTER_KEY).toBeDefined();
  });
});
