// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openExternal } from '@immediately-run/sdk/openExternal';
import { openExternalOnClick } from './externalLink';
import { HOME_SOURCE } from './routes';

vi.mock('@immediately-run/sdk/openExternal', () => ({ openExternal: vi.fn() }));

const ask = vi.mocked(openExternal);
const refusal = (code: string) => Object.assign(new Error('refused'), { code });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const click = () => {
  const event = { preventDefault: vi.fn() };
  openExternalOnClick(HOME_SOURCE)(event);
  return event;
};

let open: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  ask.mockReset();
  open = vi.spyOn(window, 'open').mockReturnValue(null);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('openExternalOnClick', () => {
  it('asks the host inside the click and keeps the anchor from navigating', async () => {
    ask.mockResolvedValue(undefined);
    const event = click();
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(ask).toHaveBeenCalledWith(HOME_SOURCE);
    await settle();
    expect(open).not.toHaveBeenCalled();
  });

  it.each([
    ['a host that cannot open links', refusal('unsupported')],
    ['no host at all (vite dev)', new Error('immediately.run: no host transport (neither injected nor __immediatelyRun__)')],
  ])('opens the tab from here on %s', async (_name, error) => {
    ask.mockRejectedValue(error);
    click();
    await settle();
    expect(open).toHaveBeenCalledWith(HOME_SOURCE, '_blank', 'noreferrer');
  });

  it.each(['declined', 'no-activation', 'forbidden', 'invalid'])('leaves a `%s` refusal alone', async (code) => {
    ask.mockRejectedValue(refusal(code));
    click();
    await settle();
    expect(open).not.toHaveBeenCalled();
    expect(vi.mocked(console.warn).mock.calls).toHaveLength(code === 'declined' ? 0 : 1);
  });
});
