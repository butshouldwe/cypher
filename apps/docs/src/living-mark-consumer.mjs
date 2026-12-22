import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { LivingMark } from '@butshouldwe/cypher/brand';
const root = createRoot(document.querySelector('main'));
flushSync(() => root.render(createElement(LivingMark, { interactive: true })));
