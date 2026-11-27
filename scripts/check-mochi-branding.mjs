/** Flag newly introduced upstream branding in maintained application/installer sources. */
import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @typedef {{ file: string, line: number, text: string }} BrandingFinding */

/** @param {string} file @param {string} source @returns {BrandingFinding[]} */
export function brandingFindings(file, source) {
  return source.split('\n').flatMap((line, index) => {
    let text = line.replaceAll('Yuvomi/Documents', '');
    if (file === 'server/services/google-drive-storage.js') text = text.replace("const APP_FOLDER_NAME = 'Yuvomi';", '');
    if (file === 'server/db/mochi-migrations.ts') text = text.replace(/AND (?:value|name) = 'Yuvomi'/g, '');
    return text.includes('Yuvomi') ? [{ file, line: index + 1, text: line.trim() }] : [];
  });
}

/** @param {string} root @returns {BrandingFinding[]} */
export function checkBranding(root) {
  /** @type {BrandingFinding[]} */
  const results = [];
  const extensions = new Set(['.js', '.mjs', '.ts', '.json', '.html', '.sh']);
  const skip = ['public/vendor', 'server/migrations', 'server/db/baseline'];
  /** @param {string} directory */
  function walk(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolute = join(directory, entry.name);
      const file = relative(root, absolute).split('\\').join('/');
      if (skip.some(prefix => file === prefix || file.startsWith(prefix + '/') || file.startsWith(prefix + '.'))) continue;
      if (entry.isDirectory()) walk(absolute);
      else if (entry.isFile() && extensions.has(extname(file))) results.push(...brandingFindings(file, readFileSync(absolute, 'utf8')));
    }
  }
  for (const directory of ['public', 'server', 'tools/installer']) walk(join(root, directory));
  return results;
}

function startedAsProgram() {
  if (!process.argv[1]) return false;
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); }
  catch { return false; }
}

if (startedAsProgram()) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const findings = checkBranding(root);
  for (const finding of findings) console.error(`${finding.file}:${finding.line}: upstream branding: ${finding.text}`);
  if (findings.length) process.exitCode = 1;
  else console.log('Mochi branding check passed; compatibility identifiers retained.');
}
