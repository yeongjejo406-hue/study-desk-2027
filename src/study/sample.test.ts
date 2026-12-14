import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parsePack } from './pack';
it('sample pack is valid', () => { const r = parsePack(JSON.parse(readFileSync(new URL('../../public/packs/sample-physics.json', import.meta.url),'utf8'))); if (!r.ok) console.log(r.errors); expect(r.ok).toBe(true); });
