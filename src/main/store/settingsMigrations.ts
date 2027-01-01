import { z } from 'zod';
import { AppearanceSettings, DEFAULT_APPEARANCE } from '@gepard/common';

// Files written before versioning existed have no `version` field.
const SettingsV1 = z.object({
  version: z.undefined().optional(),
  theme: z.object({ templateId: z.string().nullable() }),
  locale: z.object({ localeId: z.string().nullable() }).default({ localeId: null }),
  extensions: z.record(z.string(), z.boolean()),
  keybindings: z.record(z.string(), z.string()).default({}),
  hiddenFiles: z.array(z.string()).default([]),
  colorModulation: z.array(z.string()).default([]),
});

const SettingsV2 = SettingsV1.omit({ keybindings: true }).extend({
  version: z.literal(2),
  keybindings: z.record(z.string(), z.array(z.string())).default({}),
});

const SettingsV3 = SettingsV2.omit({ version: true }).extend({
  version: z.literal(3),
  appearance: AppearanceSettings.default(DEFAULT_APPEARANCE),
});

export const CURRENT_SETTINGS_VERSION = 3 as const;

function v1ToV2(v1: z.output<typeof SettingsV1>): z.output<typeof SettingsV2> {
  return {
    ...v1,
    version: 2,
    keybindings: Object.fromEntries(Object.entries(v1.keybindings).map(([id, key]) => [id, [key]])),
  };
}

function v2ToV3(v2: z.output<typeof SettingsV2>): z.output<typeof SettingsV3> {
  return { ...v2, version: CURRENT_SETTINGS_VERSION, appearance: DEFAULT_APPEARANCE };
}

// Each older version is parsed by its own schema and chained forward to the current one.
export const SettingsFile = z.union([
  SettingsV3,
  SettingsV2.transform(v2ToV3),
  SettingsV1.transform(v1ToV2).transform(v2ToV3),
]);
export type SettingsFile = z.output<typeof SettingsFile>;
