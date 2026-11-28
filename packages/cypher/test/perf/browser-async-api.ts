import ts from 'typescript-ast';

// Modeled by the jsdom fixture: timers, Promise/microtasks, animation frames,
// ResizeObserver, IntersectionObserver, matchMedia change and literal import().
// This is a source policy for recognizable browser APIs, not runtime sandboxing.
const unmodeled = new Set([
  'addEventListener',
  'addListener',
  'postMessage',
  'fetch',
  'WebSocket',
  'BroadcastChannel',
  'MessageChannel',
  'MessagePort',
  'Worker',
  'SharedWorker',
  'ServiceWorker',
  'EventSource',
  'XMLHttpRequest',
  'requestIdleCallback',
  'MutationObserver',
  'PerformanceObserver',
  'ReportingObserver',
  'FileReader',
  'FileReaderSync',
  'indexedDB',
  'RTCPeerConnection',
  'Notification',
  'requestVideoFrameCallback',
  'scheduler',
  'sendBeacon',
]);

function literalName(node: ts.Node) {
  if (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) return node.text;
  return undefined;
}

type Reference =
  | { kind: 'member'; name: string; receiver: ts.Expression; event: string | undefined }
  | { kind: 'binding'; name: string }
  | { kind: 'identifier'; name: string; node: ts.Identifier };

function eventArgument(node: ts.Expression) {
  if (!ts.isCallExpression(node.parent) || node.parent.expression !== node) return undefined;
  const arg = node.parent.arguments[0];
  return arg && ts.isStringLiteralLike(arg) ? arg.text : undefined;
}

function memberName(node: ts.PropertyAccessExpression | ts.ElementAccessExpression) {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  const arg = node.argumentExpression;
  return ts.isStringLiteralLike(arg) ? arg.text : undefined;
}

function normalizeMember(
  node: ts.PropertyAccessExpression | ts.ElementAccessExpression,
): Reference | undefined {
  const name = memberName(node);
  if (!name) return undefined;
  return { kind: 'member', name, receiver: node.expression, event: eventArgument(node) };
}

function normalizeIdentifier(node: ts.Identifier): Reference | undefined {
  if (!ts.isExpression(node)) return undefined;
  if (ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) return undefined;
  return { kind: 'identifier', name: node.text, node };
}

export function normalizeReference(node: ts.Node): Reference | undefined {
  if (ts.isPartOfTypeNode(node)) return undefined;
  if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node))
    return normalizeMember(node);
  if (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent)) {
    const name = literalName(node.propertyName ?? node.name);
    return name ? { kind: 'binding', name } : undefined;
  }
  if (ts.isIdentifier(node)) return normalizeIdentifier(node);
  return undefined;
}

function listed(name: string) {
  return unmodeled.has(name) || /^on[a-z][a-z0-9]*$/.test(name);
}

function isMediaQueryProperty(symbol: ts.Symbol | undefined) {
  return symbol?.declarations?.some(({ parent }) => {
    // Use the declaration's owner rather than the spelling of a local variable.
    return ts.isInterfaceDeclaration(parent) && parent.name.text === 'MediaQueryList';
  });
}

function modeledMediaChange(ref: Extract<Reference, { kind: 'member' }>, checker: ts.TypeChecker) {
  const { name, event, receiver } = ref;
  const change =
    name === 'onchange' ||
    name === 'addListener' ||
    (name === 'addEventListener' && event === 'change');
  if (!change) return false;
  const type = checker.getNonNullableType(checker.getTypeAtLocation(receiver));
  return isMediaQueryProperty(checker.getPropertyOfType(type, name));
}

function namedNativeMember(name: string, receiver: ts.Expression, checker: ts.TypeChecker) {
  const owners = new Map([
    ['timeout', { text: 'AbortSignal', type: 'typeof AbortSignal' }],
    ['subtle', { text: 'crypto', type: 'Crypto' }],
  ]);
  const owner = owners.get(name);
  if (!owner) return false;
  return (
    receiver.getText() === owner.text ||
    checker.typeToString(checker.getTypeAtLocation(receiver)) === owner.type
  );
}

function classifyMember(ref: Extract<Reference, { kind: 'member' }>, checker: ts.TypeChecker) {
  const { name, receiver, event } = ref;
  if (modeledMediaChange(ref, checker)) return undefined;
  if (!listed(name) && name !== 'animate' && !namedNativeMember(name, receiver, checker))
    return undefined;
  const suffix = name === 'addEventListener' && event ? `('${event}')` : '';
  return `${receiver.getText()}.${name}${suffix}`;
}

export function classifyReference(ref: Reference, checker: ts.TypeChecker): string | undefined {
  if (ref.kind === 'member') return classifyMember(ref, checker);
  if (ref.kind === 'binding') {
    return listed(ref.name) || ['timeout', 'subtle', 'animate'].includes(ref.name)
      ? ref.name
      : undefined;
  }
  if (!listed(ref.name)) return undefined;
  const symbol = checker.getSymbolAtLocation(ref.node);
  const isAmbient =
    !symbol || symbol.declarations?.some((decl) => decl.getSourceFile().isDeclarationFile);
  return isAmbient ? ref.name : undefined;
}
