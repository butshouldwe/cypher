import { parseListOfComponentValues } from '@csstools/css-parser-algorithms';
import { tokenize, TokenType } from '@csstools/css-tokenizer';

// The contract allows only corpus-observed CSS syntax (see themes/schema.md).
// Function starts and their closing parentheses are represented by function nodes.
const functions = new Set([
  'clamp',
  'color-mix',
  'cubic-bezier',
  'linear-gradient',
  'radial-gradient',
  'repeating-linear-gradient',
  'repeating-radial-gradient',
  'rgba',
  'var',
]);
const tokenTypes = new Set([
  TokenType.Comma,
  TokenType.Dimension,
  TokenType.Hash,
  TokenType.Ident,
  TokenType.Number,
  TokenType.Percentage,
  TokenType.String,
]);

const significant = (nodes) =>
  nodes.filter((node) => node.type !== 'whitespace' && node.type !== 'comment');
const functionName = (node) =>
  node.name[4].value.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
const isVar = (node) => node.type === 'function' && functionName(node) === 'var';
const isToken = (node, type) => node.type === 'token' && node.value[0] === type;
const lowercaseHex = /^#[0-9a-f]{6}$/;
const hexRule = 'expected lowercase #rrggbb';
const fallbackRule = 'expected var(--cy-*) without a fallback';

function readReference(node) {
  const args = significant(node.value);
  if (args.length !== 1 || !isToken(args[0], TokenType.Ident)) return undefined;
  const name = args[0].value[4].value;
  return name.startsWith('--cy-') && name.length > '--cy-'.length ? name : undefined;
}

function checkNodes(nodes, refs) {
  for (const node of nodes) {
    if (node.type === 'token') {
      if (!tokenTypes.has(node.value[0])) return `CSS token ${node.value[0]} is not allowed`;
      if (isToken(node, TokenType.Hash) && !lowercaseHex.test(node.value[1])) return hexRule;
    } else if (node.type === 'function') {
      const name = functionName(node);
      if (!functions.has(name)) return `CSS function ${name}() is not allowed`;
      if (name === 'var') {
        const ref = readReference(node);
        if (!ref) return fallbackRule;
        refs.push(ref);
      } else {
        const error = checkNodes(significant(node.value), refs);
        if (error) return error;
      }
    } else {
      return 'CSS blocks are not allowed';
    }
  }
  return undefined;
}

function isRgba([node, ...rest]) {
  if (rest.length) return false;
  if (node.type !== 'function' || functionName(node) !== 'rgba') return false;
  const args = significant(node.value);
  return (
    args.length === 7 &&
    args.every((arg, i) =>
      i % 2 === 0
        ? isToken(arg, TokenType.Number) && Number.isFinite(arg.value[4].value)
        : isToken(arg, TokenType.Comma),
    )
  );
}

export const cssTypes = new Set([
  'CSS string',
  'CSS string with embedded references',
  'color',
  'color with rgba',
  'color or reference',
  'font family or reference',
]);

// Resolve decoded references against the exact, case-sensitive same-theme token names.
// A syntactically valid CSS value is never rewritten or used as output by this check.
export function validateCss(type, css, path, { targets, fail }) {
  let malformed = false;
  const options = { onParseError: () => (malformed = true) };
  const nodes = significant(parseListOfComponentValues(tokenize({ css }, options), options));
  if (malformed || !nodes.length)
    return fail(path, 'expected a non-empty CSS value without parse errors');
  const refs = [];
  const syntaxError = checkNodes(nodes, refs);
  if (syntaxError) return fail(path, syntaxError);
  const whole = nodes.length === 1 && isVar(nodes[0]);
  const aliases = type === 'color or reference' || type === 'font family or reference';
  if (refs.length && !(whole ? aliases : type === 'CSS string with embedded references')) {
    return fail(path, 'var(--cy-*) is not allowed here');
  }
  for (const ref of refs) {
    if (!targets.has(ref)) fail(path, `unknown token reference ${ref}`);
    else if (targets.get(ref) === path) fail(path, `reference ${ref} must name another token`);
  }
  // Standalone hex is read verbatim by emitters, so trivia is not allowed here.
  if (nodes.length === 1 && isToken(nodes[0], TokenType.Hash) && nodes[0].value[1] === css) return;
  if (type === 'color') fail(path, hexRule);
  if (type === 'color with rgba' && !isRgba(nodes)) fail(path, `${hexRule} or rgba()`);
  if (type === 'color or reference' && !whole) fail(path, `${hexRule} or var(--cy-*)`);
}
