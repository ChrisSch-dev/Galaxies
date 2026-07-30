/* eslint-disable no-irregular-whitespace */
const Command = require('@structures/Command')
const { stripIndent } = require('common-tags')
const { SlashCommandBuilder } = require("@discordjs/builders")

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: 'urban',
            category: 'Utility',
            description: 'Search up the specified word on the urban dictionary',
            type: "slash",
            nsfw: true
        })
        const builder = new SlashCommandBuilder()
            .setName('urban')
            .setDescription("Search up the specified word on the urban dictionary")
            .addStringOption(opt => opt.setName('query').setDescription('Query to search for on Urban Dictionary').setRequired(true))
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply();

        const string = interaction.options.getString('query')

        await this.client.util.request(`https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(string)}`, {
            headers: {
                'content-type': 'application/json'
            }
        }).then((meta) => {
            if (!meta.list.length) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.urban.data.nthFound', { string }), t)]
            })
            const e = this.client.managers.embed.custom()
                .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.avatarURL({ dynamic: true }) })
                .setThumbnail(`https://cdn.discordapp.com/attachments/870227151461437461/896342526796132362/297387706245_85899a44216ce1604c93_512.png`)
                .setTitle(t('commands:utility.urban.data.title', { word: this.client.util.titleCase(meta.list[0].word) }))
                .setURL(meta.list[0].permalink)
                .setColor(this.client.config.colors.default)
                .setFooter({ text: `👍 ${meta.list[0].thumbs_up} | 👎 ${meta.list[0].thumbs_down}`, iconURL: interaction.user.avatarURL({ dynamic: true }) })
                .addFields([
                    {
                        name: "\u200b",
                        value: stripIndent(`
                        • **${t('commands:utility.urban.data.def')}**
                        ${meta.list[0].definition.length > 300 ? `${meta.list[0].definition.slice(0, 300)}...` : `${meta.list[0].definition}`}
                
                        • **${t('commands:utility.urban.data.od')}**
                        ${t('commands:utility.urban.data.auth')}: ${meta.list[0].author}
                        ${t('commands:utility.urban.data.wo')}: ${meta.list[0].written_on}
                        ${t('commands:utility.urban.data.dId')}: ${meta.list[0].defid}
                        ${t('commands:utility.urban.data.link')}: [${t('general:cm')}](${meta.list[0].permalink})                
                        `)
                    }
                ])

            interaction.editReply({
                embeds: [e]
            })
        })
    }
}