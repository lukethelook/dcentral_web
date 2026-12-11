import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { breadcrumbLd, creativeWorkLd, isoDuration, videoObjectLd } from './schema.ts';

describe('breadcrumbLd', () => {
  it('numbers every crumb and keeps the canonical slash', () => {
    const ld = breadcrumbLd('https://www.dcentral.at', [
      { name: 'Start', path: '/' },
      { name: 'Fotografie', path: '/fotografie/' },
    ]);
    assert.equal(ld['@type'], 'BreadcrumbList');
    assert.equal(ld.itemListElement[1].position, 2);
    assert.equal(ld.itemListElement[1].item, 'https://www.dcentral.at/fotografie/');
  });
});

describe('creativeWorkLd', () => {
  it('uses only the client, year and disciplines that were passed in', () => {
    const ld = creativeWorkLd({
      origin: 'https://www.dcentral.at',
      path: '/arbeiten/grafinger/',
      title: '350 Jahre Hartholz, neu ins Bild gesetzt',
      description: 'Fotografie und Film für das Sägewerk.',
      client: 'Sägewerk Grafinger',
      year: 2021,
      disciplines: ['Film & Aerial', 'Foto'],
      image: '/images/cases/grafinger/cover.webp',
    });
    assert.equal(ld['@type'], 'CreativeWork');
    assert.equal(ld.copyrightYear, 2021);
    assert.equal(ld.about.name, 'Sägewerk Grafinger');
    assert.equal(ld.keywords, 'Film & Aerial, Foto');
    assert.equal(ld.url, 'https://www.dcentral.at/arbeiten/grafinger/');
    assert.equal(ld.creator['@id'], 'https://www.dcentral.at/#business');
  });
});

describe('videoObjectLd', () => {
  it('stays absent when only a production year is known', () => {
    assert.equal(videoObjectLd({
      name: '350 Jahre Hartholz',
      description: 'Imagefilm für das Sägewerk Grafinger.',
      thumbnailUrl: 'https://www.dcentral.at/images/cases/grafinger/showcase/poster.webp',
      uploadDate: '2021',
    }), null);
  });

  it('emits a complete VideoObject once a real date is stored', () => {
    const ld = videoObjectLd({
      name: '350 Jahre Hartholz',
      description: 'Imagefilm für das Sägewerk Grafinger.',
      thumbnailUrl: 'https://www.dcentral.at/poster.webp',
      uploadDate: '2021-05-12',
      embedUrl: 'https://www.youtube-nocookie.com/embed/0UP930i5lvg',
      duration: isoDuration('0:30'),
    });
    assert.ok(ld);
    assert.equal(ld?.['@type'], 'VideoObject');
    assert.equal(ld?.uploadDate, '2021-05-12');
    assert.equal(ld?.duration, 'PT30S');
  });

  it('turns clock times into ISO durations', () => {
    assert.equal(isoDuration('3:07'), 'PT3M7S');
    assert.equal(isoDuration(''), null);
    assert.equal(isoDuration('lang'), null);
  });
});
