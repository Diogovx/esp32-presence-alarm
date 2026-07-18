import "dotenv/config";

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? "0.0.0.0",
  databaseUrl: required("DATABASE_URL", "file:./dev.db"),
  uploadsDir: process.env.UPLOADS_DIR ?? "uploads",
  maxImageSizeBytes: Number(process.env.MAX_IMAGE_SIZE_BYTES ?? 5 * 1024 * 1024), // 5MB
  presenceMinDistanceCm: Number(process.env.PRESENCE_MIN_DISTANCE_CM ?? 0),
  presenceMaxDistanceCm: Number(process.env.PRESENCE_MAX_DISTANCE_CM ?? 600),
  deviceApiKey: process.env.DEVICE_API_KEY ?? "",
  alertWebhookUrl: process.env.ALERT_WEBHOOK_URL ?? "",
  alertWebhookProvider: (process.env.ALERT_WEBHOOK_PROVIDER ?? "discord") as
    | "discord"
    | "slack"
    | "generic",
};
