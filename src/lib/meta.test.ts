import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { metaDescription, withBrand } from './meta.ts';

const len = (value: string) => [...value].length;

describe('withBrand', () => {
  it('keeps the keyword in front and the brand at the end', () => {
    const title = withBrand('Fotograf für Betriebe im Salzkammergut');
    assert.equal(title, 'Fotograf für Betriebe im Salzkammergut · dcentral');
    assert.ok(len(title) <= 60);
    assert.ok(title.endsWith('· dcentral'));
  });

  it('shortens a long title without dropping the brand', () => {
    const title = withBrand('Eine sehr lange Leistungsbeschreibung die im Browser-Tab keinen Platz mehr hat');
    assert.ok(len(title) <= 60);
    assert.ok(title.endsWith('· dcentral'));
    assert.ok(!title.endsWith(' ·'));
  });
});

describe('metaDescription', () => {
  it('leaves a description in the snippet range untouched', () => {
    const text = 'Fotografie, Film und Aerial, Webdesign und KI aus Grünau im Almtal. Ein Ansprechpartner, ein Netzwerk für Betriebe im Salzkammergut. Von hier. Für mehr.';
    assert.equal(metaDescription(text), text);
    assert.ok(len(text) >= 140 && len(text) <= 160);
  });

  it('cuts a long description on a word boundary', () => {
    const text = metaDescription(`${'Wort '.repeat(50)}Ende`);
    assert.ok(len(text) <= 160);
    assert.ok(!text.endsWith(' '));
  });
});

describe('published titles', () => {
  it('ships a homepage title with the keyword first', () => {
    const seo = JSON.parse(readFileSync(new URL('../content/site/seo.json', import.meta.url), 'utf8'));
    assert.ok(len(seo.defaultTitle) <= 60);
    assert.ok(seo.defaultTitle.startsWith('Fotografie'));
    assert.ok(seo.defaultTitle.endsWith('· dcentral'));
    assert.ok(len(seo.defaultDescription) >= 140 && len(seo.defaultDescription) <= 160);
  });
});
