interface SharePreviewProps {
  title: string;
  /** Only text: a tag would be read as it is written. */
  description: string;
  imageUrl?: string;
}

/**
 * What the search engines and the preview of a shared link show of a view. React puts it in the head
 * of the page, and takes it away with the view. The title of the page is the one of `ViewHeading`.
 */
export function SharePreview({
  title,
  description,
  imageUrl,
}: SharePreviewProps) {
  const summary = description
    // In the HTML that arrives, the browser changes some line breaks. React would not recognize its
    // tag and would add another one.
    .replace(/\s+/g, ' ')
    .trim()
    // The previews show a couple of lines, and some episodes come with pages of text. With "u", an
    // emoji is not cut in half.
    .replace(/^(.{200}).+$/u, '$1…');

  return (
    <>
      <meta name="description" content={summary} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={summary} />
      {imageUrl && <meta property="og:image" content={imageUrl} />}
    </>
  );
}
