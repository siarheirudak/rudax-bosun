import * as v from 'valibot';

export const protocolVersion = 1 as const;

export const ProtocolMetaSchema = v.object({
  buildId: v.pipe(v.string(), v.minLength(1)),
  protocol: v.literal(protocolVersion),
  minClient: v.pipe(v.number(), v.integer(), v.minValue(1)),
  serverTime: v.pipe(v.string(), v.minLength(1)),
});

export type ProtocolMeta = v.InferOutput<typeof ProtocolMetaSchema>;
