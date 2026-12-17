import test from 'node:test';
import assert from 'node:assert/strict';
import { releaseState, renderReleaseActions } from '../src/release-actions.js';
import { fillDownload, linuxDownload, windowsDownload, selectDownloadVariant } from './download-page.mjs';
import { ANY_INSTALLER, isInstallerFileName, linuxPackageName, releaseAssetUrl } from './installer-name.mjs';

const REPO = 'https://github.com/Radovar-com/codevalanche-desktop-releases/releases/download';
const windows = { siteId: 'codevalanche', platform: 'windows', architecture: 'x64', releaseId: '1.1.86', artifactId: 'windows-x64-setup', qualified: true,
  targetUrl: `${REPO}/v1.1.86/Codevalanche-Setup-1.1.86.exe`, display: { version: '1.1.86', fileName: 'Codevalanche-Setup-1.1.86.exe', sizeBytes: 366804079, sha256: 'a'.repeat(64) } };
const linux = { siteId: 'codevalanche', platform: 'linux', architecture: 'x64', releaseId: '1.1.86', artifactId: 'linux-x64-deb', qualified: true,
  targetUrl: `${REPO}/v1.1.86/codevalanche_1.1.86_amd64.deb`, display: { version: '1.1.86', fileName: 'codevalanche_1.1.86_amd64.deb', sizeBytes: 376542003, sha256: 'b'.repeat(64) } };
const manifest = assets => ({ version: 1, gatewayBaseUrl: 'https://codevalanche.com/download-redirect/v1', allowedOrigins: ['https://github.com'], assets });
const ubuntu = { userAgent: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0', platform: 'Linux x86_64' };

test('the Linux package has its own name and is counted with the Windows installers', () => {
  assert.equal(linuxPackageName('1.1.86'), 'codevalanche_1.1.86_amd64.deb');
  assert.equal(isInstallerFileName('1.1.86', 'codevalanche_1.1.86_amd64.deb'), true);
  assert.equal(isInstallerFileName('1.1.86', 'codevalanche_1.1.85_amd64.deb'), false);
  assert.match('codevalanche_1.1.86_amd64.deb', ANY_INSTALLER);
  assert.doesNotMatch('codevalanche_1.1.86_arm64.deb', ANY_INSTALLER);
  assert.equal(releaseAssetUrl('Radovar-com/codevalanche-desktop-releases', '1.1.86', 'codevalanche_1.1.86_amd64.deb'), linux.targetUrl);
});

test('without a Linux package the site shows only Windows, with one the Linux card is filled', () => {
  const page = '<a href="#download" data-fill-download>W</a><span data-fill="version"></span><!-- download:linux --><a href="#download" data-fill-linux-card>L</a><code data-fill="linux-install-command"></code><!-- /download:linux -->';
  const onlyWindows = manifest([windows]);
  assert.equal(linuxDownload(onlyWindows), null);
  const without = fillDownload(selectDownloadVariant(page, windowsDownload(onlyWindows)), windowsDownload(onlyWindows));
  assert.doesNotMatch(without, /linux|data-fill-linux/i);
  const both = manifest([windows, linux]);
  const filled = fillDownload(page, windowsDownload(both), { linux: linuxDownload(both) });
  assert.match(filled, /href="\/download\/started\/\?platform=linux-x64" data-download-platform="linux"/);
  assert.match(filled, /sudo apt install \.\/codevalanche_1\.1\.86_amd64\.deb/);
  assert.doesNotMatch(filled, /download:linux/);
  assert.throws(() => linuxDownload(manifest([windows, { ...linux, targetUrl: `${REPO}/v1.1.86/Codevalanche-Setup-1.1.86.exe`, display: { ...linux.display, fileName: 'Codevalanche-Setup-1.1.86.exe' } }])), /not the installer name/);
});

test('a Linux x86_64 visitor gets the Linux download; ARM Linux and other systems do not', () => {
  const both = manifest([windows, linux]);
  assert.equal(releaseState(both, ubuntu).linux?.artifactId, 'linux-x64-deb');
  assert.equal(releaseState(both, ubuntu).primary, null);
  for (const visitor of [{ userAgent: 'Mozilla/5.0 (X11; Linux aarch64)', platform: 'Linux aarch64' }, { userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile', platform: 'Linux armv8l' }, { userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 15000.0.0)', platform: 'Linux x86_64' }])
    assert.equal(releaseState(both, visitor).linux, null, JSON.stringify(visitor));
  assert.equal(releaseState(manifest([windows]), ubuntu).linux, null);
  const link = { dataset: {}, textContent: '', append(node) { this.textContent += node.textContent ?? ''; } };
  link.ownerDocument = { createElement: () => ({ className: '', innerHTML: '' }), createTextNode: text => ({ textContent: text }) };
  const document = { documentElement: { lang: 'en' }, querySelector: () => null, querySelectorAll: selector => selector === 'a[data-release-primary]' ? [link] : [] };
  renderReleaseActions(document, both, ubuntu);
  assert.equal(link.dataset.downloadPlatform, 'linux');
  assert.equal(link.href, '/download/started/?platform=linux-x64');
  assert.equal(link.textContent, 'Download for Linux');
});
