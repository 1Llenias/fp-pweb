import cron from 'node-cron';
import { env } from '../config/env.js';
import { jalankanReminder } from '../services/reminder.service.js';

// Satu jadwal harian. Dimatikan otomatis saat testing agar tidak ikut jalan di unit test.
export function startReminderJob(): void {
  if (!env.REMINDER_ENABLED) {
    console.log('[reminder] job dinonaktifkan (REMINDER_ENABLED=false).');
    return;
  }
  if (env.NODE_ENV === 'test') return;
  if (!cron.validate(env.REMINDER_CRON)) {
    console.warn(`[reminder] ekspresi cron tidak valid: "${env.REMINDER_CRON}". Job tidak dijalankan.`);
    return;
  }

  cron.schedule(
    env.REMINDER_CRON,
    () => {
      void jalankanReminder()
        .then((hasil) =>
          console.log(
            `[reminder] selesai: ${hasil.jumlahTerlambat} terlambat, terkirim=${hasil.terkirim} (${hasil.target})`,
          ),
        )
        .catch((error: unknown) => console.error('[reminder] gagal:', error));
    },
    { timezone: env.REMINDER_TZ },
  );

  console.log(
    `[reminder] job aktif: "${env.REMINDER_CRON}" (${env.REMINDER_TZ}) -> ${env.DISCORD_WEBHOOK_URL ? 'Discord' : 'log server'}`,
  );
}
