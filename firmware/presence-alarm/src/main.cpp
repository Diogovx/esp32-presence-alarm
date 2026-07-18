#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include "esp_camera.h"
#include "config.h"

unsigned long lastShotAt = 0;

// ---------- Wi-Fi ----------
void connectWiFi() {
  Serial.printf("Conectando ao Wi-Fi \"%s\"...\n", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\nWi-Fi conectado! IP: %s\n", WiFi.localIP().toString().c_str());
}

// ---------- Câmera ----------
bool initCamera() {
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;
  config.pin_d0 = Y2_GPIO_NUM;
  config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM;
  config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM;
  config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM;
  config.pin_d7 = Y9_GPIO_NUM;
  config.pin_xclk = XCLK_GPIO_NUM;
  config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM;
  config.pin_href = HREF_GPIO_NUM;
  config.pin_sscb_sda = SIOD_GPIO_NUM;
  config.pin_sscb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM;
  config.pin_reset = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;

  if (psramFound()) {
    config.frame_size = FRAMESIZE_VGA;
    config.jpeg_quality = 12;
    config.fb_count = 2;
  } else {
    config.frame_size = FRAMESIZE_QVGA;
    config.jpeg_quality = 15;
    config.fb_count = 1;
  }

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("Falha ao iniciar câmera: 0x%x\n", err);
    return false;
  }
  return true;
}

bool sendPhotoToApi(camera_fb_t *fb) {
  HTTPClient http;
  String url = String(API_BASE_URL) + "/api/events/image";
  http.begin(url);

  if (strlen(DEVICE_API_KEY) > 0) {
    http.addHeader("x-api-key", DEVICE_API_KEY);
  }

  String boundary = "----esp32camboundary";
  http.addHeader("Content-Type", "multipart/form-data; boundary=" + boundary);

  String head = "--" + boundary + "\r\n"
    "Content-Disposition: form-data; name=\"deviceId\"\r\n\r\n" + String(DEVICE_ID) + "\r\n"
    "--" + boundary + "\r\n"
    "Content-Disposition: form-data; name=\"image\"; filename=\"capture.jpg\"\r\n"
    "Content-Type: image/jpeg\r\n\r\n";
  String tail = "\r\n--" + boundary + "--\r\n";

  size_t totalLen = head.length() + fb->len + tail.length();
  uint8_t *body = (uint8_t *)malloc(totalLen);
  if (!body) {
    Serial.println("Sem memória para montar o corpo da requisição.");
    http.end();
    return false;
  }

  memcpy(body, head.c_str(), head.length());
  memcpy(body + head.length(), fb->buf, fb->len);
  memcpy(body + head.length() + fb->len, tail.c_str(), tail.length());

  int statusCode = http.POST(body, totalLen);
  Serial.printf("POST /api/events/image -> HTTP %d\n", statusCode);
  if (statusCode > 0) {
    Serial.println(http.getString());
  }

  free(body);
  http.end();
  return statusCode >= 200 && statusCode < 300;
}

void captureAndSend() {
  digitalWrite(FLASH_LED_GPIO_NUM, HIGH);
  camera_fb_t *fb = esp_camera_fb_get();
  digitalWrite(FLASH_LED_GPIO_NUM, LOW);

  if (!fb) {
    Serial.println("Falha ao capturar frame da câmera.");
    return;
  }

  sendPhotoToApi(fb);
  esp_camera_fb_return(fb);
}

void setup() {
  Serial.begin(115200);
  pinMode(PRESENCE_PIN, INPUT);
  pinMode(FLASH_LED_GPIO_NUM, OUTPUT);
  digitalWrite(FLASH_LED_GPIO_NUM, LOW);

  connectWiFi();

  if (!initCamera()) {
    Serial.println("Não foi possível iniciar a câmera. Reiniciando em 5s...");
    delay(5000);
    ESP.restart();
  }

  Serial.println("Sistema pronto. Monitorando presença...");
}

void loop() {
  bool presenceDetected = digitalRead(PRESENCE_PIN) == HIGH;
  unsigned long now = millis();

  if (presenceDetected && (now - lastShotAt) >= MIN_INTERVAL_BETWEEN_SHOTS_MS) {
    Serial.println("Presença detectada pelo HLK-LD2420! Capturando foto...");
    captureAndSend();
    lastShotAt = now;
  }

  delay(200);
}
