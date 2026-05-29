const BDD_KEYWORDS = ['WHEN', 'GIVEN', 'THEN', 'AND', 'SHALL', 'MUST'];

export function highlightBDD(html: string): string {
  let result = html;
  for (const kw of BDD_KEYWORDS) {
    const regex = new RegExp(`<strong>${kw}</strong>`, 'g');
    result = result.replace(
      regex,
      `<strong class="bdd-keyword bdd-${kw.toLowerCase()}">${kw}</strong>`
    );
  }
  return result;
}
