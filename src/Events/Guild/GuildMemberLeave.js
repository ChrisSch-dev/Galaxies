const Event = require('@structures/Event');
const moment = require('moment')

module.exports = class extends Event {
    constructor(...args) {
        super(...args, {
            name: "guildMemberRemove",
            trigger: "on",
            disabled: false,
            type: 'client'
        })
    }
    async callback(member) {
        if (this.client.ws.status !== 0) return;
        const database = await member.guild.fetchConfig() || await member.guild.createConfig();

        const channel = member.guild.channels.cache.get(database.welcomeleave.leaveLog)
        const message = database.welcomeleave.leaveMessage
        const autoDelete = database.welcomeleave.autoDelete.leave;

        if (!channel) return

        channel.send({ content: `${this.replacePlaceholders(message, member) || `:wave: Goodbye ${member.user.tag}! I hope you enjoyed your stay!`}`}).then(msg => {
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

}