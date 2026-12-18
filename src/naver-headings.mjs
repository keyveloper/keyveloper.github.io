// Accept a literal quote bar as well as SmartEditor's blockquote element.
export const naverQuoteBar = /^[|│]\s*(?=\d+\.)/;

export function numberedHeadingLevel(markdown, {explicitHeading = false} = {}) {
  if (/[\r\n]/.test(markdown)) return 0;
  const text = markdown.replace(/[\u200b\ufeff]/g, "").replace(/\*\*/g, "").trim();
  const title = text.replace(naverQuoteBar, "");
  const match = /^(\d{1,2}(?:\.\d{1,2}){1,2})(?:\.(?!\d)\s*|\s+|$)(.*)$/.exec(title);
  if (!match) return title !== text && /^\d+\.(?!\d)/.test(title) ? 2 : 0;

  // Dates, units and worked arithmetic examples also start with dotted numbers.
  const [, number, label] = match;
  if (/^\d{2}\.\d{2}\.\d{2}$/.test(number) || /^0\d\./.test(number)) return 0;
  if (!explicitHeading) {
    if (/^(?:[,=+*/%~]|->)|\s->\s/.test(label)) return 0;
    if (/^(?:[kmgt]i?b|ms|kg|버전|version)$/i.test(label)) return 0;
  }
  // Section depth is absolute. A post starting with 1.1 still starts at H3.
  return number.split(".").length + 1;
}

// The editor can place hashtags and invisible spacer paragraphs before a
// duplicate of the page title. Never search past actual article content.
export function stripLeadingNaverTitle(body, title) {
  const lines = body.split(/\r?\n/);
  const first = lines.findIndex(line => {
    const text = line.replace(/[\u200b\ufeff]/g, "").trim();
    return text && !/^(?:#[^#\s]+(?:\s+|$))+$/.test(text) && !/^\*{4}$/.test(text);
  });
  if (first < 0) return body;
  const heading = /^(?:#{1,6}|>)\s+(.+)$/.exec(lines[first]);
  const normalize = text => text.replace(/[\u200b\ufeff]/g,"").replace(/\s+/g," ").trim().normalize("NFKC");
  if (!heading || normalize(heading[1]) !== normalize(title)) return body;
  if (lines[first].startsWith(">") && lines[first + 1]?.startsWith(">")) return body;
  lines.splice(first, 1);
  return lines.join("\n");
}
