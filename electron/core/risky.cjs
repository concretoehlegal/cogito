'use strict';
/*
 * COGITO — arquivos que rodam programas quando abertos (1.1-a, SECURITY.md).
 * Anexos de "Todos os arquivos" são abertos pelo programa padrão do Windows. Para executáveis, scripts e atalhos,
 * o app pergunta antes (o padrão é não abrir). A lista cobre o que o Windows executa ao dar dois cliques.
 */
const path = require('node:path');

const RISKY = new Set([
  'exe', 'com', 'scr', 'pif', 'msi', 'msp', 'msix', 'appx', 'appxbundle', 'application', 'appref-ms', 'cpl', 'msc', 'gadget',
  'bat', 'cmd', 'ps1', 'psm1', 'psd1', 'vb', 'vbs', 'vbe', 'js', 'jse', 'mjs', 'wsf', 'wsh', 'ws', 'hta', 'jar', 'py', 'pyw',
  'lnk', 'url', 'scf', 'reg', 'inf', 'library-ms', 'settingcontent-ms', 'diagcab', 'chm', 'sh',
  'docm', 'xlsm', 'pptm', 'dotm', 'xltm', 'potm', 'ppam', 'xlam',
  'iso', 'img', 'vhd', 'vhdx',
]);

/** Abrir este arquivo pode rodar um programa (executável, script, atalho, documento com macro ou imagem de disco)? */
function isRiskyFile(name) {
  const base = path.basename(String(name || '')).toLowerCase().replace(/[\s.]+$/, '');
  const ext = base.includes('.') ? base.slice(base.lastIndexOf('.') + 1) : '';
  return RISKY.has(ext);
}

module.exports = { isRiskyFile };
