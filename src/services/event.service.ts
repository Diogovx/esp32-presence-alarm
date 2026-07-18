import { PrismaClient, DeviceType } from "@prisma/client";
import { FastifyBaseLogger } from "fastify";
import { AlertService } from "./alert.service";
import { PresencePayload } from "../types";
import { env } from "../config/env";

export class EventService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly logger: FastifyBaseLogger,
    private readonly alertService: AlertService
  ) {}

  async registerPresenceEvent(payload: PresencePayload) {
    const event = await this.prisma.event.create({
      data: {
        deviceType: DeviceType.RADAR,
        deviceId: payload.deviceId,
        distanceCm: payload.distanceCm,
        metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
      },
    });

    const withinRange =
      payload.distanceCm >= env.presenceMinDistanceCm &&
      payload.distanceCm <= env.presenceMaxDistanceCm;

    if (withinRange) {
      await this.alertService.raiseAlert(event);
    } else {
      this.logger.info(
        { eventId: event.id, distanceCm: payload.distanceCm },
        "Presença fora da faixa configurada, alerta não disparado."
      );
    }

    return event;
  }

  async registerImageEvent(deviceId: string, imagePath: string) {
    const event = await this.prisma.event.create({
      data: {
        deviceType: DeviceType.CAMERA,
        deviceId,
        imagePath,
      },
    });

    await this.alertService.raiseAlert(event);
    return event;
  }

  async listEvents(deviceType?: "RADAR" | "CAMERA", limit = 50) {
    return this.prisma.event.findMany({
      where: deviceType ? { deviceType } : undefined,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { alert: true },
    });
  }
}
