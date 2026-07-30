const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders')
const { ActionRowBuilder } = require("discord.js")
const Constants = require('../../../Utils/Constants');
const getComponents = require('../../../Utils/getComponent')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "list",
            description: "List the specified information",
            category: "Utility",
            type: "slash"
        })
        const slash = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('joinposition')
                    .setDescription('List the Members Join Position')
            )
            .addSubcommand(opt =>
                opt.setName('badges')
                    .setDescription('List all the Guilds Members Badges amount')
            )
            .addSubcommand(opt =>
                opt.setName('bots')
                    .setDescription('List the Guild Bot Amount')
            )
            .addSubcommand(opt =>
                opt.setName('boosters')
                    .setDescription('List all the Server Boosters')
            )
            .addSubcommand(opt =>
                opt.setName('has-role')
                    .setDescription('List all the users that has the specified role')
                    .addRoleOption(opt => opt.setName('role').setDescription('Role to check').setRequired(true))
            )
            
        this.createSlash(slash);
    }
    async execute(interaction, _, t) {
        await interaction.deferReply();
        await interaction.guild.members.fetch();

        const sub = interaction.options.getSubcommand();
        const embed = this.client.managers.embed.embed(interaction)
        const row = new ActionRowBuilder()

        if (sub === 'joinposition') {
            const membersMap = interaction.guild.members.cache
                .sort((a, b) => a.joinedAt - b.joinedAt)
                .map(({ user }) => `${user.bot ? "🤖" : "👤"} | ${user.tag}`)
                .map((tag, index) => `[\`${(++index)}\`] ${tag}`)

            const pagination = this.client.util.page(membersMap, 10, '\n');
            let { results, page, pages } = pagination;

            embed
                .setTitle(t('commands:utility.list.data.joinposition.title', { guild: interaction.guild.name }))
                .setDescription(`${results[page - 1] || t('commands:utility.list.data.nData')}`)
                .setFooter({ text: `Requested By: ${interaction.user.tag} | Page ${page} of ${pages}`, iconURL: interaction.user.avatarURL({ dynamic: true }) })

            row.addComponents(getComponents.pagination);

            const msg = await interaction.editReply({
                embeds: [embed],
                components: [row]
            })

            await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
        } else if (sub === 'badges') {
            let text = '';

            for (let badge of Object.keys(Constants.DBadges.Emojis)) {
                const sizes = interaction.guild.members.cache.filter(c => !c.user.bot).filter(c => c.user.flags.has(badge)).size;
                if (sizes === 0) continue;

                text += `${Constants.DBadges.Emojis[badge]} ${Constants.DBadges[badge]}: ${sizes}\n`;
            }
            embed
                .setTitle(t('commands:utility.list.data.badges.title', { guild: interaction.guild.name }))
                .setDescription(text || t('commands:utility.list.data.nData'));

            interaction.editReply({
                embeds: [embed]
            })
        } else if (sub === 'bots') {
            const membersMap = interaction.guild.members.cache
                .filter(c => c.user.bot)
                .map(({ user }) => `${user.tag}`)
                .map((tag, index) => `[\`${(++index)}\`] ${tag}`)

            const pagination = this.client.util.page(membersMap, 10, '\n');
            let { results, page, pages } = pagination;

            embed
                .setTitle(t('commands:utility.list.data.bots.title', { guild: interaction.guild.name }))
                .setDescription(`${results[page - 1] || t('commands:utility.list.data.bots.title', { guild: interaction.guild.name })}`)

            row.addComponents(getComponents.pagination);

            const msg = await interaction.editReply({
                embeds: [embed],
                components: [row]
            })

            await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
        } else if (sub === 'boosters') {
            const membersMap = interaction.guild.members.cache
                .filter(c => c.premiumSinceTimestamp !== null)
                .map((user) => `${user.user.tag} | <t:${Math.round(user.premiumSinceTimestamp / 1000)}:F>`)
                .map((info, index) => `[\`${(++index)}\`] ${info}`)

            const pagination = this.client.util.page(membersMap, 10, '\n');
            let { results, page, pages } = pagination;

            embed
                .setTitle(t('commands:utility.list.data.boosters.title', { guild: interaction.guild.name }))
                .setDescription(`${results[page - 1] || t('commands:utility.list.data.nData')}`)

            row.addComponents(getComponents.pagination);

            const msg = await interaction.editReply({
                embeds: [embed],
                components: [row]
            })

            await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
        } else if (sub === 'has-role') {
            const membersMap = interaction.guild.members.cache
                .filter(c => c.roles.cache.has(interaction.options.getRole('role').id))
                .map(({ user }) => `${user.bot ? "🤖" : "👤"} | ${user.tag}`)
                .map((tag, index) => `[\`${(++index)}\`] ${tag}`)

            const pagination = this.client.util.page(membersMap, 10, '\n');
            let { results, page, pages } = pagination;

            embed
                .setTitle(t('commands:utility.list.data.has-role.title'))
                .setDescription(`${results[page - 1] || t('commands:utility.list.data.nData')}`)
                .addFields([
                    {
                        name: t('commands:utility.list.data.has-role.rc'),
                        value: `${interaction.options.getRole('role').toString()}`
                    }
                ])

            row.addComponents(getComponents.pagination);

            const msg = await interaction.editReply({
                embeds: [embed],
                components: [row]
            })

            await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)

        }
    }
}