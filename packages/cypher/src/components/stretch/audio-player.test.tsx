import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioPlayer } from './audio-player';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AudioPlayer', () => {
  it('composes consumer media callbacks with its playback state updates', () => {
    const onPlay = vi.fn<() => void>();
    const onTimeUpdate = vi.fn<() => void>();
    render(<AudioPlayer src="episode.mp3" onPlay={onPlay} onTimeUpdate={onTimeUpdate} />);
    const audio = screen.getByLabelText('Audio') as HTMLAudioElement;

    fireEvent.play(audio);
    audio.currentTime = 65;
    fireEvent.timeUpdate(audio);

    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(onTimeUpdate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDefined();
    expect(screen.getByText('1:05')).toBeDefined();
  });

  it('falls back quietly when AudioContext construction throws', async () => {
    class ThrowingAudioContext {
      constructor() {
        throw new Error('exhausted context quota');
      }
    }
    vi.stubGlobal('AudioContext', ThrowingAudioContext);

    // A construction throw used to escape the effect (crashing the tree); the guarded
    // block must swallow it and leave the player interactive with no waveform.
    expect(() => render(<AudioPlayer src="episode.mp3" />)).not.toThrow();
    fireEvent.play(screen.getByLabelText('Audio'));
    fireEvent.pause(screen.getByLabelText('Audio'));
    await Promise.resolve();
    expect(screen.getByLabelText('Audio')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Play' })).toBeDefined();
  });

  it('aborts the waveform fetch and closes its AudioContext when the source changes', () => {
    const contexts: MockAudioContext[] = [];
    const controllers: MockAbortController[] = [];

    class MockAudioContext {
      readonly decodeAudioData = vi.fn<(encoded: ArrayBuffer) => Promise<AudioBuffer>>();
      readonly close = vi.fn<() => Promise<void>>(() => Promise.resolve());

      constructor() {
        contexts.push(this);
      }
    }

    class MockAbortController {
      readonly signal = {} as AbortSignal;
      readonly abort = vi.fn<() => void>();

      constructor() {
        controllers.push(this);
      }
    }

    const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
      () => new Promise<Response>(() => {}),
    );
    vi.stubGlobal('AudioContext', MockAudioContext);
    vi.stubGlobal('AbortController', MockAbortController);
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = render(<AudioPlayer src="first.mp3" />);
    expect(contexts).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
    const audio = screen.getByLabelText('Audio');
    fireEvent.play(audio);
    fireEvent.pause(audio);
    fireEvent.play(audio);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    rerender(<AudioPlayer src="second.mp3" />);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fireEvent.play(audio);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    expect(contexts).toHaveLength(2);
    expect(controllers).toHaveLength(2);
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'first.mp3', {
      signal: controllers[0]!.signal,
    });
    expect(controllers[0]!.abort).toHaveBeenCalledTimes(1);
    expect(contexts[0]!.close).toHaveBeenCalledTimes(1);
  });
});
