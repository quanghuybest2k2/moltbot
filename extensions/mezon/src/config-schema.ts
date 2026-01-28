import { z } from "zod";
import { buildChannelConfigSchema } from "clawdbot/plugin-sdk";

const allowFromEntry = z.union([z.string(), z.number()]);

const mezonDmSchema = z
  .object({
    enabled: z.boolean().optional(),
    policy: z.enum(["pairing", "allowlist", "open", "disabled"]).optional(),
    allowFrom: z.array(allowFromEntry).optional(),
  })
  .optional();

const mezonClanSchema = z
  .object({
    enabled: z.boolean().optional(),
    allow: z.boolean().optional(),
    requireMention: z.boolean().optional(),
    channels: z.record(z.string(), z.object({
      allow: z.boolean().optional(),
    })).optional(),
  })
  .optional();

const mezonAccountSchema = z.object({
  name: z.string().optional(),
  enabled: z.boolean().optional(),
  botId: z.string().optional(),
  token: z.string().optional(),
  tokenFile: z.string().optional(),
  dm: mezonDmSchema,
  clans: z.record(z.string(), mezonClanSchema).optional(),
});

export const MezonConfigSchema = mezonAccountSchema.extend({
  accounts: z.record(z.string(), mezonAccountSchema).optional(),
});

export type MezonConfig = z.infer<typeof MezonConfigSchema>;

/**
 * JSON Schema for Config UI (converted from Zod)
 */
export const mezonChannelConfigSchema = buildChannelConfigSchema(MezonConfigSchema);
