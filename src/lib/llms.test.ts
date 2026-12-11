import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { llmsFullTxt, llmsTxt, type LlmsInput } from './llms.ts';

const input: LlmsInput = {
  origin: 'https://www.dcentral.at',
  name: 'dcentral · Lukas Kirschbichler',
  legalName: 'Mag. Lukas Kirschbichler',
  street: 'Am Weiher 4',
  postalCode: '4645',
  city: 'Grünau im Almtal',
  email: 'hallo@dcentral.at',
  phone: '+43 660 40 22 786',
  areaServed: ['Almtal', 'Salzkammergut'],
  services: [{ title: 'Fotografie', slug: 'fotografie', description: 'Echte Bilder aus dem Almtal.', items: ['Porträt'] }],
  cases: [
    { id: 'grafinger', title: 'Hartholz', client: 'Sägewerk Grafinger', year: 2021, summary: 'Fotografie und Film.', body: 'Langer Text.', disciplines: ['Foto'], hidden: false, study: false },
    { id: 'quantiflux', title: 'Demo', client: 'Quantiflux', year: 2026, summary: 'Demo-Inhalte.', disciplines: ['Web'], study: true },
  ],
  films: [{ title: '350 Jahre Hartholz', client: 'Sägewerk Grafinger', year: 2021, duration: '0:30', category: 'Imagefilm', caseId: 'grafinger' }],
};

describe('llmsTxt', () => {
  it('lists the studio, services and public cases, and skips demo studies', () => {
    const text = llmsTxt(input);
    assert.match(text, /Mag\. Lukas Kirschbichler/);
    assert.match(text, /Am Weiher 4, 4645 Grünau im Almtal/);
    assert.match(text, /hallo@dcentral\.at/);
    assert.match(text, /\+43 660 40 22 786/);
    assert.match(text, /https:\/\/www\.dcentral\.at\/fotografie\//);
    assert.match(text, /https:\/\/www\.dcentral\.at\/arbeiten\/grafinger\//);
    assert.match(text, /https:\/\/www\.dcentral\.at\/kontakt\//);
    assert.doesNotMatch(text, /quantiflux/);
  });
});

describe('llmsFullTxt', () => {
  it('includes the case body and the film link', () => {
    const text = llmsFullTxt(input);
    assert.match(text, /Langer Text\./);
    assert.match(text, /350 Jahre Hartholz/);
    assert.doesNotMatch(text, /quantiflux/);
  });
});
