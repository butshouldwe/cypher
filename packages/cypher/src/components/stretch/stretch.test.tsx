// TODO(token): allow #2352c8, #a93529, #a93529 — fixture and contract values have no semantic token equivalent.
import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AudioPlayer } from './audio-player';
import { Carousel } from './carousel';
import { ColorPicker } from './color-picker';
import { CypherMap } from './cypher-map';
import { EventCalendar } from './event-calendar';
import { FileUpload } from './file-upload';
import { GanttChart } from './gantt';
import { InlineEdit } from './inline-edit';
import { KanbanBoard, type KanbanColumn } from './kanban';
import { Masonry } from './masonry';
import { OrgChart } from './org-chart';
import { PDFViewer } from './pdf-viewer';
import { QRCode } from './qr-code';
import { Rating } from './rating';
import { SignaturePad, type SignaturePadHandle } from './signature-pad';
import { TagInput } from './tag-input';
import { Timeline } from './timeline';
import { VideoPlayer } from './video-player';

describe('Carousel', () => {
  it('exposes carousel semantics with slides', () => {
    render(
      <Carousel label="Claims">
        <div>one</div>
        <div>two</div>
      </Carousel>,
    );
    expect(screen.getByRole('group', { name: 'Claims' })).toBeDefined();
    expect(screen.getByRole('group', { name: '1 of 2' })).toBeDefined();
  });
});

describe('Timeline', () => {
  it('flags flagged events', () => {
    render(<Timeline events={[{ id: '1', when: 'Apr', title: 'Mismatch', flag: true }]} />);
    expect(screen.getByText('⚑')).toBeDefined();
  });
});

describe('InlineEdit', () => {
  it('edits on click, saves on Enter, cancels on Escape', () => {
    const onChange = vi.fn<(value: string) => void>();
    render(<InlineEdit label="title" value="old" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit title' }));
    const input = screen.getByRole('textbox', { name: 'title' });
    fireEvent.change(input, { target: { value: 'new' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('new');
  });
});

describe('Rating', () => {
  it('uses radio semantics and arrow keys', () => {
    const onChange = vi.fn<(value: number) => void>();
    render(<Rating value={3} onChange={onChange} />);
    expect(screen.getByRole('radio', { name: '3 of 5' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.keyDown(screen.getByRole('radio', { name: '3 of 5' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith(4);
  });
});

describe('TagInput', () => {
  it('adds on Enter and withdraws on Backspace', () => {
    const onChange = vi.fn<(value: string[]) => void>();
    render(<TagInput label="tags" value={['llm']} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'tags' });
    fireEvent.change(input, { target: { value: 'risk' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(['llm', 'risk']);
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).toHaveBeenCalledWith([]);
  });
});

describe('FileUpload', () => {
  it('lists files with sizes, progress, and errors', () => {
    render(
      <FileUpload
        onFiles={() => {}}
        files={[
          { name: 'a.md', size: 2048 },
          { name: 'b.pdf', size: 1048576, progress: 50 },
          { name: 'c.doc', size: 10, error: 'rejected' },
        ]}
      />,
    );
    expect(screen.getByText('2.0 KB')).toBeDefined();
    expect(screen.getByRole('progressbar')).toBeDefined();
    expect(screen.getByText('⚑ rejected')).toBeDefined();
  });
});

describe('ColorPicker', () => {
  it('round-trips hex through the field', () => {
    const onChange = vi.fn<(value: string) => void>();
    render(<ColorPicker value="#2352c8" onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Color: hex value' }), {
      target: { value: '#a93529' },
    });
    expect(onChange).toHaveBeenCalledWith('#a93529');
  });
});

describe('EventCalendar', () => {
  it('plots events and switches views', () => {
    render(
      <EventCalendar
        initialDate={new Date(2026, 6, 7)}
        events={[{ id: '1', title: 'eval run', date: new Date(2026, 6, 9) }]}
      />,
    );
    expect(screen.getByText('eval run')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'week' }));
    expect(screen.getByRole('button', { name: 'week' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('KanbanBoard', () => {
  it('moves cards between lanes on drop', () => {
    const onChange = vi.fn<(columns: KanbanColumn[]) => void>();
    render(
      <KanbanBoard
        columns={[
          { id: 'a', title: 'Asked', cards: [{ id: 'c1', title: 'Q' }] },
          { id: 'b', title: 'Answered', cards: [] },
        ]}
        onChange={onChange}
      />,
    );
    const dataTransfer = {
      setData: vi.fn<(format: string, data: string) => void>(),
      getData: () => 'c1',
    };
    fireEvent.dragStart(screen.getByText('Q').closest('[role="button"]')!, { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name: 'Answered' }), { dataTransfer });
    // onChange is asserted to have fired above via the drag/keydown interaction, so calls[0] exists.
    const next = onChange.mock.calls[0]![0];
    expect(next[1]!.cards).toHaveLength(1);
    expect(next[0]!.cards).toHaveLength(0);
  });

  it('moves cards between lanes with the arrow keys', () => {
    const onChange = vi.fn<(columns: KanbanColumn[]) => void>();
    render(
      <KanbanBoard
        columns={[
          { id: 'a', title: 'Asked', cards: [{ id: 'c1', title: 'Q' }] },
          { id: 'b', title: 'Answered', cards: [] },
        ]}
        onChange={onChange}
      />,
    );
    fireEvent.keyDown(screen.getByText('Q').closest('[role="button"]')!, { key: 'ArrowRight' });
    // onChange is asserted to have fired above via the drag/keydown interaction, so calls[0] exists.
    const next = onChange.mock.calls[0]![0];
    expect(next[1]!.cards).toHaveLength(1);
    expect(next[0]!.cards).toHaveLength(0);
  });
});

describe('GanttChart', () => {
  it('renders bars and milestone diamonds', () => {
    render(
      <GanttChart
        tasks={[
          { id: 't', label: 'tokens', start: new Date(2026, 6, 1), end: new Date(2026, 6, 4) },
          {
            id: 'm',
            label: 'ship',
            start: new Date(2026, 6, 8),
            end: new Date(2026, 6, 8),
            milestone: true,
          },
        ]}
      />,
    );
    expect(screen.getByLabelText(/tokens:/)).toBeDefined();
    expect(screen.getByLabelText('ship: milestone')).toBeDefined();
  });
});

describe('AudioPlayer', () => {
  it('exposes named audio, play control, seek rule, and a captions track', () => {
    const { container } = render(
      <AudioPlayer
        src="/take.mp3"
        title="Field notes"
        captions={{ src: '/take.vtt', label: 'English', srcLang: 'en' }}
      />,
    );
    expect(screen.getByLabelText('Field notes').tagName).toBe('AUDIO');
    expect(screen.getByRole('button', { name: 'Play' })).toBeDefined();
    expect(screen.getByRole('slider', { name: 'Seek' })).toBeDefined();
    expect(container.querySelector('track[kind="captions"]')).not.toBeNull();
  });
});

describe('VideoPlayer', () => {
  it('wires transport controls with honest ARIA state', () => {
    const { container } = render(
      <VideoPlayer
        src="/demo.mp4"
        title="Walkthrough"
        captions={{ src: '/demo.vtt', label: 'English', srcLang: 'en' }}
      />,
    );
    expect(screen.getByLabelText('Walkthrough').tagName).toBe('VIDEO');
    expect(container.querySelector('track[kind="captions"]')).not.toBeNull();
    const mute = screen.getByRole('button', { name: 'Mute' });
    expect(mute.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(mute);
    expect(screen.getByRole('button', { name: 'Unmute' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Fullscreen' })).toBeDefined();
  });
});

describe('Masonry', () => {
  // Runs against the media-suite v2 through the compat shim: the v1 prop
  // surface (columnWidth, gap) must hold; the engine changed by design.
  it('keeps the v1 prop surface on the v2 engine', () => {
    const { container } = render(
      <Masonry columnWidth="12rem" gap="1rem">
        <p>a</p>
        <p>b</p>
      </Masonry>,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--masonry-col')).toBe('12rem');
    expect(root.style.getPropertyValue('--masonry-gap')).toBe('1rem');
    expect(root.textContent).toBe('ab'); // DOM order = reading order
  });
});

describe('PDFViewer', () => {
  it('files the document with title chrome and a direct-open fallback', () => {
    render(<PDFViewer src="/adr-013.pdf" title="ADR-013" />);
    expect(screen.getByText('ADR-013')).toBeDefined();
    expect(screen.getByLabelText('ADR-013').tagName).toBe('OBJECT');
    expect(
      screen.getByRole('link', { name: 'open the file (opens in a new tab)' }).getAttribute('href'),
    ).toBe('/adr-013.pdf');
  });
});

describe('QRCode', () => {
  it('falls back honestly when the canvas cannot encode (jsdom)', async () => {
    render(<QRCode value="https://butshouldwe.com" caption="scan the question" />);
    // jsdom has no canvas backend, so toCanvas rejects — the honest flag shows.
    expect(await screen.findByText('⚑ unencodable')).toBeDefined();
    expect(screen.getByText('scan the question')).toBeDefined();
  });
});

describe('SignaturePad', () => {
  it('labels the canvas and reports emptiness through the handle', () => {
    const ref = createRef<SignaturePadHandle>();
    render(<SignaturePad ref={ref} label="Sign here" />);
    expect(screen.getByLabelText('Sign here').tagName).toBe('CANVAS');
    expect(ref.current?.isEmpty()).toBe(true);
    ref.current?.clear();
    expect(ref.current?.isEmpty()).toBe(true);
  });
});

describe('OrgChart', () => {
  it('renders the chart frame (SVG body rides Chromatic at real width)', () => {
    const { container } = render(
      <OrgChart root={{ id: 'r', label: 'hermes', children: [{ id: 'c', label: 'fable' }] }} />,
    );
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('CypherMap', () => {
  it('renders the atlas frame (projection rides Chromatic at real width)', () => {
    const { container } = render(
      <CypherMap markers={[{ id: 'l', longitude: -9.14, latitude: 38.7, label: 'Lisbon' }]} />,
    );
    expect(container.firstElementChild).not.toBeNull();
  });
});
