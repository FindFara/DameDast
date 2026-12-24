import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { makeDemo } from '../src/DameDast.Web/wwwroot/finance.js';
import { demoPortfolio } from '../src/DameDast.Web/wwwroot/connected-ui.js';
import { normalizeSnapshot } from '../src/DameDast.Web/wwwroot/extension/shared/portfolio.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.argv[2] || join(root, 'examples/sqlite-demo/damedast-demo.db'));
mkdirSync(join(root, '.local'), { recursive: true });
const temporary = await mkdtemp(join(root, '.local/sqlite-sample-'));
try {
  const records = makeDemo().snapshot.records;
  for (const snapshot of demoPortfolio()) records.push({ id: crypto.randomUUID(), kind: 'externalSnapshot', version: 1, deleted: false, data: normalizeSnapshot(snapshot) });
  const input = join(temporary, 'records.json');
  await writeFile(input, JSON.stringify(records));
  const result = spawnSync(process.env.DOTNET_HOST_PATH || 'dotnet', ['run', '--project', join(root, 'tools/DameDast.SampleDatabase'), '-c', 'Release', '--', input, output], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally { await rm(temporary, { recursive: true, force: true }); }
