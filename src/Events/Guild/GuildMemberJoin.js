const Event = require('../../Structures/Event');
const { EmbedBuilder } = require('discord.js')
const { createCanvas, loadImage } = require('canvas')
const moment = require('moment');
const stackblur = require('stackblur-canvas')

module.exports = class extends Event {
    constructor(...args) {
        super(...args, {
            name: "guildMemberAdd",
            trigger: "on",
            disabled: false,
            type: 'client'
        })
    }
    async callback(member) {
        if (this.client.ws.status !== 0) return;
        const database = await member.guild.fetchConfig() || await member.guild.createConfig();

        const channel = member.guild.channels.cache.get(database.welcomeleave.welcomeLog)
        const message = database.welcomeleave.welcomeMessage;
        const greetImg = database.welcomeleave.greetImg;
        const autoDelete = database.welcomeleave.autoDelete.welcome;
        const roles = database.welcomeleave.autoRole;
        const availableRole = [];

        await this.client.managers.database.models.infractions.model.findAll({
            where: {
                userid: member.user.id,
                guildid: member.guild.id,
                infractionactive: true,
                infractiontype: "mute"
            }
        }).then(res => res.map(result => this.client.managers.guild.newMemberMuteCheck(result)))


        if (roles.length !== 0) {
            for (let role of roles) {
                const roles = member.guild.roles.cache.get(role);
                if (!roles) continue;

                availableRole.push(roles);
            }

            for (let role of availableRole) {
                if (role.position > member.guild.members.me.roles.highest.position) continue;

                member.roles.add(role.id);
            }
        }

        await this.client.managers.guild.handleMemberJoin(this.client, member, database)

        if (!channel) return

        const sendObject = {
            content: `${this.replacePlaceholders(message, member) || `:wave: Hello ${member.user.tag}! Welcome to ${member.guild.name}`}!`,
            files: greetImg ? [{ attachment: await this.getWelcome(member), name: "img.png" }] : [],
            embeds: greetImg ? [new EmbedBuilder().setImage('attachment://img.png')] : []
        }

        channel.send(sendObject).then(msg => {
            if (!autoDelete) return;

            setTimeout(() => {
                msg.delete().catch(() => { })
            }, autoDelete * 1000);
        }).catch(() => { })
    }
    replacePlaceholders(string, member) {
        const { guild, user } = member;

        if (string === null) return;

        return string.toString()
            .replace(/{guildName}/g, guild.name)
            .replace(/{guildId}/g, guild.id)
            .replace(/{authorName}/g, user.username)
            .replace(/{authorTag}/g, user.tag)
            .replace(/{authorMention}/g, user.toString())
            .replace(/{authorId}/g, user.id)
            .replace(/{authorDisplayName}/g, user.displayName)
            .replace(/{guildBoostCount}/g, guild.premiumSubscriptionCount)
            .replace(/{guildBoostLevel}/g, guild.premiumTier)
            .replace(/{authorCreatedDate}/g, `${moment(user.createdTimestamp).format('LL')} ${moment(user.createdTimestamp).format('LT')}`)
            .replace(/{authorCreatedDuration}/g, moment.duration(Date.now() - member.createdTimestamp).format())
            .replace(/{authorCreatedSince}/g, moment(user.createdTimestamp).fromNow())
            .replace(/{authorJoinedDate}/g, `${moment(member.joinedTimestamp).format('LL')} ${moment(member.joinedTimestamp).format('LT')}`)
    }
    async getWelcome(user) {
        const canvas = createCanvas(885, 303);
        const ctx = canvas.getContext('2d');

        const overlay = await loadImage("src/assets/image/Welcome.png");
        const avatarBackground = await loadImage(this.getAvatar(user.user, 1024))
        const avatarProfile = await loadImage(this.getAvatar(user.user, 256))

        ctx.drawImage(avatarBackground, 0, -345, 930, 930);
        stackblur.canvasRGBA(canvas, 0, 0, 885, 303, 15)
        ctx.drawImage(overlay, 0, 0)

        ctx.font = "45px Black";
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText('Welcome to the server', 310, 150);

        ctx.font = "35px Medium";
        ctx.textAlign = "left";
        ctx.fillStyle = "#c7c7c7";
        ctx.fillText(user.user.tag, 310, 185);

        ctx.font = "23px Italic";
        ctx.textAlign = "center";
        ctx.fillStyle = "#c7c7c7";
        ctx.fillText(moment(user.joinedAt).format("MMM DD, YYYY"), 785, 282);

        ctx.font = "30px Medium"
        ctx.textAlign = 'left';
        ctx.fillStyle = "#c7c7c7";
        ctx.fillText(`Member #${user.guild.memberCount}`, 310, 210)

        ctx.beginPath()
        ctx.arc(160, 155, 125, 0, Math.PI * 2, true);
        ctx.closePath();
        ctx.clip()
        ctx.drawImage(avatarProfile, 35, 30, 250, 250)

        return canvas.toBuffer();
    }
    getAvatar(user, size) {
        return user.avatarURL({ extension: "png", size }) || 'https://i.imgur.com/AWGDmiu.png'
    }
}