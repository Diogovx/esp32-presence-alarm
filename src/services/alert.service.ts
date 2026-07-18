import { FastifyBaseLogger } from "fastify";
import { PrismaClient, Event } from "@prisma/client";
import { env } from "../config/env";

export class AlertService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly logger: FastifyBaseLogger
  ) {}

  async raiseAlert(event: Event): Promise<void> {
    const message = this.buildMessage(event);

    this.logger.warn({ eventId: event.id, deviceId: event.deviceId }, message);

    const alert = await this.prisma.alert.create({
      data: {
        eventId: event.id,
        message,
        status: "PENDING",
      },
    });

    if (!env.alertWebhookUrl) {
      this.logger.info("ALERT_WEBHOOK_URL não configurada, pulando envio de webhook.");
      return;
    }

    try {
      await this.sendWebhook(message);
      await this.prisma.alert.update({
        where: { id: alert.id },
        data: { status: "NOTIFIED", webhookSent: true },
      });
    } catch (err) {
      this.logger.error({ err }, "Falha ao enviar webhook de alerta");
      await this.prisma.alert.update({
        where: { id: alert.id },
        data: { status: "FAILED" },
      });
    }
  }

  private buildMessage(event: Event): string {
    const time = event.createdAt.toLocaleString("pt-BR");
    if (event.deviceType === "RADAR") {
      return `Presença detectada pelo dispositivo "${event.deviceId}" às ${time} (distância: ${event.distanceCm}cm)`;
    }
    return `Nova imagem capturada pelo dispositivo "${event.deviceId}" às ${time}`;
  }

  private async sendWebhook(message: string): Promise<void> {
    const body = this.buildWebhookBody(message);

    const response = await fetch(env.alertWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Webhook retornou status ${response.status}`);
    }
  }

  private buildWebhookBody(message: string): Record<string, unknown> {
    switch (env.alertWebhookProvider) {
      case "discord":
        return { content: message };
      case "slack":
        return { text: message };
      default:
        return { message };
    }
  }
}
