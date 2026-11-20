import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { DiagramCanvas, useDiagram } from './diagram-canvas';
import { nodePath } from './shapes';

export interface SequenceMessageModel {
  from: string;
  to: string;
  label: string;
  async?: boolean;
}

export interface SequenceDiagramProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  actors: string[];
  messages: SequenceMessageModel[];
  label?: string;
}

const LANE_W = 190;
const TOP = 46;
const STEP = 48;

function SequenceBody({
  actors,
  messages,
}: {
  actors: string[];
  messages: SequenceMessageModel[];
}) {
  const { grammar, ids } = useDiagram();
  const laneX = (name: string) => actors.indexOf(name) * LANE_W + LANE_W / 2 + 16;
  const height = TOP + messages.length * STEP + 30;
  return (
    <>
      {actors.map((actor) => {
        const x = laneX(actor);
        return (
          <g key={actor}>
            <line
              x1={x}
              y1={TOP}
              x2={x}
              y2={height}
              stroke="var(--cy-line-strong)"
              strokeWidth={1}
              strokeDasharray="2 5"
            />
            <g transform={`translate(${x - 70},8)`}>
              <path
                d={nodePath(grammar.nodeShape, 140, 28)}
                fill="var(--cy-diagram-node-bg)"
                stroke="var(--cy-diagram-node-border)"
                strokeWidth={grammar.nodeBorderWidth}
              />
              <text
                x={70}
                y={18.5}
                textAnchor="middle"
                fontFamily="var(--cy-diagram-node-font)"
                fontSize={11}
                fill="var(--cy-ink)"
              >
                {actor}
              </text>
            </g>
          </g>
        );
      })}
      {messages.map((message, index) => {
        const y = TOP + (index + 0.7) * STEP;
        const x1 = laneX(message.from);
        const x2 = laneX(message.to);
        return (
          <g key={index}>
            <path
              d={`M${x1},${y} L${x2 + (x2 > x1 ? -9 : 9)},${y}`}
              fill="none"
              stroke="var(--cy-diagram-edge)"
              strokeWidth={1.5}
              strokeDasharray={message.async ? '6 5' : undefined}
              markerEnd={`url(#${ids.arrow})`}
            />
            <text
              x={(x1 + x2) / 2}
              y={y - 7}
              textAnchor="middle"
              fontFamily="var(--cy-diagram-label-font)"
              fontSize={9.5}
              letterSpacing="0.05em"
              fill="var(--cy-ink-muted)"
            >
              {message.label}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** D11 — lifelines and messages in the house grammar. */
export const SequenceDiagram = forwardRef<HTMLDivElement, SequenceDiagramProps>(
  ({ actors, messages, label = 'Sequence diagram', ...props }, ref) => {
    const width = actors.length * LANE_W + 32;
    const height = TOP + messages.length * STEP + 40;
    return (
      <DiagramCanvas
        ref={ref}
        width={width}
        height={height}
        label={label}
        static
        style={{ minHeight: height }}
        {...props}
      >
        <SequenceBody actors={actors} messages={messages} />
      </DiagramCanvas>
    );
  },
);

SequenceDiagram.displayName = 'SequenceDiagram';
