export interface PresencePayload {
  deviceId: string;
  distanceCm: number;
  metadata?: Record<string, unknown>;
}

export interface ImageEventResult {
  eventId: string;
  imagePath: string;
}
