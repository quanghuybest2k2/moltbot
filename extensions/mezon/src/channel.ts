import type {
  ChannelPlugin,
  MoltbotConfig,
  ChatRoom,
  InboundMessage,
  OutboundMessage,
  ChannelStatus,
} from "clawdbot/plugin-sdk";
import { getChatChannelMeta, buildChannelConfigSchema } from "clawdbot/plugin-sdk";
import { MezonClientWrapper, type MezonClientConfig } from "./client.js";
import { getMezonRuntime } from "./runtime.js";
import { MezonConfigSchema } from "./config-schema.js";

const meta = getChatChannelMeta("mezon");

interface MezonAccount {
  botId: string;
  token: string;
  enabled?: boolean;
  dmPolicy?: string;
  allowFrom?: string[];
  clans?: Record<string, any>;
}

interface ResolvedMezonAccount {
  accountId: string;
  botId: string;
  token: string;
  enabled: boolean;
  config: {
    dmPolicy?: string;
    allowFrom?: string[];
    clans?: Record<string, any>;
  };
}

let clientInstance: MezonClientWrapper | null = null;

function resolveMezonAccount(cfg: MoltbotConfig): ResolvedMezonAccount {
  const mezonCfg = cfg.channels?.mezon as MezonAccount | undefined;

  if (!mezonCfg) {
    throw new Error("Mezon configuration not found");
  }

  return {
    accountId: "default",
    botId: mezonCfg.botId || "",
    token: mezonCfg.token || "",
    enabled: mezonCfg.enabled !== false,
    config: {
      dmPolicy: mezonCfg.dmPolicy || "pairing",
      allowFrom: mezonCfg.allowFrom || [],
      clans: mezonCfg.clans || {},
    },
  };
}

function getMezonClient(cfg: MoltbotConfig): MezonClientWrapper {
  if (!clientInstance) {
    const account = resolveMezonAccount(cfg);
    const config: MezonClientConfig = {
      botId: account.botId,
      token: account.token,
    };
    clientInstance = new MezonClientWrapper(config);
  }
  return clientInstance;
}

export const mezonPlugin: ChannelPlugin<ResolvedMezonAccount> = {
  id: "mezon",
  meta: {
    ...meta,
    quickstartAllowFrom: true,
  },
  capabilities: {
    chatTypes: ["direct", "group", "channel"],
    reactions: true,
    threads: false,
    media: true,
    nativeCommands: false,
    blockStreaming: false,
  },
  reload: { configPrefixes: ["channels.mezon"] },
  configSchema: buildChannelConfigSchema(MezonConfigSchema),
  config: {
    listAccountIds: () => ["default"],
    resolveAccount: (cfg) => resolveMezonAccount(cfg),
    defaultAccountId: () => "default",
    setAccountEnabled: () => {
      throw new Error("Not implemented");
    },
    deleteAccount: () => {
      throw new Error("Not implemented");
    },
    isConfigured: (account) => Boolean(account.botId && account.token),
    describeAccount: (account) => ({
      accountId: account.accountId,
      name: "Mezon Bot",
      enabled: account.enabled,
      configured: Boolean(account.botId && account.token),
    }),
    resolveAllowFrom: ({ cfg }) => {
      const account = resolveMezonAccount(cfg);
      return account.config.allowFrom || [];
    },
    formatAllowFrom: ({ allowFrom }) =>
      allowFrom.map((id) => id.trim()).filter(Boolean),
  },
  security: {
    resolveDmPolicy: ({ account }) => ({
      policy: (account.config.dmPolicy as any) || "pairing",
      allowFrom: account.config.allowFrom || [],
      policyPath: "channels.mezon.dmPolicy",
      allowFromPath: "channels.mezon.",
      approveHint: "Add user ID to channels.mezon.allowFrom array",
      normalizeEntry: (raw) => raw.trim(),
    }),
    collectWarnings: () => [],
  },

  async connect({ cfg }) {
    const client = getMezonClient(cfg);
    if (!client.isConnected()) {
      await client.connect();

      // Setup message handler
      client.onMessage((message) => {
        const runtime = getMezonRuntime();
        const inbound: InboundMessage = {
          channelId: "mezon",
          accountId: "default",
          platform: "mezon",
          platformMessageId: message.id || "",
          senderId: message.sender_id || "",
          senderName: message.username || message.display_name || "",
          text: message.content?.t || "",
          timestamp: new Date(
            Number(message.create_time_seconds || 0) * 1000,
          ).toISOString(),
          chatRoomId: message.channel_id || "",
          chatRoomName: message.channel_id || "",
          isDirectMessage: message.clan_id === "0",
          threadId: message.topic_id,
          mentions: message.mentions?.map((m) => m.user_id || "") || [],
        };

        // Route to Moltbot
        runtime.routing?.handleInboundMessage?.(inbound);
      });
    }
  },

  async disconnect({ cfg }) {
    if (clientInstance) {
      await clientInstance.disconnect();
      clientInstance = null;
    }
  },

  async status({ cfg }): Promise<ChannelStatus> {
    const account = resolveMezonAccount(cfg);
    const client = getMezonClient(cfg);

    return {
      configured: Boolean(account.botId && account.token),
      connected: client.isConnected(),
      enabled: account.enabled,
      issues: account.botId && account.token ? [] : ["Missing botId or token"],
    };
  },

  async listChatRooms({ cfg }): Promise<ChatRoom[]> {
    const client = getMezonClient(cfg);
    if (!client.isConnected()) {
      return [];
    }

    const rooms: ChatRoom[] = [];
    const clans = client.listClans();

    for (const clan of clans) {
      const channels = await client.listChannels(clan.id);
      for (const channel of channels) {
        rooms.push({
          id: channel.id,
          name: `${clan.name} / ${channel.name}`,
          type: "group",
        });
      }
    }

    return rooms;
  },

  async sendMessage({ cfg, message }): Promise<void> {
    const client = getMezonClient(cfg);

    if (message.isDirectMessage && message.chatRoomId) {
      await client.sendDM(message.chatRoomId, { t: message.text });
    } else if (message.chatRoomId) {
      await client.sendMessage(message.chatRoomId, { t: message.text });
    } else {
      throw new Error("Missing chatRoomId");
    }
  },

  async editMessage({ cfg, message }): Promise<void> {
    // Mezon SDK supports message.update() but needs Message object
    throw new Error("Edit not implemented yet");
  },

  async deleteMessage({ cfg, message }): Promise<void> {
    const client = getMezonClient(cfg);
    if (message.platformMessageId && message.chatRoomId) {
      await client.deleteMessage(message.chatRoomId, message.platformMessageId);
    }
  },

  async react({ cfg, message, emoji }): Promise<void> {
    const client = getMezonClient(cfg);
    if (message.platformMessageId && message.chatRoomId) {
      await client.reactToMessage(
        message.chatRoomId,
        message.platformMessageId,
        emoji,
      );
    }
  },

  async getChatRoomName({ cfg, chatRoomId }): Promise<string | undefined> {
    const client = getMezonClient(cfg);
    const channel = await client.getChannel(chatRoomId);
    return channel?.name || chatRoomId;
  },
};
