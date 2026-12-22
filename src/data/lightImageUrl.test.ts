import { expect, test } from 'vitest';
import { lightImageUrl } from './lightImageUrl';

const image =
  'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/05/7b/mza_12324100546486323942.jpg';

test.for(['170x170bb.png', '600x600bb.jpg'])(
  'asks for an image that Apple gives as %s in WebP at 340 pixels',
  (ending) => {
    expect(lightImageUrl(`${image}/${ending}`)).toBe(`${image}/340x340bb.webp`);
  },
);

test.for([
  'https://example.com/cover.png',
  'https://example.com/170x170bb.png/cover.png',
  'https://example.com/170x170bb.png?size=large',
  'https://example.com/cover-170x170bb.png',
])('leaves %s as it is, because it does not have the expected shape', (url) => {
  expect(lightImageUrl(url)).toBe(url);
});
