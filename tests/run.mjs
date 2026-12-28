// 맥의 jsc 없이도 시험과 화면 그리기를 돌리는 작은 다리. node tests/run.mjs tests/engine.test.js (파일을 안 적으면 전부)
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const [file, ...rest] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url));
if (!file) { // 전부
  let bad = 0; for (const f of fs.readdirSync(here).filter(f => f.endsWith('.test.js'))) { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), path.join(here, f)], { encoding: 'utf8' }); if (r.status) bad++; console.log(`${r.status ? '실패' : '통과'} ${f}: ${r.stdout.trim().split('\n').slice(r.status ? -6 : -1).join('\n  ')}${r.status ? r.stderr.slice(-600) : ''}`); }
  process.exit(bad ? 1 : 0);
}
const read = (p, how) => how === 'binary' ? new Uint8Array(fs.readFileSync(p)) : fs.readFileSync(p, 'utf8');
Object.assign(globalThis, { print: (...a) => console.log(...a), read, readFile: read, quit: c => process.exit(c || 0), arguments: rest });
for (const k of ['navigator', 'localStorage']) Object.defineProperty(globalThis, k, { value: undefined, writable: true, configurable: true }); // jsc에는 없는 것
await import(pathToFileURL(path.resolve(file)).href);
