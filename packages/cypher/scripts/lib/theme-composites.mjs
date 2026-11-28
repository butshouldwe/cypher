import { tokenize, TokenType as T } from '@csstools/css-tokenizer';
import { lowercaseHex, readRgbaChannels } from './theme-css-values.mjs';

// CSS Color 4 named colors, plus the two special color keywords used by the contract.
const namedColors = new Set(
  `
  aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue
  blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk
  crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki
  darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue
  dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite
  gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki
  lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen
  magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen
  mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream
  mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum
  powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown
  seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen
  steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen
  transparent currentcolor
`
    .trim()
    .split(/\s+/),
);

const lengthUnits = new Set(['px', 'rem', 'em']);
const horizontal = new Set(['left', 'right']);
const vertical = new Set(['top', 'bottom']);
const invalid = new Error('Value is outside the composite grammar');

function lex(css) {
  // Match authored spelling, not the tokenizer's decoded spelling.
  if (/[A-Z\\]/.test(css) || css.includes('/*')) throw invalid;
  const tokens = tokenize(
    { css },
    {
      onParseError: () => {
        throw invalid;
      },
    },
  ).filter(([type]) => type !== T.Whitespace && type !== T.EOF);
  if (!tokens.length) throw invalid;
  return tokens;
}

// Substitute same-theme references as tokens, not text. Stream the expansion
// so a long layer list is parsed in one pass without copying a growing array.
function* resolveTokens(css, targets) {
  const stack = [{ tokens: lex(css), index: 0 }];
  const active = new Set();
  const cache = new Map();
  while (stack.length) {
    const frame = stack.at(-1);
    const token = frame.tokens[frame.index++];
    if (!token) {
      active.delete(frame.ref);
      stack.pop();
    } else if (token[0] === T.Function && token[1] === 'var(') {
      const arg = frame.tokens[frame.index++];
      const close = frame.tokens[frame.index++];
      const ref = arg?.[0] === T.Ident ? arg[1] : '';
      const target = ref.startsWith('--cy-') && targets.get(ref);
      if (close?.[0] !== T.CloseParen || !target || active.has(ref)) throw invalid;
      if (!cache.has(ref)) cache.set(ref, lex(target.value));
      active.add(ref);
      stack.push({ tokens: cache.get(ref), index: 0, ref });
    } else {
      yield token;
    }
  }
}

// Closed grammar for box-shadow and background-image; see themes/schema.md.
// The result is a predicate only. No theme source or output bytes are rewritten.
class CompositeParser {
  constructor(tokens) {
    this.tokens = tokens;
    this.advance();
  }

  advance() {
    const token = this.token;
    this.token = this.tokens.next().value;
    return token;
  }

  take(spelling) {
    if (this.token?.[1] !== spelling) return false;
    this.advance();
    return true;
  }

  expect(spelling) {
    if (!this.take(spelling)) throw invalid;
  }

  // CSS allows unitless zero in length positions, not other unitless lengths.
  length({ percent = false, nonnegative = false } = {}) {
    const [type, , , , data] = this.token ?? [];
    const value = data?.value;
    const matches =
      (type === T.Number && value === 0) ||
      (type === T.Dimension && lengthUnits.has(data.unit)) ||
      (percent && type === T.Percentage);
    if (!matches) return false;
    if (!Number.isFinite(value) || (nonnegative && value < 0)) throw invalid;
    this.advance();
    return true;
  }

  weight() {
    if (this.token?.[0] !== T.Percentage) return undefined;
    const weight = this.advance()[4].value;
    if (!Number.isFinite(weight) || weight < 0 || weight > 100) throw invalid;
    return weight;
  }

  rgba() {
    const args = [];
    for (let i = 0; i < 7; i += 1) {
      if (!this.token || this.token[0] === T.CloseParen) throw invalid;
      args.push(this.advance());
    }
    this.expect(')');
    if (!readRgbaChannels(args, true)) throw invalid;
  }

  color() {
    // Each frame resumes a mix after a child color, avoiding call-stack limits
    // on nested mixes without imposing any limit on sibling layers or stops.
    const mixes = [];
    for (;;) {
      while (this.take('color-mix(')) {
        this.expect('in');
        this.expect('srgb');
        this.expect(',');
        mixes.push({ first: true });
      }
      if (this.take('rgba(')) this.rgba();
      else if (lowercaseHex.test(this.token?.[1]) || namedColors.has(this.token?.[1]))
        this.advance();
      else throw invalid;

      while (mixes.length) {
        const mix = mixes.at(-1);
        const weight = this.weight();
        if (mix.first) {
          mix.first = false;
          mix.weight = weight;
          this.expect(',');
          break;
        }
        if (mix.weight === 0 && weight === 0) throw invalid;
        this.expect(')');
        mixes.pop();
      }
      if (!mixes.length) return;
    }
  }

  shadow() {
    this.take('inset');
    for (let i = 0; i < 4; i += 1) {
      if (this.length({ nonnegative: i === 2 })) continue;
      if (i < 2) throw invalid;
      break;
    }
    this.color();
  }

  linearPrelude() {
    if (this.take('to')) {
      const first = this.side();
      if (!first || this.side() === first) throw invalid;
    } else if (this.token?.[0] === T.Dimension && this.token[4].unit === 'deg') {
      if (!Number.isFinite(this.advance()[4].value)) throw invalid;
    } else {
      return;
    }
    this.expect(',');
  }

  side() {
    const word = this.token?.[1];
    if (horizontal.has(word)) {
      this.advance();
      return 'x';
    }
    if (vertical.has(word)) {
      this.advance();
      return 'y';
    }
    return undefined;
  }

  positionPart() {
    if (this.take('center')) return 'center';
    if (this.length({ percent: true })) return 'length';
    return this.side();
  }

  position() {
    const first = this.positionPart();
    if (!first) throw invalid;
    const second = this.positionPart();
    if ((first === 'x' || first === 'y') && first === second) throw invalid;
    if ((first === 'y' && second === 'length') || (first === 'length' && second === 'x'))
      throw invalid;
  }

  radialPrelude() {
    const circle = this.take('circle');
    const ellipse = !circle && this.take('ellipse');
    const size = { percent: !circle, nonnegative: true };
    const sized = this.length(size);
    if (sized && !circle && !this.length(size)) throw invalid;
    const positioned = this.take('at');
    if (positioned) this.position();
    if (circle || ellipse || sized || positioned) this.expect(',');
  }

  stop() {
    this.color();
    if (this.length({ percent: true })) this.length({ percent: true });
  }

  gradient() {
    if (this.take('linear-gradient(') || this.take('repeating-linear-gradient('))
      this.linearPrelude();
    else if (this.take('radial-gradient(') || this.take('repeating-radial-gradient('))
      this.radialPrelude();
    else throw invalid;

    this.stop();
    this.expect(',');
    do {
      if (this.length({ percent: true })) this.expect(',');
      this.stop();
    } while (this.take(','));
    this.expect(')');
  }

  list(property) {
    if (!this.take('none')) {
      do {
        if (property === 'box-shadow') this.shadow();
        else this.gradient();
      } while (this.take(','));
    }
    return this.token === undefined;
  }
}

export function matchesComposite(property, value, targets) {
  try {
    return new CompositeParser(resolveTokens(value, targets)).list(property);
  } catch (error) {
    if (error === invalid) return false;
    throw error;
  }
}
