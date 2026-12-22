import { expect, test, vi } from 'vitest';
import { imageUrls } from './imageUrls';

const image =
  'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/05/7b/mza_12324100546486323942.jpg';

test.for(['170x170bb.png', '600x600bb.jpg'])(
  'asks for an image that Apple gives as %s in WebP at 340 pixels, keeping that one in case it fails',
  (ending) => {
    expect(imageUrls(`${image}/${ending}`)).toEqual({
      imageUrl: `${image}/340x340bb.webp`,
      fallbackImageUrl: `${image}/${ending}`,
    });
  },
);

test.for([
  'https://example.com/cover.png',
  'https://example.com/170x170bb.png/cover.png',
  'https://example.com/170x170bb.png?size=large',
  'https://example.com/cover-170x170bb.png',
])(
  'leaves %s as it is, and warns, because it does not have the expected shape',
  (url) => {
    const warned = vi.spyOn(console, 'warn').mockReturnValue();

    expect(imageUrls(url)).toEqual({ imageUrl: url });
    expect(warned).toHaveBeenCalledExactlyOnceWith(
      'An image of Apple does not have the expected URL',
      { url },
    );
  },
);
