import { MezonClient } from "mezon-sdk";
import type { ChannelMessage, TextChannel, Message, Clan } from "mezon-sdk";

export interface MezonClientConfig {
  botId: string;
  token: string;
  host?: string;
  port?: string;
  useSSL?: boolean;
}

export class MezonClientWrapper {
  private client: MezonClient | null = null;
  private config: MezonClientConfig;
  private messageHandlers: Set<(message: ChannelMessage) => void> = new Set();

  constructor(config: MezonClientConfig) {
    this.config = config;
  }

  async connect(): Promise<void> {
    if (this.client) {
      return;
    }

    this.client = new MezonClient({
      botId: this.config.botId,
      token: this.config.token,
      host: this.config.host || "gw.mezon.ai",
      port: this.config.port || "443",
      useSSL: this.config.useSSL !== false,
    });

    // Setup message listener
    this.client.onChannelMessage((message: ChannelMessage) => {
      // Ignore bot's own messages
      if (message.sender_id === this.client?.clientId) {
        return;
      }
      for (const handler of this.messageHandlers) {
        handler(message);
      }
    });

    await this.client.login();
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      this.client.closeSocket();
      this.client = null;
    }
  }

  onMessage(handler: (message: ChannelMessage) => void): void {
    this.messageHandlers.add(handler);
  }

  removeMessageHandler(handler: (message: ChannelMessage) => void): void {
    this.messageHandlers.delete(handler);
  }

  async getChannel(channelId: string): Promise<TextChannel | null> {
    if (!this.client) {
      throw new Error("Client not connected");
    }
    try {
      return await this.client.channels.fetch(channelId);
    } catch {
      return null;
    }
  }

  async getClan(clanId: string): Promise<Clan | null> {
    if (!this.client) {
      throw new Error("Client not connected");
    }
    const clan = this.client.clans.get(clanId);
    if (clan) {
      return clan;
    }
    try {
      return await this.client.clans.fetch(clanId);
    } catch {
      return null;
    }
  }

  async sendMessage(
    channelId: string,
    content: { t: string },
    options?: {
      mentions?: Array<{ user_id: string }>;
      attachments?: Array<{ url: string; filename: string; filetype: string }>;
    },
  ): Promise<any> {
    if (!this.client) {
      throw new Error("Client not connected");
    }

    const channel = await this.getChannel(channelId);
    if (!channel) {
      throw new Error(`Channel ${channelId} not found`);
    }

    return await channel.send(content, options?.mentions, options?.attachments);
  }

  async sendDM(userId: string, content: { t: string }): Promise<any> {
    if (!this.client) {
      throw new Error("Client not connected");
    }

    const dmClan = this.client.clans.get("0");
    if (!dmClan) {
      throw new Error("DM clan not available");
    }

    const user = await dmClan.users.fetch(userId);
    return await user.sendDM(content);
  }

  async replyToMessage(message: Message, content: { t: string }): Promise<any> {
    return await message.reply(content);
  }

  async deleteMessage(channelId: string, messageId: string): Promise<void> {
    if (!this.client) {
      throw new Error("Client not connected");
    }

    const channel = await this.getChannel(channelId);
    if (!channel) {
      throw new Error(`Channel ${channelId} not found`);
    }

    const message = await channel.messages.fetch(messageId);
    if (message) {
      await message.delete();
    }
  }

  async reactToMessage(
    channelId: string,
    messageId: string,
    emoji: string,
  ): Promise<void> {
    if (!this.client) {
      throw new Error("Client not connected");
    }

    const channel = await this.getChannel(channelId);
    if (!channel) {
      throw new Error(`Channel ${channelId} not found`);
    }

    const message = await channel.messages.fetch(messageId);
    if (message) {
      await message.react({
        emoji_id: emoji,
        emoji: emoji,
        count: 1,
        action_delete: false,
      });
    }
  }

  listClans(): Array<{ id: string; name: string }> {
    if (!this.client) {
      return [];
    }

    const clans: Array<{ id: string; name: string }> = [];
    const clanEntries = Array.from(this.client.clans.cache?.entries() || []);

    for (const [id, clan] of clanEntries) {
      if (id !== "0") {
        // Skip DM clan
        clans.push({ id, name: clan.name || id });
      }
    }

    return clans;
  }

  async listChannels(
    clanId: string,
  ): Promise<Array<{ id: string; name: string }>> {
    const clan = await this.getClan(clanId);
    if (!clan) {
      return [];
    }

    await clan.loadChannels();

    const channels: Array<{ id: string; name: string }> = [];
    const channelEntries = Array.from(clan.channels.cache?.entries() || []);

    for (const [id, channel] of channelEntries) {
      channels.push({ id, name: channel.name || id });
    }

    return channels;
  }

  getClientId(): string | undefined {
    return this.client?.clientId;
  }

  isConnected(): boolean {
    return this.client !== null;
  }
}
