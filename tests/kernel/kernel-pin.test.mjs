/*
 * Studio checks use @linked.archi/kernel from the public npm registry at the exact version in package.json
 * (SReq 9.5, SD-7).
 */
import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));

it('installs the kernel from the public npm registry, pinned to one exact version', () => {
  const version = read('package.json').devDependencies['@linked.archi/kernel'];
  expect(version).toMatch(/^\d+\.\d+\.\d+$/);
  const locked = read('package-lock.json').packages['node_modules/@linked.archi/kernel'];
  expect([locked.version, locked.resolved]).toEqual([version, `https://registry.npmjs.org/@linked.archi/kernel/-/kernel-${version}.tgz`]);
  expect(read('node_modules/@linked.archi/kernel/package.json').version).toBe(version);
});
