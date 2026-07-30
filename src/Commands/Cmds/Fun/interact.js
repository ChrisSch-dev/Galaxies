const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders');
const fetch = require('node-fetch')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: 'interact',
            description: 'Interact with another user through various actions',
            category: "Fun",
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('cuddle')
                    .setDescription('Cuddles the specified user')
                    .addUserOption(opt => opt.setName('target').setDescription('Select a target').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('hug')
                    .setDescription('Hugs the specified user')
                    .addUserOption(opt => opt.setName('target').setDescription('Select a target').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('kiss')
                    .setDescription('Kisses the specified user')
                    .addUserOption(opt => opt.setName('target').setDescription('Select a target').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('pat')
                    .setDescription('Pats the specified user')
                    .addUserOption(opt => opt.setName('target').setDescription('Select a target').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('slap')
                    .setDescription('Slaps the specified user')
                    .addUserOption(opt => opt.setName('target').setDescription('Select a target').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('blush')
                    .setDescription('Sends a blushing image/gif')
            )
            .addSubcommand(opt =>
                opt.setName('cry')
                    .setDescription('Sends a crying image/gif')
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply();

        const str = interaction.options.getUser('target');
        const opt = interaction.options.getSubcommand();

        let embed = this.client.managers.embed.embed(interaction)

        if (opt === 'blush') {
            embed
                .setDescription(t('commands:fun.interact.data.blush', { user: interaction.user.tag }))
                .setImage(await this.blush())

            return interaction.editReply({
                embeds: [embed]
            })
        } else if (opt === 'cry') {
            embed
                .setDescription(t('commands:fun.interact.data.cry', { user: interaction.user.tag }))
                .setImage(await this.cry())

            return interaction.editReply({
                embeds: [embed]
            })
        }

        if (!str) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)]
        })

        if (str.id === interaction.user.id) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('general:cannotBeAuth'), t)]
        })

        if (opt === 'cuddle') {
            embed
                .setDescription(t('commands:fun.interact.data.cuddle', { author: interaction.user.tag, receiver: str.tag }))
                .setImage(await this.cuddle())

            interaction.editReply({
                embeds: [embed]
            })
        } else if (opt === 'hug') {
            embed
                .setDescription(t('commands:fun.interact.data.hug', { author: interaction.user.tag, receiver: str.tag }))
                .setImage(await this.hug())

            interaction.editReply({
                embeds: [embed]
            })
        } else if (opt === 'kiss') {
            embed
                .setDescription(t('commands:fun.interact.data.kiss', { author: interaction.user.tag, receiver: str.tag }))
                .setImage(await this.kiss())

            interaction.editReply({
                embeds: [embed]
            })
        } else if (opt === 'pat') {
            embed
                .setDescription(t('commands:fun.interact.data.pat', { author: interaction.user.tag, receiver: str.tag }))
                .setImage(await this.pat())

            interaction.editReply({
                embeds: [embed]
            })
        } else if (opt === 'slap') {
            embed
                .setDescription(t('commands:fun.interact.data.slap', { author: interaction.user.tag, receiver: str.tag }))
                .setImage(await this.slap())

            interaction.editReply({
                embeds: [embed]
            })
        }
    }
    async baka() {
        return await fetch("https://nekos.life/api/v2/img/baka")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async blush() {
        return await fetch("https://api.waifu.pics/sfw/blush")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async dance() {
        return await fetch("https://api.waifu.pics/sfw/dance")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async cuddle() {
        return await fetch("https://nekos.life/api/v2/img/cuddle")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async bite() {
        return await fetch("https://api.waifu.pics/sfw/bite")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async slap() {
        return await fetch("https://nekos.life/api/v2/img/slap")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async wink() {
        return await fetch("https://api.waifu.pics/sfw/wink")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async bonk() {
        return await fetch("https://api.waifu.pics/sfw/bonk")
            .then(res => res.json())
            .then(json => { return json.url })
    }

    async bully() {
        return await fetch("https://nekos.life/api/v2/img/bully")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async hug() {
        return await fetch("https://api.waifu.pics/sfw/hug")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async kiss() {
        return await fetch("https://api.waifu.pics/sfw/kiss")
            .then(res => res.json())
            .then(json => { return json.url });

    }

    async pat() {
        return await fetch("https://api.waifu.pics/sfw/pat")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async happy() {
        return await fetch("https://api.waifu.pics/sfw/happy")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async kill() {
        return await fetch("https://api.waifu.pics/sfw/kill")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async highfive() {
        return await fetch("https://api.waifu.pics/sfw/highfive")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async wave() {
        return await fetch("https://api.waifu.pics/sfw/wave")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async cry() {
        return await fetch("https://api.waifu.pics/sfw/cry")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async smile() {
        return await fetch("https://api.waifu.pics/sfw/smile")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async kick() {
        return await fetch("https://api.waifu.pics/sfw/kick")
            .then(res => res.json())
            .then(json => { return json.url });
    }

    async poke() {
        return await fetch("https://nekos.life/api/v2/img/poke")
            .then(res => res.json())
            .then(json => { return json.url });
    }
}