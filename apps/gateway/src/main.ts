import { startGateway } from './gateway.js';

const running = await startGateway();
process.stdout.write(`rudax-bosun gateway listening on ${running.url}\n`);

async function shutdown(): Promise<void> {
  await running.close();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
