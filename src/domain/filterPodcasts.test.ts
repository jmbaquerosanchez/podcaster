import { expect, test } from 'vitest';
import { filterPodcasts } from './filterPodcasts';
import type { Podcast } from './podcast';

const clublife = podcast('CLUBLIFE', 'Tiësto');
const songExploder = podcast('Song Exploder', 'Hrishikesh Hirway');
const hastaLaRaiz = podcast('Hasta la Raíz', 'Natalia Lafourcade');
const podcasts = [clublife, songExploder, hastaLaRaiz];

test.for([
  ['part of a title', 'explo', songExploder],
  ['part of an author', 'hirway', songExploder],
  ['another case', 'SONG exploder', songExploder],
  ['no accents, when the author has them', 'tiesto', clublife],
  ['no accents, when the title has them', 'raiz', hastaLaRaiz],
  ['accents that the podcast does not have', 'sóng', songExploder],
  ['spaces at the start and at the end', '  explo ', songExploder],
] as const)('finds a podcast by %s', ([, text, found]) => {
  expect(filterPodcasts(podcasts, text)).toEqual([found]);
});

test('several podcasts keep their order', () => {
  expect(filterPodcasts(podcasts, 'l')).toEqual(podcasts);
});

test.for([
  ['nothing', ''],
  ['only spaces', '   '],
] as const)('with %s, all the podcasts are there', ([, text]) => {
  expect(filterPodcasts(podcasts, text)).toEqual(podcasts);
});

test.for([
  ['is in no podcast', 'jazz'],
  ['is half in the title and half in the author', 'exploder hrishikesh'],
] as const)('a text that %s finds nothing', ([, text]) => {
  expect(filterPodcasts(podcasts, text)).toEqual([]);
});

function podcast(title: string, author: string): Podcast {
  return { id: title, title, author, imageUrl: 'https://example.com/1.png' };
}
