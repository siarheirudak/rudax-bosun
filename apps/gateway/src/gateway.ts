export type GatewayOptions = {
  staticRoot: string;
  dbPath: string;
  buildId: string;
  now?: () => Date;
};

export type Gateway = {
  fetch(request: Request): Response | Promise<Response>;
};

export function createGateway(_options: GatewayOptions): Gateway {
  throw new Error('not implemented');
}

export type StartGatewayOptions = {
  staticRoot?: string;
  dbPath?: string;
  buildId?: string;
  hostname?: string;
  port?: number;
};

export type RunningGateway = {
  url: string;
  close(): Promise<void>;
};

export function startGateway(_options?: StartGatewayOptions): Promise<RunningGateway> {
  throw new Error('not implemented');
}
