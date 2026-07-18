import Fastify, { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import { env } from "./config/env";
import prismaPlugin from "./plugins/prisma";
import { eventsRoutes } from "./routes/events.routes";
import { alertsRoutes } from "./routes/alerts.routes";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.nodeEnv === "production" ? "info" : "debug",
      transport: env.nodeEnv === "production" ? undefined : { target: "pino-pretty" },
    },
  });

  await app.register(cors, { origin: true });
  await app.register(multipart, {
    limits: { fileSize: env.maxImageSizeBytes },
  });
  await app.register(fastifyStatic, {
    root: path.resolve(env.uploadsDir),
    prefix: "/uploads/",
  });

  await app.register(prismaPlugin);

  app.get("/health", async () => ({ status: "ok", uptime: process.uptime() }));

  await app.register(eventsRoutes, { prefix: "/api" });
  await app.register(alertsRoutes, { prefix: "/api" });

  return app;
}
