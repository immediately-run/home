// The click handler for a link that leaves the platform (IR-385).
//
// Home's frame may not open windows, so an `<a target="_blank">` does nothing there by
// itself. The host opens the tab: `openExternal` hands it the address, inside the click.
// The `href` and `target` stay on the anchor for copy-link and for `vite dev`, where there
// is no host to ask.
import { openExternal } from '@immediately-run/sdk/openExternal';

/** What the SDK rejects with when no host runtime exists (`vite dev`). It has no code. */
const NO_HOST_TRANSPORT = 'no host transport';

export function openExternalOnClick(href: string) {
  return (event: { preventDefault(): void }): void => {
    // Before the host's answer: by the time that arrives the click is over.
    event.preventDefault();
    openExternal(href).catch((error: unknown) => {
      const code = (error as { code?: unknown } | null)?.code;
      const noHost = code === undefined && error instanceof Error && error.message.includes(NO_HOST_TRANSPORT);
      if (code === 'unsupported' || noHost) window.open(href, '_blank', 'noreferrer');
      // `declined` is the person saying no. The host shows nothing for any other refusal.
      else if (code !== 'declined') console.warn(`[home] the host did not open ${href}: ${String(code ?? error)}`);
    });
  };
}
