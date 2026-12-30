#!/usr/bin/env node
/**
 * 零依赖微信跨端打包体检脚本（Wave 6）
 * 用法：node scripts/build-wx-package.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WX_DIR = path.join(ROOT, 'wechat-miniprogram');
const LIMIT_BYTES = 4 * 1024 * 1024; // 微信小游戏 4 MB 首包上限

const checks = [];
function ok(name, cond, detail = '') {
  checks.push({ name, pass: !!cond, detail });
}

function walkSize(dir) {
  let bytes = 0;
  let files = 0;
  if (!fs.existsSync(dir)) return { bytes, files };
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      const sub = walkSize(p);
      bytes += sub.bytes;
      files += sub.files;
    } else if (ent.isFile()) {
      bytes += fs.statSync(p).size;
      files++;
    }
  }
  return { bytes, files };
}

function checkJsSyntax(filePath, label) {
  try {
    execFileSync(process.execPath, ['--check', filePath], { stdio: 'pipe' });
    ok(label, true);
  } catch (err) {
    ok(label, false, String(err.stderr || err.message || err).trim().slice(0, 200));
  }
}

// 1. 校验 index.html
const htmlPath = path.join(ROOT, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/i);
ok('INDEX_INLINE_SCRIPT_FOUND', !!scriptMatch);
if (scriptMatch) {
  const tmpJs = path.join(os.tmpdir(), 'sd_wx_check_' + process.pid + '.js');
  fs.writeFileSync(tmpJs, scriptMatch[1], 'utf8');
  try {
    checkJsSyntax(tmpJs, 'INDEX_JS_SYNTAX');
  } finally {
    fs.rmSync(tmpJs, { force: true });
  }
}

const arrows = (html.match(/[\u2190-\u21FF]/g) || []).length;
const circled = (html.match(/[\u2460-\u24FF]/g) || []).length;
const emojis = (html.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length;
ok('ZERO_FORBIDDEN_GLYPHS', arrows === 0 && circled === 0 && emojis === 0, `arrow=${arrows} circled=${circled} emoji=${emojis}`);

const ids = new Set([...html.matchAll(/\bid="([a-zA-Z0-9_-]+)"/g)].map(m => m[1]));
const refs = new Set([...html.matchAll(/\$\('([a-zA-Z0-9_-]+)'\)/g)].map(m => m[1]));
const missingIds = [...refs].filter(r => !ids.has(r)).sort();
ok('ZERO_MISSING_DOM_IDS', missingIds.length === 0, missingIds.join(','));

ok('GAME_URL_INTACT', html.includes("GAME_URL='https://dungeon.myskme.com/'"));
ok('CLOUD_API_INTACT', html.includes("CLOUD_API='https://play.myskme.com/api/game'"));
ok('POSTER_QR_COORDS_INTACT', html.includes('POSTER_QR_X=770') && html.includes('POSTER_QR_Y=1132') && html.includes('POSTER_QR_MOD=5'));
ok('SD3_ROOM_PROTOCOL_READY', html.includes('encodeRoomPacket') && html.includes('decodeRoomPacket') && html.includes('encodeRoomReport') && html.includes('decodeRoomReport'));

// 2. 校验 sw.js
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const cacheMatch = sw.match(/const\s+CACHE\s*=\s*['"]([^'"]+)['"]/);
ok('SW_CACHE_DECLARED', !!cacheMatch, cacheMatch ? cacheMatch[1] : 'missing');
ok('SW_V2_EXCLUDED', sw.includes('/v2') || sw.includes('./v2'));
checkJsSyntax(path.join(ROOT, 'sw.js'), 'SW_JS_SYNTAX');

// 3. 校验 wechat-miniprogram 壳工程
const wxJsonFiles = ['app.json', 'project.config.json', 'sitemap.json', path.join('pages', 'index', 'index.json')];
for (const rel of wxJsonFiles) {
  const fp = path.join(WX_DIR, rel);
  try {
    JSON.parse(fs.readFileSync(fp, 'utf8'));
    ok('WX_JSON_' + rel.replace(/[^a-zA-Z0-9]+/g, '_').toUpperCase(), true);
  } catch (err) {
    ok('WX_JSON_' + rel, false, err.message);
  }
}
checkJsSyntax(path.join(WX_DIR, 'app.js'), 'WX_JS_APP');
checkJsSyntax(path.join(WX_DIR, 'pages', 'index', 'index.js'), 'WX_JS_INDEX');
const wxIndexJs = fs.readFileSync(path.join(WX_DIR, 'pages', 'index', 'index.js'), 'utf8');
ok('WX_DEEP_LINKS_READY', ['challenge', 'room', 'report', 'mode'].every(k => wxIndexJs.includes('options.' + k)));

// 4. 统计首包体积对比 4 MB 限制
const assetsInfo = walkSize(path.join(ROOT, 'assets'));
const coreFiles = ['index.html', 'sw.js', 'manifest.webmanifest', 'app-icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
let coreBytes = 0;
for (const f of coreFiles) {
  const fp = path.join(ROOT, f);
  if (fs.existsSync(fp)) coreBytes += fs.statSync(fp).size;
}
const wxInfo = walkSize(WX_DIR);
const totalBytes = assetsInfo.bytes + coreBytes + wxInfo.bytes;
const mb = n => (n / (1024 * 1024)).toFixed(2) + ' MB';
ok('WX_INITIAL_PACKAGE_UNDER_4MB', totalBytes < LIMIT_BYTES, `${mb(totalBytes)} / 4.00 MB`);

console.log('=== MYSKME 星徒地牢 · 微信跨端打包体检报告 ===');
console.log(`核心入口: ${mb(coreBytes)} | 美术资源 (${assetsInfo.files} 文件): ${mb(assetsInfo.bytes)} | 微信壳工程 (${wxInfo.files} 文件): ${mb(wxInfo.bytes)} | 总计: ${mb(totalBytes)}`);
for (const c of checks) {
  console.log(`[${c.pass ? 'PASS' : 'FAIL'}] ${c.name}${c.detail ? ' — ' + c.detail : ''}`);
}
const fails = checks.filter(c => !c.pass);
console.log(`汇总: 通过 ${checks.length - fails.length} / 失败 ${fails.length}`);
process.exit(fails.length ? 1 : 0);
