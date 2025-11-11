const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs-extra');
const path = require('path');

const config = require('./config.json');
const DATA_FILE = path.join(__dirname, 'videoRoom.json');

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

// Load saved video room ID if exists
let videoRoomId = null;
if (fs.existsSync(DATA_FILE)) {
    const data = fs.readJsonSync(DATA_FILE, { throws: false }) || {};
    videoRoomId = data.videoRoomId || null;
}

const videoUrlPattern = /(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be|tiktok\.com|instagram\.com)\//i;

client.once('ready', () => {
    console.log(`✅ Logged in as ${client.user.tag}`);
    if (videoRoomId) console.log(`🎬 Current video room ID: ${videoRoomId}`);
    else console.log('⚠️ No video room set yet. Use !crvideoroom in the desired channel.');
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Command: !crvideoroom
    if (message.content.trim() === `${config.prefix}crvideoroom`) {
        fs.writeJsonSync(DATA_FILE, { videoRoomId: message.channel.id });
        videoRoomId = message.channel.id;
        return message.reply(`✅ Το δωμάτιο **${message.channel.name}** ορίστηκε ως video room!`);
    }

    if (!videoRoomId) return; // Skip if no video room is set
    if (message.channel.id === videoRoomId) return; // Ignore messages in the video room

    if (videoUrlPattern.test(message.content)) {
        const videoRoom = await client.channels.fetch(videoRoomId).catch(() => null);
        if (!videoRoom) return;

        const authorName = message.member ? message.member.displayName : message.author.username;
        const forwardText = `🎥 Το Φαντασμακι **${authorName}** εστειλε ενα βιντεο:\n${message.content}`;

        await videoRoom.send(forwardText);
        console.log(`📤 Forwarded a video from ${authorName} (${message.channel.name}) to video room.`);
    }
});

client.login(config.token);
