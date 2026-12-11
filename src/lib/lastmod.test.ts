import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lastmodFor } from './lastmod.mjs';

const day = /^\d{4}-\d{2}-\d{2}$/;

describe('lastmodFor', () => {
  it('reads the committed impressum date instead of the deploy day', () => {
    assert.equal(lastmodFor('https://www.dcentral.at/impressum/'), '2026-09-27');
  });

  it('keeps bildnachweis on its own commit day', () => {
    assert.equal(lastmodFor('https://www.dcentral.at/bildnachweis/'), '2026-11-24');
  });

  it('omits pages that are not in the table', () => {
    assert.equal(lastmodFor('https://www.dcentral.at/there-is-no-such-page/'), undefined);
  });

  it('does not stamp every URL with one date', () => {
    const dates = ['/', '/impressum/', '/bildnachweis/', '/kontakt/'].map((path) =>
      lastmodFor(`https://www.dcentral.at${path}`),
    );
    for (const value of dates) assert.match(value ?? '', day);
    assert.ok(new Set(dates).size > 1);
  });
});
