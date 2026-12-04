import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(import.meta.dirname, '../src/core/board');

test('motor de quadro: não importa módulos nem extensões (só o Core, a ponte e utilidades)', () => {
  const bad: string[] = [];
  for (const f of fs.readdirSync(DIR)) {
    const src = fs.readFileSync(path.join(DIR, f), 'utf8');
    for (const m of src.matchAll(/(?:import|from)\s*['"]([^'"]+)['"]/g)) {
      if (/(^|\/)(planner|game|components|editor|export|modules)\//.test(m[1]) || /rpgBridge|docTabs/.test(m[1])) bad.push(`${f}: ${m[1]}`);
    }
  }
  assert.deepEqual(bad, []);
});
