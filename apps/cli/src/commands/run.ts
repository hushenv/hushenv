import fs from 'node:fs';
import spawn from 'cross-spawn';
import { decryptValue, deniedNames, getMasterKey, loadVault } from '@hushenv/vault-core';
import { recordAudit } from '../audit.js';
import { loadEnvFiles } from '../env-files.js';
import { collectRefs, resolveRefs } from '../resolve.js';

const MASTER_KEY_VAR = 'HUSHENV_MASTER_KEY';

/**
 * The child's environment: resolved env-file values, overridden by the parent
 * environment (an already-set variable wins, as with dotenv).
 *
 * HUSHENV_MASTER_KEY is always removed. The child needs the resolved secrets,
 * never the key that decrypts the whole vault - and an app that logs or
 * reports its environment would otherwise leak it. Windows environment names
 * are case-insensitive, so the match is too on that platform.
 */
export function buildChildEnv(
  resolved: Record<string, string>,
  parentEnv: NodeJS.ProcessEnv,
  platform: NodeJS.Platform = process.platform,
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...resolved, ...parentEnv };
  for (const name of Object.keys(env)) {
    const isMasterKey =
      platform === 'win32'
        ? name.toUpperCase() === MASTER_KEY_VAR
        : name === MASTER_KEY_VAR;
    if (isMasterKey) delete env[name];
  }
  return env;
}

/**
 * The core invariant: plaintext exists only in the child process
 * environment, in memory, at exec time. Nothing resolved is ever written to
 * disk.
 */
export function runCommand(files: string[], cmd: string[]): void {
  if (cmd.length === 0) {
    throw new Error('No command given. Usage: hushenv run [-f file] -- <command...>');
  }

  const raw = loadEnvFiles(files);

  let project: string;
  try {
    project = fs.realpathSync(process.cwd());
  } catch {
    project = process.cwd();
  }

  // Grant enforcement: block refs this project isn't allowed to resolve.
  const denied = deniedNames(project, collectRefs(raw));
  if (denied.length > 0) {
    console.error(`x ${denied.length} secret(s) not granted to this project:`);
    for (const name of denied) console.error(`    ${name}`);
    console.error('\n  Grant them with:');
    for (const name of denied) console.error(`    hushenv grant ${name}`);
    recordAudit('run', { project, meta: { denied } });
    process.exitCode = 2;
    return;
  }

  const key = getMasterKey();
  const vault = loadVault();
  const { resolved, missing, used } = resolveRefs(raw, (name) => {
    const entry = vault.secrets[name];
    return entry ? decryptValue(key, name, entry) : undefined;
  });

  if (missing.length > 0) {
    console.error(`x ${missing.length} secret(s) referenced but not in the vault:`);
    for (const name of missing) console.error(`    ${name}`);
    console.error('\n  Add them with:');
    for (const name of missing) console.error(`    hushenv set ${name}`);
    process.exitCode = 2;
    return;
  }

  recordAudit('run', { project, meta: { count: used.length, names: used } });

  const childEnv = buildChildEnv(resolved, process.env);
  const child = spawn(cmd[0] as string, cmd.slice(1), {
    stdio: 'inherit',
    env: childEnv,
  });

  child.on('error', (err) => {
    console.error(`x Failed to start "${cmd[0]}": ${err.message}`);
    process.exitCode = 1;
  });
  child.on('exit', (code, signal) => {
    process.exitCode = signal ? 1 : (code ?? 1);
  });
}
