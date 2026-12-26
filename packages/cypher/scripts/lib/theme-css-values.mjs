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
export const parseComponents = (css, options) =>
  significant(parseListOfComponentValues(tokenize({ css }, options), options));
const functionName = (node) =>
  node.name[4].value.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
const isVar = (node) => node.type === 'function' && functionName(node) === 'var';
const isToken = (node, type) => node.type === 'token' && node.value[0] === type;
export const lowercaseHex = /^#[0-9a-f]{6}$/;
const hexRule = 'expected lowercase #rrggbb';
const fallbackRule = 'expected var(--cy-*) without a fallback';

const densityLengthUnits = ['px', 'rem', 'em'];

function isNonNegativeDimension(token, units) {
  return (
    token?.[0] === TokenType.Dimension &&
    Number.isFinite(token[4].value) &&
    token[4].value >= 0 &&
    units.includes(token[4].unit.toLowerCase())
  );
}

export function isDensityLength(css, form) {
  if (form !== 'length' && form !== 'length-or-clamp') return false;
  let malformed = false;
  const tokens = tokenize({ css }, { onParseError: () => (malformed = true) }).filter(
    ([kind]) => ![TokenType.Whitespace, TokenType.EOF, TokenType.Comment].includes(kind),
  );
  if (malformed) return false;
  if (tokens.length === 1) return isNonNegativeDimension(tokens[0], densityLengthUnits);
  if (form !== 'length-or-clamp' || tokens.length !== 7) return false;

  const [start, lower, firstComma, preferred, secondComma, upper, end] = tokens;
  return (
    start[0] === TokenType.Function &&
    start[4].value.toLowerCase() === 'clamp' &&
    firstComma[0] === TokenType.Comma &&
    secondComma[0] === TokenType.Comma &&
    end[0] === TokenType.CloseParen &&
    isNonNegativeDimension(lower, densityLengthUnits) &&
    isNonNegativeDimension(preferred, ['vw']) &&
    isNonNegativeDimension(upper, densityLengthUnits)
  );
}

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

function commaChannels(args, count, type) {
  if (
    args.length !== count * 2 - 1 ||
    !args.every((arg, i) =>
      i % 2 === 0
        ? arg?.[0] === type && Number.isFinite(arg[4].value)
        : arg?.[0] === TokenType.Comma,
    )
  )
    return undefined;
  return args.filter((_, i) => i % 2 === 0).map((arg) => arg[4].value);
}

// Composites also accept percentage alpha and homogeneous percentage RGB
// channels. Standalone colors stay numeric so emitters can read them directly.
export function readRgbaChannels(args, composite = false) {
  const type =
    composite && args[0]?.[0] === TokenType.Percentage ? TokenType.Percentage : TokenType.Number;
  // Alpha can be a number regardless of the RGB channel type.
  const rgb = commaChannels(args.slice(0, 5), 3, type);
  const alpha = args[6];
  if (
    !rgb ||
    args.length !== 7 ||
    args[5]?.[0] !== TokenType.Comma ||
    !(alpha?.[0] === TokenType.Number || (composite && alpha?.[0] === TokenType.Percentage)) ||
    !Number.isFinite(alpha[4].value)
  )
    return undefined;
  return [...rgb, alpha[4].value];
}

const onlyTokens = (nodes) => nodes.map((node) => (node.type === 'token' ? node.value : undefined));

export function numericRgba([node, ...rest]) {
  if (rest.length || node?.type !== 'function' || functionName(node) !== 'rgba') return undefined;
  if (node.endToken[0] !== TokenType.CloseParen) return undefined;
  return readRgbaChannels(onlyTokens(significant(node.value)));
}

export function isRgbTriplet(css) {
  const tokens = onlyTokens(parseComponents(css));
  return Boolean(
    commaChannels(tokens, 3, TokenType.Number) ?? commaChannels(tokens, 3, TokenType.Percentage),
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

const parseError = 'expected a non-empty CSS value without parse errors';

// Resolve decoded references against the exact, case-sensitive same-theme token names.
function checkReferences(type, refs, whole, path, { targets, fail }) {
  const aliases = type === 'color or reference' || type === 'font family or reference';
  if (refs.length && !(whole ? aliases : type === 'CSS string with embedded references')) {
    return fail(path, 'var(--cy-*) is not allowed here');
  }
  let valid = true;
  for (const ref of refs) {
    if (!targets.has(ref)) {
      fail(path, `unknown token reference ${ref}`);
      valid = false;
    } else if (targets.get(ref).path === path) {
      fail(path, `reference ${ref} must name another token`);
      valid = false;
    }
  }
  return valid;
}

// Keep shared CSS diagnostics and reference policy without building a recursive
// CSS component tree for the composites. The closed parser checks positions.
export function validateCompositeSyntax(type, css, path, context) {
  const { fail } = context;
  let malformed = false;
  const tokens = tokenize({ css }, { onParseError: () => (malformed = true) }).filter(
    ([kind]) => ![TokenType.Whitespace, TokenType.EOF, TokenType.Comment].includes(kind),
  );
  if (malformed || !tokens.length) return fail(path, parseError);

  const refs = [];
  let depth = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const [kind, spelling, , , data] = tokens[i];
    if (kind === TokenType.Function) {
      const name = data.value.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
      if (!functions.has(name)) return fail(path, `CSS function ${name}() is not allowed`);
      if (name === 'var') {
        const argument = tokens[i + 1];
        const close = tokens[i + 2];
        if (!close && argument?.[0] === TokenType.Ident) return fail(path, parseError);
        const ref = argument?.[0] === TokenType.Ident ? argument[4].value : '';
        if (
          !ref.startsWith('--cy-') ||
          ref.length === '--cy-'.length ||
          close?.[0] !== TokenType.CloseParen
        )
          return fail(path, fallbackRule);
        refs.push(ref);
        i += 2;
      } else {
        depth += 1;
      }
    } else if (kind === TokenType.CloseParen) {
      depth -= 1;
      if (depth < 0) return fail(path, parseError);
    } else if ([TokenType.OpenParen, TokenType.OpenSquare, TokenType.OpenCurly].includes(kind)) {
      return fail(path, 'CSS blocks are not allowed');
    } else if (!tokenTypes.has(kind)) {
      return fail(path, `CSS token ${kind} is not allowed`);
    } else if (kind === TokenType.Hash && !lowercaseHex.test(spelling)) {
      return fail(path, hexRule);
    } else if (
      [TokenType.Number, TokenType.Percentage, TokenType.Dimension].includes(kind) &&
      !Number.isFinite(data.value)
    ) {
      return fail(path, 'expected finite CSS numbers');
    }
  }
  if (depth) return fail(path, parseError);
  return checkReferences(type, refs, tokens.length === 3 && refs.length === 1, path, context);
}

function isControlTracking([node, ...rest]) {
  if (!node || rest.length) return false;
  return (
    (isToken(node, TokenType.Ident) && node.value[4].value.toLowerCase() === 'normal') ||
    (isToken(node, TokenType.Number) && node.value[4].value === 0) ||
    (isToken(node, TokenType.Dimension) &&
      Number.isFinite(node.value[4].value) &&
      densityLengthUnits.includes(node.value[4].unit.toLowerCase()))
  );
}

const reservedFamilyWords = new Set([
  'initial',
  'inherit',
  'unset',
  'revert',
  'revert-layer',
  'default',
]);
const genericFamilies = new Set([
  'serif',
  'sans-serif',
  'cursive',
  'fantasy',
  'monospace',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'math',
  'emoji',
  'fangsong',
]);

function isFontFamilyList(nodes) {
  const families = [[]];
  for (const node of nodes) {
    if (isToken(node, TokenType.Comma)) families.push([]);
    else families.at(-1).push(node);
  }
  for (const family of families) {
    const [first] = family;
    if (!first) return false;
    if (family.length === 1 && isToken(first, TokenType.String)) continue;
    for (const node of family) {
      if (!isToken(node, TokenType.Ident)) return false;
      const word = node.value[4].value.toLowerCase();
      if (reservedFamilyWords.has(word) || (family.length > 1 && genericFamilies.has(word))) {
        return false;
      }
    }
  }
  return true;
}

// A syntactically valid CSS value is never rewritten or used as output by this check.
export function validateCss(type, css, path, context) {
  const { fail } = context;
  let malformed = false;
  const options = { onParseError: () => (malformed = true) };
  const nodes = parseComponents(css, options);
  if (malformed || !nodes.length) return fail(path, parseError);
  const refs = [];
  const syntaxError = checkNodes(nodes, refs);
  if (syntaxError) return fail(path, syntaxError);
  const whole = nodes.length === 1 && isVar(nodes[0]);
  const valid = checkReferences(type, refs, whole, path, context);
  if (!valid) return valid;
  if (path === 'typography.control.tracking' && !isControlTracking(nodes)) {
    return fail(path, 'expected normal, zero, or a length in px, rem, or em');
  }
  if (path === 'typography.control.family') {
    const family = whole ? context.targets.get(refs[0]).value : css;
    const names = whole ? parseComponents(family, options) : nodes;
    if (malformed || !isFontFamilyList(names)) {
      return fail(path, 'expected a font family list or a font token reference');
    }
  }
  // Standalone hex is read verbatim by emitters, so trivia is not allowed here.
  if (nodes.length === 1 && isToken(nodes[0], TokenType.Hash) && nodes[0].value[1] === css)
    return true;
  if (type === 'color') return fail(path, hexRule);
  if (type === 'color with rgba' && !numericRgba(nodes)) return fail(path, `${hexRule} or rgba()`);
  if (type === 'color or reference' && !whole) return fail(path, `${hexRule} or var(--cy-*)`);
  return true;
}
