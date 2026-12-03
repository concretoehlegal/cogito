import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANS, REMOTE_FEATURES } from '../src/core/plans.ts';
import { createEntitlements } from '../src/core/entitlements.ts';
import { accountService } from '../src/core/account.ts';

test('1.0: conta local, plano Free, nada remoto liberado', () => {
  assert.deepEqual(accountService.current(), { kind: 'local', signedIn: false });
  const e = accountService.entitlements();
  assert.equal(e.plan, 'free'); assert.equal(e.status, 'local');
  for (const f of REMOTE_FEATURES) assert.equal(e.can(f.id), false, f.id);
  assert.equal(e.remaining('cloud.bytes'), 0);
});

test('só recursos remotos dependem de plano; todos os planos definem os mesmos', () => {
  const ids = REMOTE_FEATURES.map((f) => f.id).sort();
  for (const p of Object.values(PLANS)) assert.deepEqual(Object.keys(p.features).sort(), ids);
  assert.equal(createEntitlements('pro', 'ativa').can('escrever.livros'), false, 'recurso desconhecido: não (os locais nem perguntam)');
});

test('PRO ativo libera; cancelado ou em atraso não; franquia desconta o uso', () => {
  const pro = createEntitlements('pro', 'ativa', { 'cloud.bytes': 1024 });
  assert.equal(pro.can('cloud.sync'), true);
  assert.equal(pro.remaining('cloud.bytes'), PLANS.pro.limits['cloud.bytes'] - 1024);
  for (const s of ['cancelada', 'em-atraso'] as const) {
    const e = createEntitlements('pro', s);
    assert.equal(e.can('cloud.sync'), false, s); assert.equal(e.remaining('cloud.bytes'), 0, s);
  }
});
