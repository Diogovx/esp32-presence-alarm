export const presenceEventSchema = {
  body: {
    type: "object",
    required: ["deviceId", "distanceCm"],
    properties: {
      deviceId: { type: "string", minLength: 1 },
      distanceCm: { type: "number", minimum: 0 },
      metadata: { type: "object", additionalProperties: true },
    },
  },
} as const;

export const listEventsQuerySchema = {
  querystring: {
    type: "object",
    properties: {
      deviceType: { type: "string", enum: ["RADAR", "CAMERA"] },
      limit: { type: "integer", minimum: 1, maximum: 200, default: 50 },
    },
  },
} as const;
