import { createRoot, Root } from 'react-dom/client';
import { createElement } from 'react';
import { Widget } from './components/Widget';
import type { WidgetConfig, WidgetAPI } from './types';

let root: Root | null = null;
let container: HTMLElement | null = null;

const AccountAgent: WidgetAPI = {
  init(config: WidgetConfig) {
    // Create container if it doesn't exist
    if (!container) {
      container = document.createElement('div');
      container.id = 'accountagent-widget';
      document.body.appendChild(container);
    }

    // Create React root
    if (!root) {
      root = createRoot(container);
    }

    // Render widget
    root.render(createElement(Widget, { config }));

    return this;
  },

  open() {
    const event = new CustomEvent('accountagent:open');
    window.dispatchEvent(event);
  },

  close() {
    const event = new CustomEvent('accountagent:close');
    window.dispatchEvent(event);
  },

  destroy() {
    if (root) {
      root.unmount();
      root = null;
    }
    if (container) {
      container.remove();
      container = null;
    }
  },

  on(event: string, callback: (...args: unknown[]) => void) {
    window.addEventListener(`accountagent:${event}`, (e) => {
      callback((e as CustomEvent).detail);
    });
    return this;
  },
};

// Auto-init if config is on window
if (typeof window !== 'undefined') {
  (window as unknown as { AccountAgent: WidgetAPI }).AccountAgent = AccountAgent;

  // Check for auto-init config
  const autoConfig = (window as unknown as { AccountAgentConfig?: WidgetConfig }).AccountAgentConfig;
  if (autoConfig) {
    AccountAgent.init(autoConfig);
  }
}

export { AccountAgent };
export type { WidgetConfig, WidgetAPI };
export { Widget } from './components/Widget';
