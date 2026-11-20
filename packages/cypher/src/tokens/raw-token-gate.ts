/*
 * Raw design-value detection for component sources — a pure function so
 * the checker can prove that every syntax it claims to ban fails loudly.
 *
 * A `TODO(token): allow <value>` marker is the narrow escape hatch for a
 * value with no equivalent semantic token. Every listed occurrence must
 * have a matching literal, so stale markers fail and the exception set can
 * only shrink.
 */

const RAW_HEX = /(?<![a-z0-9])#[0-9a-f]{3}(?:[0-9a-f]{3}(?:[0-9a-f]{2})?)?(?![0-9a-f])/gi;
const RAW_PX = /(?<![a-z0-9.])(?:\d+(?:\.\d+)?|\.\d+)px(?![a-z0-9])/gi;
const TOKEN_TODO = /TODO\(token\): allow ([^\n]*)/g;

function withoutComments(text: string): string {
  let clean = '';
  let quote: "'" | '"' | '`' | undefined;
  let blockComment = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (blockComment) {
      if (char === '*' && next === '/') {
        blockComment = false;
        i += 1;
      } else if (char === '\n') {
        clean += char;
      }
      continue;
    }

    if (quote) {
      clean += char;
      if (char === '\\') {
        clean += next ?? '';
        i += 1;
      } else if (char === quote) {
        quote = undefined;
      }
      continue;
    }

    if (char === '/' && next === '/') {
      const newline = text.indexOf('\n', i + 2);
      if (newline === -1) break;
      clean += '\n';
      i = newline;
    } else if (char === '/' && next === '*') {
      blockComment = true;
      i += 1;
    } else {
      clean += char;
      if (char === "'" || char === '"' || char === '`') quote = char;
    }
  }

  return clean;
}

export function findRawTokenValues(text: string): string[] {
  const offenders = withoutComments(text)
    .split('\n')
    .flatMap((line, index) =>
      [RAW_HEX, RAW_PX].flatMap((pattern) =>
        Array.from(line.matchAll(pattern), (match) => ({ line: index + 1, value: match[0] })),
      ),
    );

  for (const marker of text.matchAll(TOKEN_TODO)) {
    const markerLine = text.slice(0, marker.index).split('\n').length;
    const allowances = [RAW_HEX, RAW_PX].flatMap((pattern) =>
      Array.from((marker[1] ?? '').matchAll(pattern), (match) => match[0]),
    );
    for (const allowance of allowances) {
      const offender = offenders.findIndex(({ value }) => value === allowance);
      if (offender === -1) {
        offenders.push({ line: markerLine, value: `unused TODO(token): ${allowance}` });
      } else {
        offenders.splice(offender, 1);
      }
    }
  }

  return offenders.map(({ line, value }) => `${line}:${value}`);
}
