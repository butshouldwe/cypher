import { afterEach, expect } from 'vitest';
import { commands, page } from 'vitest/browser';

const property = (node, name) => node.properties?.find((p) => p.name === name)?.value.value;

// Count additions to the same non-atomic log, not the number of times a string
// appears on screen. The last token can land before the streaming flag changes.
afterEach(async ({ task }) => {
  if (
    !['ai-chat-kit--conversation-replies', 'ai-chat-kit--thread-replies'].includes(
      task.meta.storyId,
    )
  )
    return;
  await expect.poll(() => document.querySelector('[role="log"]')?.ariaLive).toBeNull();
  let logId;
  const seen = new Map();
  async function check(action, expected, liveReplies) {
    if (action) await page.getByRole('button', { name: action, exact: true }).click();
    const { nodes } = await commands.storyTree();
    const byId = new Map(nodes.map((node) => [node.nodeId, node]));
    const live = nodes.filter((node) => property(node, 'live'));
    const log = nodes.find((node) => node.role.value === 'log');
    expect(log).toBeDefined();
    logId ??= log.backendDOMNodeId;
    expect(log.backendDOMNodeId).toBe(logId);
    expect(property(log, 'live')).toBe('polite');
    expect(property(log, 'atomic')).toBe(false);
    expect(nodes.some((node) => property(node, 'busy'))).toBe(false);

    function text(node) {
      if (node.role.value === 'button') return [];
      if (node.role.value === 'StaticText') return [node];
      return node.childIds.flatMap((id) => text(byId.get(id)));
    }
    const lines = text(log);
    expect(
      lines.map((line) => line.name.value.toLowerCase()),
      action,
    ).toEqual(expected);
    const label = lines.find((line) => line.name.value.toLowerCase() === 'thinking…');
    if (label) {
      let parent = byId.get(label.parentId);
      while (parent !== log && parent.role.value !== 'group') parent = byId.get(parent.parentId);
      expect(parent.role.value, 'thinking label needs its own group').toBe('group');
    }
    // A stream needs its own source even when buttons arrive in the same update.
    // History and messages that mount complete must not acquire one.
    const replies = live.filter((node) => node !== log);
    expect(
      replies.map((node) => text(node).map((line) => line.name.value)),
      action,
    ).toEqual(liveReplies);
    for (const reply of replies) expect(property(reply, 'live')).toBe('polite');
    if (action === 'Stop second') {
      expect(
        nodes.filter((node) => node.role.value === 'button').map((node) => node.name.value),
      ).toEqual(expect.arrayContaining(['Copy', 'Retry reply']));
    }
    for (const line of lines) {
      const key = line.name.value;
      if (!seen.has(key)) seen.set(key, line.backendDOMNodeId);
      expect(line.backendDOMNodeId, key).toBe(seen.get(key));
    }
  }
  const history = ['previous answer'];
  const thinking = [...history, 'thinking…'];
  const first = [...history, 'first answer'];
  const both = [...first, 'second'];
  const finished = [['First answer'], ['Second']];
  await check(undefined, history, []);
  await check('Start replies', thinking, [[], []]);
  await check('Add words', thinking, [[], []]);
  await check('Finish first', first, [['First answer'], []]);
  await check('Stop second', both, finished);
  await check('Retry', both, [...finished, []]);
  await check('Simulate error', [...both, 'connection lost'], finished);
});
