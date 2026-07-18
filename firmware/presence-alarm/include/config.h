#pragma once

// ===== Wi-Fi =====
#define WIFI_SSID "SUA_REDE"
#define WIFI_PASSWORD "SUA_SENHA"

// ===== API =====
#define API_BASE_URL "http://192.168.1.100:3000" // IP do servidor rodando a API Fastify
#define DEVICE_API_KEY ""                         // mesmo valor de DEVICE_API_KEY no .env da API
#define DEVICE_ID "esp32-cam-01"

// ===== HLK-LD2420 =====
// Pino digital ligado à saída OT1 do sensor (vai a HIGH quando detecta presença
// dentro da distância configurada no próprio sensor via UART/app de config).
// GPIO13 é livre na maioria das ESP32-CAM AI-Thinker (não usado por câmera/SD).
#define PRESENCE_PIN 13

// Intervalo mínimo entre duas capturas consecutivas, para não spammar a API
// caso a presença permaneça detectada por muito tempo.
#define MIN_INTERVAL_BETWEEN_SHOTS_MS 15000

// ===== Pinos da câmera (módulo AI-Thinker ESP32-CAM) =====
// Se você usa outro modelo (TTGO T-Camera, M5Stack, etc), troque esses valores.
#define PWDN_GPIO_NUM 32
#define RESET_GPIO_NUM -1
#define XCLK_GPIO_NUM 0
#define SIOD_GPIO_NUM 26
#define SIOC_GPIO_NUM 27

#define Y9_GPIO_NUM 35
#define Y8_GPIO_NUM 34
#define Y7_GPIO_NUM 39
#define Y6_GPIO_NUM 36
#define Y5_GPIO_NUM 21
#define Y4_GPIO_NUM 19
#define Y3_GPIO_NUM 18
#define Y2_GPIO_NUM 5
#define VSYNC_GPIO_NUM 25
#define HREF_GPIO_NUM 23
#define PCLK_GPIO_NUM 22

// LED flash embutido na placa (opcional, pisca ao capturar)
#define FLASH_LED_GPIO_NUM 4
