/** The title of a page and what it says of itself to other sites, as the server sends them. */
export async function headTags(response: Response) {
  const [head = ''] = (await response.text()).split('</head>');
  return head.match(
    /<title>[^<]*<\/title>|<meta (?:name="description"|property="og:)[^>]*>/g,
  );
}
