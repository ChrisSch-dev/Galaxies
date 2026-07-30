const Discord = require('discord.js');
const Command = require('@structures/Command')
const { SlashCommandBuilder } = require("@discordjs/builders")
const getComponents = require('../../../Utils/getComponent')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "roles",
            description: "View's Server Roles or the specified user's roles",
            category: "Utility",
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('server')
                    .setDescription('View\'s all Server Roles')
            )
            .addSubcommand(opt =>
                opt.setName('user')
                    .setDescription('View\'s the specified user\'s roles')
                    .addUserOption(opt => opt.setName('target').setDescription('Select a user').setRequired(true))
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        const opt = interaction.options.getSubcommand();

        if (opt === 'server') {
            const list = interaction.guild.roles.cache
                .sort((a, b) => b.position - a.position)
                .map((role) => `${role.toString()} | ${role.id}`)
                .slice(0, -1);

            const pagination = this.client.util.page(list, 10);
            let { results, page, pages } = pagination

            const embed = this.client.managers.embed.embed(interaction)
                .setDescription(t('commands:utility.roles.data.server.description', { result: results[page - 1] }))
                .setTimestamp()
                .setTitle(t('commands:utility.roles.data.server.title'))

            const row = new Discord.ActionRowBuilder()
                .addComponents(getComponents.pagination);

            const msg = await interaction.reply({
                embeds: [embed],
                components: [row],
            });
            if (!msg) return;

            return this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages);
        } else if (opt === 'user') {
            const user = interaction.options.getUser('target');
            const fetch = await interaction.guild.members.fetch(user.id);

            const roles = fetch.roles.cache
                .sort((a, b) => b.position - a.position)
                .map(role => role.toString())
                .slice(0, -1);

            const authorroles = this.client.managers.embed.custom()
                .setAuthor({
                    name: `${t('commands:utility.roles.data.user.title', { user: fetch.user.tag })}`, iconURL: interaction.guild.iconURL({
                        dynamic: true
                    })
                })
                .setThumbnail(fetch.user.avatarURL({
                    dynamic: true
                }))
                .setColor(this.client.config.colors.default)
                .addFields([
                    {
                        name: `• ${t('commands:utility.roles.data.user.hr')}`,
                        value: `${fetch.roles.highest}`,
                        inline: true
                    },
                    {
                        name: `• ${t('commands:utility.roles.data.user.ra')}`,
                        value: `${roles.length}`,
                        inline: true
                    },
                    {
                        name: `• ${t('commands:utility.roles.data.user.rl')}`,
                        value: `${roles.length > 10 ? this.client.util.trimArray(roles).join(", ") : (roles.length === 0 ? "None" : roles.join(", "))}`
                    }
                ])

            interaction.reply({
                embeds: [authorroles]
            })
        }
    }
}