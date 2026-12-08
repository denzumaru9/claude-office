export type {
  GatewayAdapter,
  SessionHandle,
  AgentEventCallback,
  SessionOptions,
  SessionInfo,
} from './adapter.js';

import type { GatewayAdapter } from './adapter.js';
import { ClaudeAdapter } from './claude-adapter.js';
import { MockAdapter } from './mock-adapter.js';

export function createAdapter(
  mode: 'claude' | 'mock' = 'mock',
): GatewayAdapter {
  if (mode === 'mock') {
    console.log('[RigelHQ] Using MOCK adapter — no AI API calls');
    return new MockAdapter();
  }

  console.log('[RigelHQ] Using Claude adapter');
  return new ClaudeAdapter();
}
