/**
 * Simulador dos dispositivos físicos (ESP32-CAM + HLK-LD2420).
 *
 * Como o projeto normalmente rodaria com hardware real, este script imita o
 * comportamento dos firmwares: dispara requisições HTTP para a API como se
 * fosse o sensor de radar detectando presença e a câmera tirando uma foto.
 *
 * Uso:
 *   npm run simulate
 *   npm run simulate -- --distance=120
 */
import "dotenv/config";

const API_URL = process.env.API_URL ?? "http://localhost:3000";
const API_KEY = process.env.DEVICE_API_KEY ?? "";

function headers(extra: Record<string, string> = {}) {
  return {
    "Content-Type": "application/json",
    ...(API_KEY ? { "x-api-key": API_KEY } : {}),
    ...extra,
  };
}

async function simulatePresence(distanceCm: number) {
  console.log(`[HLK-LD2420] Presença detectada a ${distanceCm}cm, enviando para a API...`);

  const response = await fetch(`${API_URL}/api/events/presence`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      deviceId: "hlk-ld2420-sala",
      distanceCm,
      metadata: { simulated: true, timestamp: new Date().toISOString() },
    }),
  });

  const data = await response.json();
  console.log("Resposta da API:", data);
  return data;
}

async function simulateImageCapture() {
  console.log("[ESP32-CAM] Capturando e enviando imagem simulada...");

  // Gera um JPEG mínimo (1x1 pixel) só para exercitar o upload de verdade.
  const fakeJpegBase64 =
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=";
  const buffer = Buffer.from(fakeJpegBase64, "base64");

  const form = new FormData();
  form.append("deviceId", "esp32-cam-01");
  form.append("image", new Blob([buffer], { type: "image/jpeg" }), "capture.jpg");

  const response = await fetch(`${API_URL}/api/events/image`, {
    method: "POST",
    headers: API_KEY ? { "x-api-key": API_KEY } : undefined,
    body: form,
  });

  const data = await response.json();
  console.log("Resposta da API:", data);
  return data;
}

async function main() {
  const args = process.argv.slice(2);
  const distanceArg = args.find((a) => a.startsWith("--distance="));
  const distanceCm = distanceArg ? Number(distanceArg.split("=")[1]) : 150;

  await simulatePresence(distanceCm);
  await simulateImageCapture();
}

main().catch((err) => {
  console.error("Erro ao simular dispositivo:", err);
  process.exit(1);
});
