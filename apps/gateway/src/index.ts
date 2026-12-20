export const gatewayPlaceholder = {
  name: 'rudax-bosun-gateway',
} as const;

export type { EventInput, EventLog, EventRecord } from './event-log.js';
export { openEventLog } from './event-log.js';
export type {
  Gateway,
  GatewayOptions,
  RunningGateway,
  StartGatewayOptions,
} from './gateway.js';
export { createGateway, startGateway } from './gateway.js';
