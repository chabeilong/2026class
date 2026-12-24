import { z } from 'zod';

import {
  IDLE_RESET_SECONDS_MAX,
  IDLE_RESET_SECONDS_MIN,
  PET_APPEARANCE_IDS,
  PET_SCALE_MAX,
  PET_SCALE_MIN,
  REMINDER_MINUTES_MAX,
  REMINDER_MINUTES_MIN,
  SNOOZE_MINUTES_MAX,
  SNOOZE_MINUTES_MIN,
} from './constants';
import type { Settings, WindowPosition } from './types';

export const settingsSchema = z
  .object({
    reminderMinutes: z.number().int().min(REMINDER_MINUTES_MIN).max(REMINDER_MINUTES_MAX),
    snoozeMinutes: z.number().int().min(SNOOZE_MINUTES_MIN).max(SNOOZE_MINUTES_MAX),
    idleResetSeconds: z.number().int().min(IDLE_RESET_SECONDS_MIN).max(IDLE_RESET_SECONDS_MAX),
    launchAtLogin: z.boolean(),
    alwaysOnTop: z.boolean(),
    petScale: z.number().min(PET_SCALE_MIN).max(PET_SCALE_MAX),
    petAppearance: z.enum(PET_APPEARANCE_IDS),
    soundEnabled: z.boolean(),
    paused: z.boolean(),
  })
  .strict();

export const dragStartPayloadSchema = z
  .object({
    offsetX: z.number().finite(),
    offsetY: z.number().finite(),
  })
  .strict();

export const booleanSchema = z.boolean();

export const reminderActionSchema = z.enum(['shown', 'snoozed', 'dismissed']);

export const windowPositionSchema = z
  .object({
    x: z.number().int(),
    y: z.number().int(),
  })
  .strict();

export const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export function parseSettings(input: unknown): Settings {
  return settingsSchema.parse(input);
}

export function parseSettingsSafe(input: unknown): ReturnType<typeof settingsSchema.safeParse> {
  return settingsSchema.safeParse(input);
}

export function parseWindowPosition(input: unknown): WindowPosition {
  return windowPositionSchema.parse(input);
}
