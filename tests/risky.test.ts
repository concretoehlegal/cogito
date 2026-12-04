import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { isRiskyFile } = require('../electron/core/risky.cjs');

test('executáveis, scripts, atalhos e macros pedem confirmação', () => {
  for (const n of ['instalar.exe', 'SETUP.MSI', 'rodar.bat', 'x.cmd', 'script.ps1', 'a.vbs', 'b.js', 'c.hta', 'atalho.lnk', 'site.url',
    'chave.reg', 'app.jar', 'planilha.xlsm', 'texto.docm', 'disco.iso', 'proteção.scr', 'C:\\pasta\\instalar.exe']) {
    assert.equal(isRiskyFile(n), true, n);
  }
});

test('documentos, imagens e textos abrem direto', () => {
  for (const n of ['notas.txt', 'mapa.png', 'regras.pdf', 'livro.docx', 'tabela.xlsx', 'apresentacao.pptx', 'musica.mp3', 'semextensao', '', 'leia.md']) {
    assert.equal(isRiskyFile(n), false, n);
  }
});

test('truques no nome não escondem a extensão', () => {
  assert.equal(isRiskyFile('foto.png.exe'), true);
  assert.equal(isRiskyFile('instalar.exe.'), true);
  assert.equal(isRiskyFile('instalar.exe   '), true);
  assert.equal(isRiskyFile('INSTALAR.ExE'), true);
});
