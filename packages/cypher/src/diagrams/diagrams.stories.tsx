import type { Meta, StoryObj } from '@storybook/react';
import { themeIds } from '../tokens/tokens.gen';
import { ArchitectureDiagram } from './architecture-diagram';
import { DiagramLegend } from './diagram-parts';
import { ERDiagram } from './er-diagram';
import { FIGAnnotation, FIGCanvas, FIGEdge, FIGKey, FIGNode } from './fig';
import { Flowchart } from './flowchart';
import { costLens, normalizeLens, ownershipLens, piiLens, riskLens } from './lens';
import { MindMap } from './mind-map';
import { parseDrawio } from './drawio';
import { SankeyDiagram } from './sankey-diagram';
import { SequenceDiagram } from './sequence-diagram';
import { TopologyMap } from './topology-map';

/**
 * @summary Map decisions, network topology, message sequences and data flows with themed diagrams.
 * @example
 * import {
 *   DiagramCanvas, DiagramEdge, DiagramGroup, DiagramLabel, DiagramMinimap,
 *   DiagramNode, DiagramToolbar,
 * } from '@butshouldwe/cypher';
 *
 * function Network({ model }) {
 *   const nodes = new Map(model.nodes.map(node => [node.id, node]));
 *   return (
 *     <DiagramCanvas width={640} height={360} label="Service map"
 *       controls={<><DiagramToolbar /><DiagramMinimap model={model} /></>}>
 *       <DiagramGroup x={0} y={0} width={640} height={360} label="Services">
 *         {model.edges.map(edge => <DiagramEdge key={edge.id} edge={edge} nodes={nodes} />)}
 *         {model.nodes.map(node => <DiagramNode key={node.id} node={node} />)}
 *         <DiagramLabel x={320} y={330}>Request path</DiagramLabel>
 *       </DiagramGroup>
 *     </DiagramCanvas>
 *   );
 * }
 */
const meta = {
  title: 'Diagrams/Batch D',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const DECISION_MAP = `flowchart TD
  A[Agent proposes action] --> B{Reversible?}
  B -->|yes| C[Execute with receipt]
  B -->|no| D[Named human approves]
  D --> C
  C --> F[(Audit trail)]`;

/*
 * THE proof: the same mermaid source rendered inside a scoped data-theme
 * panel per theme — every world. Node silhouettes, edge voices, and
 * grids diverge; the data never changes.
 */
export const FiveWorlds: Story = {
  render: () => (
    <div className="grid w-[96vw] max-w-[1900px] grid-cols-1 gap-3 lg:grid-cols-5">
      {themeIds.map((theme) => (
        <section
          key={theme}
          data-theme={theme}
          className="rounded-surface border border-line bg-canvas p-3"
        >
          <p className="m-0 mb-2 font-mono text-[0.6rem] tracking-[0.14em] text-accent uppercase">
            data-theme="{theme}"
          </p>
          <Flowchart mermaid={DECISION_MAP} label={`Decision map — ${theme}`} />
        </section>
      ))}
    </div>
  ),
};

export const FlowchartInteractive: Story = {
  render: () => (
    <div className="w-[42rem]">
      <Flowchart mermaid={DECISION_MAP} interactive label="Permission topology" />
      <DiagramLegend
        className="mt-3"
        extra={[
          { swatch: 'node', label: 'gate' },
          { swatch: 'edge', label: 'weak path' },
        ]}
      />
    </div>
  ),
};

export const Topology: Story = {
  render: () => (
    <TopologyMap
      className="w-[44rem]"
      label="Sample service topology"
      center="host"
      model={{
        nodes: [
          { id: 'host', label: 'host', meta: 'sample cluster', status: 'ok' },
          { id: 'api', label: 'api', status: 'ok' },
          { id: 'queue', label: 'queue', status: 'ok' },
          { id: 'cache', label: 'cache', status: 'error', meta: 'unreachable' },
          { id: 'worker', label: 'worker', status: 'ok' },
          { id: 'search', label: 'search', status: 'idle' },
        ],
        edges: [
          { id: 'e1', from: 'host', to: 'api' },
          { id: 'e2', from: 'host', to: 'queue' },
          { id: 'e3', from: 'host', to: 'cache', kind: 'weak' },
          { id: 'e4', from: 'host', to: 'worker' },
          { id: 'e5', from: 'host', to: 'search', kind: 'weak' },
        ],
      }}
    />
  ),
};

export const Sequence: Story = {
  render: () => (
    <SequenceDiagram
      className="w-[48rem]"
      actors={['model', 'harness', 'gate', 'tool']}
      messages={[
        { from: 'model', to: 'harness', label: 'tool_use(name, args)' },
        { from: 'harness', to: 'gate', label: 'may it?' },
        { from: 'gate', to: 'harness', label: 'allowed (scoped)', async: true },
        { from: 'harness', to: 'tool', label: 'execute' },
        { from: 'tool', to: 'harness', label: 'raw output 2.1MB', async: true },
        { from: 'harness', to: 'model', label: 'shaped result 8KB' },
      ]}
    />
  ),
};

export const Architecture: Story = {
  render: () => (
    <ArchitectureDiagram
      className="w-[46rem]"
      label="Sample commerce platform"
      model={{
        direction: 'TD',
        groups: [
          { id: 'edge', label: 'edge' },
          { id: 'core', label: 'services' },
          { id: 'data', label: 'records' },
        ],
        nodes: [
          { id: 'portal', label: 'customer portal', group: 'edge', status: 'ok' },
          { id: 'shop', label: 'storefront', group: 'edge', status: 'ok' },
          { id: 'catalog', label: 'catalog api', group: 'core', status: 'ok' },
          { id: 'orders', label: 'orders api', group: 'core', status: 'ok' },
          { id: 'products', label: 'product records', kind: 'store', group: 'data' },
          { id: 'purchases', label: 'purchase records', kind: 'store', group: 'data' },
        ],
        edges: [
          { id: 'a1', from: 'portal', to: 'catalog' },
          { id: 'a2', from: 'shop', to: 'catalog' },
          { id: 'a3', from: 'orders', to: 'products' },
          { id: 'a4', from: 'orders', to: 'purchases' },
          { id: 'a5', from: 'catalog', to: 'orders', label: 'queries' },
        ],
      }}
    />
  ),
};

export const TokenFlow: Story = {
  render: () => (
    <SankeyDiagram
      className="w-[46rem]"
      label="Sample token flow"
      format={(value) => `${Math.round(value / 1e6)}M`}
      nodes={[
        { id: 'provider-a' },
        { id: 'provider-b' },
        { id: 'provider-c' },
        { id: 'input', label: 'input' },
        { id: 'cache', label: 'cache read' },
        { id: 'output', label: 'output' },
      ]}
      links={[
        { from: 'provider-a', to: 'input', value: 15_000_000 },
        { from: 'provider-a', to: 'cache', value: 35_000_000 },
        { from: 'provider-a', to: 'output', value: 5_000_000 },
        { from: 'provider-b', to: 'input', value: 11_000_000 },
        { from: 'provider-b', to: 'cache', value: 25_000_000 },
        { from: 'provider-c', to: 'input', value: 8_000_000 },
        { from: 'provider-c', to: 'output', value: 3_000_000 },
      ]}
    />
  ),
};

export const Entities: Story = {
  render: () => (
    <ERDiagram
      className="w-[46rem]"
      entities={[
        { id: 'claim', label: 'claim', attributes: ['id pk', 'title', 'status', 'filed_at'] },
        {
          id: 'evidence',
          label: 'evidence',
          attributes: ['id pk', 'claim_id fk', 'source_url', 'weight'],
        },
        {
          id: 'verdict',
          label: 'verdict',
          attributes: ['id pk', 'claim_id fk', 'decision', 'decided_by'],
        },
      ]}
      relations={[
        { from: 'claim', to: 'evidence', label: '1..n' },
        { from: 'claim', to: 'verdict', label: '1..1' },
      ]}
    />
  ),
};

export const Radial: Story = {
  render: () => (
    <MindMap
      className="w-[46rem]"
      root={{
        label: 'but should we?',
        children: [
          { label: 'can we?', children: [{ label: 'skills' }, { label: 'runway' }] },
          { label: 'what breaks?', children: [{ label: 'blast radius' }, { label: 'rollback' }] },
          { label: 'who owns it?', children: [{ label: 'named human' }] },
          { label: 'what would change our mind?', children: [{ label: 'evidence' }] },
        ],
      }}
    />
  ),
};

export const HandDrawn: Story = {
  render: () => (
    <div className="w-[40rem] rounded-surface border border-line bg-paper p-6">
      <FIGCanvas width={620} height={300} label="Hand-drawn decision sketch">
        <FIGNode id="n1" x={40} y={30} label="the idea" />
        <FIGNode id="n2" x={240} y={30} label="but should we?" accent />
        <FIGNode id="n3" x={452} y={30} w={140} label="the evidence" />
        <FIGNode id="n4" x={240} y={170} w={150} label="the decision" />
        <FIGEdge id="e1" x1={172} y1={52} x2={236} y2={52} />
        <FIGEdge id="e2" x1={372} y1={52} x2={448} y2={52} dashed />
        <FIGEdge id="e3" x1={310} y1={78} x2={310} y2={166} />
        <FIGAnnotation id="a1" x={430} y={150} targetX={330} targetY={120}>
          the gate everyone skips
        </FIGAnnotation>
        <FIGKey
          x={40}
          y={180}
          entries={[{ label: 'flow', accent: true }, { label: 'evidence link' }]}
        />
      </FIGCanvas>
    </div>
  ),
};

const DRAWIO_SAMPLE = `<mxGraphModel><root>
  <mxCell id="0"/><mxCell id="1" parent="0"/>
  <mxCell id="n1" vertex="1" value="ingest"><mxGeometry x="40" y="40" width="120" height="40"/></mxCell>
  <mxCell id="n2" vertex="1" value="decide?" style="rhombus"><mxGeometry x="240" y="40" width="120" height="40"/></mxCell>
  <mxCell id="n3" vertex="1" value="ledger" style="cylinder"><mxGeometry x="440" y="40" width="120" height="40"/></mxCell>
  <mxCell id="e1" edge="1" source="n1" target="n2" value="claims"/>
  <mxCell id="e2" edge="1" source="n2" target="n3" value="verdicts"/>
</root></mxGraphModel>`;

export const FromDrawio: Story = {
  render: () => (
    <Flowchart
      className="w-[42rem] max-w-[calc(100vw-2rem)]"
      model={parseDrawio(DRAWIO_SAMPLE)}
      label="Imported from draw.io"
    />
  ),
};

const SYSTEM = {
  direction: 'TD' as const,
  nodes: [
    { id: 'web', label: 'Web app', data: { risk: 0.3, pii: true, cost: 12, owner: 'frontend' } },
    {
      id: 'api',
      label: 'API gateway',
      data: { risk: 0.6, pii: true, cost: 40, owner: 'platform' },
    },
    {
      id: 'auth',
      label: 'Auth service',
      kind: 'decision' as const,
      data: { risk: 0.85, pii: true, cost: 22, owner: 'platform' },
    },
    {
      id: 'orders',
      label: 'Orders svc',
      data: { risk: 0.5, pii: false, cost: 30, owner: 'commerce' },
    },
    {
      id: 'users',
      label: 'Users DB',
      kind: 'store' as const,
      data: { risk: 0.9, pii: true, cost: 55, owner: 'platform' },
    },
    {
      id: 'catalog',
      label: 'Catalog DB',
      kind: 'store' as const,
      data: { risk: 0.2, pii: false, cost: 18, owner: 'commerce' },
    },
    {
      id: 'analytics',
      label: 'Analytics',
      data: { risk: 0.4, pii: false, cost: 8, owner: 'data' },
    },
  ],
  edges: [
    { id: 'e1', from: 'web', to: 'api' },
    { id: 'e2', from: 'api', to: 'auth' },
    { id: 'e3', from: 'api', to: 'orders' },
    { id: 'e4', from: 'auth', to: 'users' },
    { id: 'e5', from: 'orders', to: 'catalog' },
    { id: 'e6', from: 'orders', to: 'users' },
    { id: 'e7', from: 'api', to: 'analytics', kind: 'weak' as const },
  ],
};

export const LensesAndTracing: Story = {
  render: () => (
    <div className="w-[46rem]">
      <Flowchart
        model={SYSTEM}
        label="Platform architecture"
        traceable
        lenses={[
          riskLens,
          piiLens,
          normalizeLens(costLens, SYSTEM.nodes, 'cost'),
          ownershipLens({
            frontend: 'var(--cy-chart-series-1)',
            platform: 'var(--cy-chart-series-2)',
            commerce: 'var(--cy-chart-series-3)',
            data: 'var(--cy-chart-series-4)',
          }),
        ]}
      />
    </div>
  ),
};

/*
 * The workspace: drag nodes (pointer or arrow keys), positions persist to
 * localStorage under `persistKey`, toolbar zooms/fits/resets/exports.
 * Interactive by nature — never snapshot.
 */
export const DraggableWorkspace: Story = {
  render: () => (
    <div className="w-[46rem]">
      <Flowchart
        mermaid={DECISION_MAP}
        label="Draggable decision map"
        draggable
        traceable
        persistKey="storybook-draggable-demo"
      />
    </div>
  ),
};

/*
 * The minimap: a pinned ghost of the whole sheet with a live window over
 * the visible region. Drag it to fly the main view across a graph too big
 * to frame at a glance. Interactive by nature — never snapshot.
 */
export const WithMinimap: Story = {
  render: () => (
    <div className="w-[44rem]">
      <Flowchart
        mermaid={`flowchart TD
  IN[Ingest signals] --> N[Normalize]
  N --> R[Retrieve evidence]
  N --> P[Plan step]
  R --> J{Constraints met?}
  P --> J
  J -->|ship| A[Act and log]
  J -->|hold| Q[(Deferred queue)]
  A --> L[Write receipt]
  L --> E[Evaluate]
  E --> S[(Evidence store)]
  E --> M[(Memory layer)]`}
        label="Pipeline with minimap"
        interactive
        draggable
        minimap
        persistKey="storybook-minimap-demo"
      />
    </div>
  ),
};

// Static SVG specimens for the diagram family capture; excludes live states.
export const SnapshotFlowchart: Story = {
  ...FromDrawio,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotSequence: Story = {
  ...Sequence,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotArchitecture: Story = {
  ...Architecture,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotEntities: Story = {
  ...Entities,
  parameters: { chromatic: { disableSnapshot: true } },
};
