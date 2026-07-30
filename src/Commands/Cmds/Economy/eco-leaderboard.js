const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders')
const getComponents = require('../../../Utils/getComponent');
const { ActionRowBuilder } = require('discord.js')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "eco-leaderboard",
            description: "Displays Economy Leaderboard",
            category: "Economy",
            type: "slash",
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply();

        const query = await this.client.managers.database.models.economyprofile.model.findAll({ where: { guildid: interaction.guild.id } })
        const row = new ActionRowBuilder().addComponents(getComponents.pagination)

        if (!query.length) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.leaderboard.data.lbNotAva'), t)]
        })

        const mapping = await Promise.all(query
            .sort((a, b) => (b.balance.money + b.balance.bank) - (a.balance.money + a.balance.bank))
            .filter(c => (c.balance.money + c.balance.bank) !== 0)
            .map(async (c, index) => `**${(++index)}. ${this.client.users.cache.get(c.userid)?.username || (await this.client.users.fetch(c.userid)).username}:** $${c.balance.money + c.balance.bank}`)
        );

        const toPagination = this.client.util.page(mapping, 5, '\n');
        const { results, page, pages } = toPagination;

        const embed = this.client.managers.embed.embed(interaction)
            .setTitle(t('commands:economy.leaderboard.data.leaderboard'))
            .setDescription(`${results[page - 1] || t('commands:economy.leaderboard.data.noData')}`)
            .setFooter({ text: `Requested By: ${interaction.user.tag} | Page ${page} of ${pages}`, iconURL: interaction.user.avatarURL({ dynamic: true }) })

            const msg = await interaction.editReply({
                embeds: [embed],
                components: [row]
            });

        await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
    }
}