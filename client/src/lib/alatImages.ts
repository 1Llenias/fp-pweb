import type { Alat } from '@fp-pweb/shared';

const IMAGE_BY_ID: Record<string, string> = {
  seed_alat_esp32: '/images/alat/esp32.jpg',
  seed_alat_uno: '/images/alat/arduino-uno.jpg',
  seed_alat_dht22: '/images/alat/dht22.jpg',
  seed_alat_hcsr04: '/images/alat/hcsr04.jpg',
  seed_alat_mq2: '/images/alat/mq2.jpg',
  seed_alat_relay: '/images/alat/relay.jpg',
  seed_alat_servo: '/images/alat/servo.jpg',
  seed_alat_oled: '/images/alat/oled.jpg',
  seed_alat_buzzer: '/images/alat/buzzer.jpg',
  seed_alat_llc: '/images/alat/llc.jpg',
  seed_alat_jumper_mm: '/images/alat/jumper.jpg',
  seed_alat_jumper_mf: '/images/alat/jumper.jpg',
  seed_alat_usb_micro: '/images/alat/usb-micro.svg',
  seed_alat_breadboard: '/images/alat/breadboard.jpg',
  seed_alat_resistor220: '/images/alat/resistor.jpg',
  seed_alat_led5mm: '/images/alat/led-red.svg',
};

const KEYWORD_MATCHERS: Array<{ pattern: RegExp; src: string }> = [
  { pattern: /esp\s*32|esp\s*8266|nodemcu/i, src: '/images/alat/esp32.jpg' },
  { pattern: /arduino|uno|mega|nano/i, src: '/images/alat/arduino-uno.jpg' },
  { pattern: /dht\s*11|dht\s*22|suhu|kelembap/i, src: '/images/alat/dht22.jpg' },
  { pattern: /hc-?sr04|ultrason|jarak/i, src: '/images/alat/hcsr04.jpg' },
  { pattern: /mq-?\d|gas|asap/i, src: '/images/alat/mq2.jpg' },
  { pattern: /relay/i, src: '/images/alat/relay.jpg' },
  { pattern: /servo|sg90|motor/i, src: '/images/alat/servo.jpg' },
  { pattern: /oled|ssd1306|lcd|layar/i, src: '/images/alat/oled.jpg' },
  { pattern: /buzzer|alarm/i, src: '/images/alat/buzzer.jpg' },
  { pattern: /level\s*converter|llc|logika/i, src: '/images/alat/llc.jpg' },
  { pattern: /jumper/i, src: '/images/alat/jumper.jpg' },
  { pattern: /usb/i, src: '/images/alat/usb-micro.svg' },
  { pattern: /breadboard|project\s*board/i, src: '/images/alat/breadboard.jpg' },
  { pattern: /resistor|ohm/i, src: '/images/alat/resistor.jpg' },
  { pattern: /\bled\b|dioda/i, src: '/images/alat/led-red.svg' },
];

export interface AlatPresetImage {
  label: string;
  src: string;
}

export const PRESET_ALAT_IMAGES: AlatPresetImage[] = [
  { label: 'ESP32 DevKit', src: '/images/alat/esp32.jpg' },
  { label: 'Arduino Uno', src: '/images/alat/arduino-uno.jpg' },
  { label: 'Sensor DHT22', src: '/images/alat/dht22.jpg' },
  { label: 'Ultrasonik HC-SR04', src: '/images/alat/hcsr04.jpg' },
  { label: 'Sensor Gas MQ-2', src: '/images/alat/mq2.jpg' },
  { label: 'Modul Relay', src: '/images/alat/relay.jpg' },
  { label: 'Motor Servo', src: '/images/alat/servo.jpg' },
  { label: 'OLED I2C', src: '/images/alat/oled.jpg' },
  { label: 'Buzzer', src: '/images/alat/buzzer.jpg' },
  { label: 'Level Converter', src: '/images/alat/llc.jpg' },
  { label: 'Breadboard', src: '/images/alat/breadboard.jpg' },
  { label: 'Resistor', src: '/images/alat/resistor.jpg' },
  { label: 'Kabel Jumper', src: '/images/alat/jumper.jpg' },
  { label: 'Kabel USB', src: '/images/alat/usb-micro.svg' },
  { label: 'LED 5mm', src: '/images/alat/led-red.svg' },
];

/**
 * Resolves an image for any seeded or newly created IoT device:
 * 1) Explicit `imageUrl` saved in DB (uploaded/URL/preset)
 * 2) Seeded device ID mapping
 * 3) Device name keyword matcher
 * Returns null if no match is found (caller renders a clean IoT fallback graphic).
 */
export function getAlatImageSrc(
  alat: Pick<Alat, 'id' | 'nama'> & { imageUrl?: string | null },
): string | null {
  if (alat.imageUrl) return alat.imageUrl;
  if (IMAGE_BY_ID[alat.id]) return IMAGE_BY_ID[alat.id];
  const found = KEYWORD_MATCHERS.find((entry) => entry.pattern.test(alat.nama));
  return found ? found.src : null;
}
