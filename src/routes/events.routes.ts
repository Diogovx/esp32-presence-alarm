import { FastifyInstance } from "fastify";
import path from "node:path";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { EventService } from "../services/event.service";
import { AlertService } from "../services/alert.service";
import { presenceEventSchema, listEventsQuerySchema } from "../schemas/event.schema";
import { env } from "../config/env";

export async function eventsRoutes(app: FastifyInstance) {
  const alertService = new AlertService(app.prisma, app.log);
  const eventService = new EventService(app.prisma, app.log, alertService);

  app.addHook("preHandler", async (request, reply) => {
    if (!env.deviceApiKey) return; // (dev)
    const key = request.headers["x-api-key"];
    if (key !== env.deviceApiKey) {
      return reply.code(401).send({ error: "API key inválida ou ausente." });
    }
  });

  // POST /api/events/presence
  app.post("/events/presence", { schema: presenceEventSchema }, async (request, reply) => {
    const body = request.body as {
      deviceId: string;
      distanceCm: number;
      metadata?: Record<string, unknown>;
    };

    const event = await eventService.registerPresenceEvent(body);
    return reply.code(201).send(event);
  });

  // POST /api/events/image
  app.post("/events/image", async (request, reply) => {
    const file = await request.file();
    if (!file) {
      return reply.code(400).send({ error: "Nenhuma imagem enviada (campo 'image')." });
    }

    const deviceIdField = file.fields.deviceId as { value?: string } | undefined;
    const deviceId = deviceIdField?.value ?? "esp32-cam-unknown";

    const ext = path.extname(file.filename) || ".jpg";
    const filename = `${Date.now()}-${randomUUID()}${ext}`;
    const destPath = path.join(env.uploadsDir, filename);

    await fs.mkdir(env.uploadsDir, { recursive: true });
    await fs.writeFile(destPath, await file.toBuffer());

    const event = await eventService.registerImageEvent(deviceId, `/uploads/${filename}`);
    return reply.code(201).send(event);
  });

  // GET /api/events
  app.get("/events", { schema: listEventsQuerySchema }, async (request) => {
    const { deviceType, limit } = request.query as {
      deviceType?: "RADAR" | "CAMERA";
      limit?: number;
    };
    return eventService.listEvents(deviceType, limit);
  });
}
