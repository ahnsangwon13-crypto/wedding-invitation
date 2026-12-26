import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const rootDir = resolve('.');
const distDir = join(rootDir, 'dist');

function gitConfig(key, fallback) {
  try {
    const val = execFileSync('git', ['config', key], {
      cwd: rootDir,
      encoding: 'utf8',
    }).trim();
    return val || fallback;
  } catch {
    return fallback;
  }
}

const remoteUrl = execFileSync('git', ['remote', 'get-url', 'origin'], {
  cwd: rootDir,
  encoding: 'utf8',
}).trim();

const userName = gitConfig('user.name', 'github-pages-deploy');
const userEmail = gitConfig('user.email', 'deploy@users.noreply.github.com');

const tempDir = mkdtempSync(join(tmpdir(), 'gh-pages-'));
try {
  cpSync(distDir, tempDir, { recursive: true });
  writeFileSync(join(tempDir, '.nojekyll'), '');

  const run = (args) =>
    execFileSync('git', args, { cwd: tempDir, stdio: 'inherit' });

  run(['init']);
  run(['checkout', '-b', 'gh-pages']);
  run(['config', 'user.name', userName]);
  run(['config', 'user.email', userEmail]);
  run(['add', '-A']);
  run(['commit', '-m', 'Deploy to GitHub Pages']);
  run(['push', '--force', remoteUrl, 'gh-pages:gh-pages']);
  console.log('\nDeployed dist/ to origin/gh-pages successfully.');
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
