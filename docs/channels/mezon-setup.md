---
title: Mezon Setup
description: Step-by-step guide to setting up Moltbot with Mezon
---

# Mezon Setup Guide

This guide walks you through setting up Moltbot with the Mezon chat platform.

## Prerequisites

- Moltbot installed (see [Installation](/install))
- A Mezon account ([create one](https://mezon.ai/))
- Access to create/manage bots in Mezon

## Step 1: Create a Mezon Bot

1. **Visit Mezon Developer Portal**
   - Go to [Mezon Developer Portal](https://mezon.ai/)
   - Log in with your Mezon account

2. **Create New Application**
   - Click "Create Application"
   - Enter a name for your bot
   - Select application type: "Bot"

3. **Configure Bot**
   - Navigate to "Bot" section
   - Click "Add Bot"
   - Confirm bot creation

4. **Copy Credentials**
   - **Bot ID**: Found in bot settings
   - **Bot Token**: Click "Copy Token" (keep this secret!)

## Step 2: Add Bot to Your Clan

1. **Generate Invite Link**
   - In bot settings, go to "OAuth2" → "URL Generator"
   - Select bot permissions:
     - `Read Messages`
     - `Send Messages`
     - `Embed Links`
     - `Attach Files`
     - `Add Reactions`
   - Copy the generated URL

2. **Invite Bot**
   - Open the invite URL in your browser
   - Select the clan (server) to add bot to
   - Click "Authorize"

3. **Verify Bot Presence**
   - Open Mezon app
   - Go to your clan
   - Check member list - bot should appear offline initially

## Step 3: Configure Moltbot

### Option A: Interactive Setup (Recommended)

Run the onboarding wizard:

```bash
moltbot onboard
```

Select "Mezon" and follow the prompts.

### Option B: Manual Configuration

1. **Edit Configuration File**

```bash
moltbot config edit
```

2. **Add Mezon Configuration**

```yaml
channels:
  mezon:
    enabled: true
    botId: "your_bot_id_here"
    token: "your_bot_token_here"
    dmPolicy: "pairing"
    allowFrom: []
```

3. **Save and Exit**

### Option C: CLI Commands

```bash
# Set bot ID
moltbot config set channels.mezon.botId "your_bot_id"

# Set token (use tokenFile for security)
echo "your_bot_token" > ~/.clawdbot/credentials/mezon.token
moltbot config set channels.mezon.tokenFile "~/.clawdbot/credentials/mezon.token"

# Enable channel
moltbot config set channels.mezon.enabled true
```

## Step 4: Start Gateway

1. **Start the Gateway Service**

```bash
moltbot gateway run
```

The gateway will:

- Connect to Mezon using WebSocket
- Authenticate with your bot credentials
- Join configured clans
- Begin listening for messages

2. **Verify Connection**

In another terminal:

```bash
moltbot channels status mezon
```

Expected output:

```
✓ Mezon: Connected
  Bot ID: 123456789
  Clans: 2
  Channels: 15
```

## Step 5: Pair Your User Account

For security, only paired users can interact with the bot in DMs.

1. **Get Your Mezon User ID**
   - In Mezon, go to Settings → Account
   - Copy your User ID

2. **Add to Allowlist**

```bash
moltbot config set channels.mezon.allowFrom '["your_user_id"]'
```

3. **Reload Configuration**

```bash
moltbot channels reload mezon
```

## Step 6: Test the Connection

### Test in Channel

1. Go to a channel where the bot has access
2. Send a message: `@YourBot hello`
3. Bot should respond

### Test DM

1. Send a direct message to the bot
2. If paired correctly, bot should respond
3. If not paired, you'll see: "User not in allowlist"

### Test via CLI

```bash
# Send test message to channel
moltbot message send "Test message" \
  --channel mezon \
  --chat-room-id "channel_id"

# List available rooms
moltbot channels list-rooms mezon
```

## Common Issues

### Bot Not Responding

**Check gateway is running:**

```bash
ps aux | grep moltbot
# or
moltbot gateway status
```

**Check connection status:**

```bash
moltbot channels status mezon --deep
```

**Restart gateway:**

```bash
# macOS
scripts/restart-mac.sh

# Linux/Other
pkill -f moltbot-gateway
moltbot gateway run
```

### Authentication Failed

**Verify credentials:**

```bash
moltbot config get channels.mezon.botId
moltbot config get channels.mezon.token
```

**Re-copy token from Mezon portal:**

1. Go to bot settings
2. Click "Regenerate Token"
3. Update configuration with new token

### Permission Denied

**Check bot permissions in clan:**

1. Open clan settings in Mezon
2. Go to Roles
3. Find bot's role
4. Ensure permissions are granted:
   - Read Messages
   - Send Messages
   - Embed Links
   - Attach Files

**Check channel-specific permissions:**

Some channels may have overrides that restrict bot access.

### DM Not Working

**Ensure pairing is configured:**

```bash
moltbot config get channels.mezon.dmPolicy
moltbot config get channels.mezon.allowFrom
```

**Add your user ID:**

```bash
moltbot config set channels.mezon.allowFrom '["your_user_id"]'
moltbot channels reload mezon
```

## Next Steps

- [Configure security policies](/security/pairing)
- [Set up routing](/gateway/routing)
- [Manage multiple clans](/channels/mezon#clan--channel-access)
- [Use allowlists for group chats](/security/allowlists)

## Advanced Configuration

### Multiple Bot Accounts

Currently, Mezon extension supports one bot per configuration. For multiple bots, consider:

- Running separate gateway instances
- Using different config files

### Clan-Specific Settings

Configure per-clan behavior:

```yaml
channels:
  mezon:
    clans:
      "clan_id_1":
        enabled: true
        channels:
          "channel_id_a":
            enabled: true
          "channel_id_b":
            enabled: false
      "clan_id_2":
        enabled: false
```

### Production Deployment

For production use:

1. **Use token files instead of inline tokens**
2. **Set strict permissions** (dmPolicy: pairing)
3. **Monitor logs** for errors
4. **Set up auto-restart** (systemd/launchd)
5. **Use environment variables** for sensitive data

## Resources

- [Mezon Documentation](/channels/mezon)
- [Mezon Developer Portal](https://mezon.ai/docs/developer)
- [Gateway Configuration](/gateway/setup)
- [Security Best Practices](/security)

## Getting Help

- Check [Troubleshooting Guide](/help/troubleshooting)
- Run diagnostics: `moltbot doctor`
- Join [Moltbot Discord](https://discord.gg/qkhbAGHRBT)
- Check logs: `./scripts/clawlog.sh` (macOS) or `moltbot gateway run --verbose`
