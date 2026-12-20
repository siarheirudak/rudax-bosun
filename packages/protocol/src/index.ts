import * as v from 'valibot';

export const protocolVersion = 1 as const;

export const minClientVersion = 1 as const;

export const ProtocolMetaSchema = v.object({
  buildId: v.pipe(v.string(), v.minLength(1)),
  protocol: v.literal(protocolVersion),
  minClient: v.pipe(v.number(), v.integer(), v.minValue(1)),
  serverTime: v.pipe(v.string(), v.minLength(1)),
});

export type ProtocolMeta = v.InferOutput<typeof ProtocolMetaSchema>;

export const ProblemDetailsSchema = v.object({
  type: v.pipe(v.string(), v.minLength(1)),
  title: v.pipe(v.string(), v.minLength(1)),
  status: v.pipe(v.number(), v.integer(), v.minValue(400), v.maxValue(599)),
  detail: v.optional(v.string()),
  instance: v.optional(v.string()),
});

export type ProblemDetails = v.InferOutput<typeof ProblemDetailsSchema>;
