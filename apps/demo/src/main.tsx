import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@butshouldwe/cypher/styles.css';
import { Button, Card, CardContent, Text } from '@butshouldwe/cypher';

document.documentElement.dataset['theme'] ??= 'core';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="flex flex-col gap-8 p-10">
      <Text as="h1" variant="headline">
        Cypher demo
      </Text>
      <div className="flex flex-wrap gap-3">
        <Button intent="primary">Primary</Button>
        <Button intent="secondary">Secondary</Button>
        <Button intent="ghost">Ghost</Button>
        <Button intent="flag">Flag</Button>
      </div>
      <Card className="max-w-md">
        <CardContent>
          <Text variant="body">Three primitives, one token spine.</Text>
        </CardContent>
      </Card>
    </div>
  </StrictMode>,
);
