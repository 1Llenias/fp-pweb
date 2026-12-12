import type { Request, Response } from 'express';
import { daftarTerlambat, jalankanReminder } from '../services/reminder.service.js';
import { sendSuccess } from '../utils/response.js';

export async function daftarTerlambatHandler(_req: Request, res: Response) {
  return sendSuccess(res, await daftarTerlambat());
}

export async function jalankanReminderHandler(_req: Request, res: Response) {
  const hasil = await jalankanReminder();
  return sendSuccess(res, hasil, 200, 'Pengingat dijalankan');
}
