---
title: Mezon
description: Connect Moltbot to Mezon chat platform
---

# Mezon

Connect Moltbot to [Mezon](https://mezon.ai/), a Vietnamese chat platform similar to Discord with support for clans (servers), channels, direct messages, and built-in virtual currency.

## Features

- ✅ **Clan & Channel Support** - Access messages from Mezon clans and channels
- ✅ **Direct Messages** - Respond to DMs from Mezon users
- ✅ **Real-time Communication** - WebSocket-based instant messaging
- ✅ **Reactions** - Add emoji reactions to messages
- ✅ **Rich Content** - Support for mentions, attachments, and replies
- ✅ **Pairing & Security** - Allowlist-based access control

## Quick Start

1. **Create a Mezon Bot**
   - Visit [Mezon Developer Portal](https://mezon.ai/docs/developer/quick-start/creating-mezon-bot)
   - Create a new bot application
   - Copy the Bot ID and Bot Token

2. **Configure Moltbot**

```yaml
channels:
  mezon:
    enabled: true
    botId: "your_bot_id"
    token: "your_bot_token"
    dmPolicy: "pairing"
    allowFrom: []
```

3. **Start the Gateway**

```bash
moltbot gateway run
```

4. **Verify Connection**

```bash
moltbot channels status
```

## Configuration

### Basic Setup

The minimal configuration requires a bot ID and token:

```yaml
channels:
  mezon:
    enabled: true
    botId: "123456789"
    token: "your_bot_token_here"
```

### Token Storage

Store your token securely using a token file:

```yaml
channels:
  mezon:
    enabled: true
    botId: "123456789"
    tokenFile: "~/.clawdbot/credentials/mezon.token"
```

Create the token file:

```bash
echo "your_bot_token_here" > ~/.clawdbot/credentials/mezon.token
chmod 600 ~/.clawdbot/credentials/mezon.token
```

### Security Policies

**DM Policy**

Control who can send direct messages to your bot:

```yaml
channels:
  mezon:
    dmPolicy: "pairing" # or "open"
    allowFrom:
      - "user_id_1"
      - "user_id_2"
```

- `pairing` (default) - Only users in `allowFrom` can DM the bot
- `open` - Anyone can DM the bot (use with caution)

**Clan & Channel Access**

Configure per-clan settings:

```yaml
channels:
  mezon:
    clans:
      "clan_id_123":
        enabled: true
        channels:
          "channel_id_456":
            enabled: true
```

### Pairing Users

Add users to the allowlist:

1. Get the user's Mezon user ID
2. Add to config:

```yaml
channels:
  mezon:
    allowFrom:
      - "mezon_user_id_here"
```

3. Reload configuration:

```bash
moltbot channels reload mezon
```

## Usage

### Sending Messages

**Via CLI:**

```bash
moltbot message send "Hello from Moltbot!" \
  --channel mezon \
  --chat-room-id "channel_id"
```

**Direct Messages:**

```bash
moltbot message send "Hello!" \
  --channel mezon \
  --chat-room-id "user_id" \
  --direct
```

### Managing the Connection

**Check status:**

```bash
moltbot channels status mezon
```

**Restart connection:**

```bash
moltbot channels restart mezon
```

**List available clans and channels:**

```bash
moltbot channels list-rooms mezon
```

## Architecture

Mezon uses a clan-based structure:

- **Clans** - Communities/servers (similar to Discord guilds)
- **Channels** - Text channels within clans
- **DM Clan** - Special clan (ID: "0") for direct messages
- **Threads** - Discussion threads within channels

## Message Flow

```
Mezon User → Mezon Server → WebSocket → Moltbot Gateway → AI Model → Response → Mezon
```

1. User sends message in Mezon clan/channel
2. Mezon SDK receives message via WebSocket
3. Moltbot processes and routes to AI
4. Response sent back to Mezon channel

## Troubleshooting

### Bot Not Responding

**Check connection:**

```bash
moltbot channels status mezon --deep
```

**Verify credentials:**

```bash
moltbot config get channels.mezon.botId
moltbot config get channels.mezon.token
```

**Check logs:**

```bash
# macOS
./scripts/clawlog.sh --follow

# Linux/Windows
moltbot gateway run --verbose
```

### Permission Issues

Ensure your bot has been added to the clan:

1. Open Mezon app
2. Go to clan settings
3. Add bot using Bot ID
4. Grant necessary permissions

### DM Not Working

Check DM policy and allowlist:

```bash
moltbot config get channels.mezon.dmPolicy
moltbot config get channels.mezon.allowFrom
```

Add user to allowlist:

```bash
moltbot config set channels.mezon.allowFrom '["user_id"]'
```

## Advanced Features

### Token Transfers

Mezon supports virtual currency (tokens). The SDK provides methods for:

- Sending tokens to users
- Receiving token transfer events
- Tracking transaction history

### Interactive Messages

Create rich interactive messages with:

- Buttons
- Dropdowns
- Forms
- Date pickers

See [Mezon Interactive Messages Guide](https://mezon.ai/docs/developer/mezon-topics/interactive-message) for details.

### Voice & Video

The Mezon SDK supports voice/video events, though Moltbot currently focuses on text chat.

## Limitations

- No native command support (use text-based commands)
- Thread support limited in current implementation
- Voice/video features not implemented
- Message editing requires message object reference

## Resources

- [Mezon Platform](https://mezon.ai/)
- [Mezon SDK Documentation](https://mezon.ai/docs/developer/mezon-sdk/)
- [Creating a Mezon Bot](https://mezon.ai/docs/developer/quick-start/creating-mezon-bot)
- [Mezon Developer Portal](https://mezon.ai/docs/developer/intro)

## See Also

- [Channel Configuration](/configuration#channels)
- [Gateway Setup](/gateway/setup)
- [Security & Pairing](/security/pairing)
- [Telegram](/channels/telegram) (similar platform)
- [Discord](/channels/discord) (similar platform)
