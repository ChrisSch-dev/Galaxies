const Discord = require('discord.js')
const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')
const getComponents = require('../../../Utils/getComponent')
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "infractions",
            description: "Manage User Infractions",
            category: "Moderation",
            userPermissions: ['KickMembers'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommandGroup(opt =>
                opt.setName('user')
                    .setDescription('User-side Infraction Actions')
                    .addSubcommand(opt =>
                        opt.setName('rapsheet')
                            .setDescription('Display the infraction of a specified user')
                            .addUserOption(opt => opt.setName('target').setDescription('Select a user!').setRequired(true))
                    )
                    .addSubcommand(opt =>
                        opt.setName('remove')
                            .setDescription('Removes a specified infraction or purges all infraction of that specified user')
                            .addUserOption(opt => opt.setName('target').setDescription('Target').setRequired(true))
                            .addStringOption(opt => opt.setName('case-id').setDescription('Case to remove').setRequired(false))
                    )
            )
            .addSubcommandGroup(opt =>
                opt.setName('guild')
                    .setDescription('Guild-side Infraction Action')
                    .addSubcommand(opt =>
                        opt.setName('wipe')
                            .setDescription('Wipe all of the infractions belonging to this server (irreversible Action)')
                    )
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()
        
        const opt = interaction.options.getSubcommand();
        const grp = interaction.options.getSubcommandGroup()
        const mem = interaction.options.getMember('target')
        const str = interaction.options.getString('case-id')

        if (grp === 'user') {
            if (!mem) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)],
            })
            const { user } = mem;
            const infractList = await mem.getCase(true)

            if (opt === "rapsheet") {
                if (!infractList.length) return this.client.util.safeReply(interaction, {
                    embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.infractions.data.noInfract'), t)],
                })

                const se = await Promise.all(infractList.map(async c => `**${c.caseid}**\n**${t('commands:moderation.infractions.data.issuedBy')}:** ${this.client.users.cache.get(c.executerid)?.username || (await this.client.users.fetch(c.executerid)).username}\n**${t('commands:moderation.infractions.data.reason')}:** ${c.reason ? c.reason.length > 20 ? `${c.reason.slice(0, 20)}...` : c.reason : t('commands:moderation.unknown')}\n**${t('commands:moderation.infractions.data.issTime')}:** ${c.durations.date ? `<t:${Math.round(c.durations.date / 1000)}:f>` : t('commands:moderation.unknown')}\n**${t('commands:moderation.infractions.data.punishType')}:** ${c.infractiontype || t('commands:moderation.unknown')}\n**${t('commands:moderation.infractions.data.punishAct')}:** ${c.infractionactive ? t('commands:moderation.inProg') : c.infractiontype === 'mute' ? t('commands:moderation.ended') : t('general:na')}\n**${t('commands:moderation.infractions.data.punishDur')}:** ${c.infractiontype === 'mute' ? c.durations.time ? this.client.util.formatDuration(c.durations.time) : t('commands:moderation.permanent') : t('general:na') }
                    `))
                const pagination = this.client.util.page(se, 5);
                let { results, page, pages } = pagination;

                const embed = this.client.managers.embed.embed(interaction)
                    .setTitle(t('commands:moderation.infractions.data.infraRapsheet.title', { user: user.username }))
                    .setThumbnail(user.avatarURL({ dynamic: true }))
                    .setDescription(`${results[page - 1]}`)

                const row = new Discord.ActionRowBuilder()
                    .addComponents(getComponents.pagination)

                const msg = await interaction.editReply({
                    embeds: [embed],
                    components: [row],
                });

                return await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages);
            } else if (opt === "remove") {
                if (str) {
                    const getInfract = infractList.find(c => c.caseid === str);

                    if (!getInfract) return this.client.util.safeReply(interaction, {
                        embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.infractions.data.infraNotFound', { id: str, user: user.username }), t)],
                    })

                    await mem.delUserCase(str).catch(e => {
                        this.client.logger.error(e);
                        return this.client.util.safeReply(interaction, {
                            embeds: [this.client.managers.embed.error.cmdError(t('general:dbErr'), t)],
                        })
                    })

                    const embed = this.client.managers.embed.custom()
                        .setAuthor({ name: t('commands:moderation.infractions.data.infraRemoved.title') })
                        .setThumbnail(user.avatarURL({ dynamic: true }))
                        .setColor(this.client.config.colors.default)
                        .setDescription(t('commands:moderation.infractions.data.infraRemoved.description', { id: str, user: user.username }))

                    interaction.editReply({
                        embeds: [embed]
                    })
                } else {
                    if (!infractList || !infractList.length) return this.client.util.safeReply(interaction, {
                        embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.infractions.data.noInfract'), t)],
                    })

                    await mem.delUserCase().catch(e => {
                        this.client.logger.error(e);
                        return this.client.util.safeReply(interaction, {
                            embeds: [this.client.managers.embed.error.cmdError(t('general:dbErr'), t)],
                        })
                    })

                    const embed = this.client.managers.embed.custom()
                        .setAuthor({ name: t('commands:moderation.infractions.data.userInfraPurge.title') })
                        .setThumbnail(user.avatarURL({
                            dynamic: true
                        }))
                        .setColor(this.client.config.colors.default)
                        .setDescription(t('commands:moderation.infractions.data.userInfraPurge.description', { user: user.username }))

                    interaction.editReply({
                        embeds: [embed]
                    })
                }
            }
        } else if (grp === 'guild') {
            if (opt === 'wipe') {
                if (interaction.user.id !== interaction.guild.ownerId) return this.client.util.safeReply(interaction, {
                    embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.ownerOnly'), t)],
                    flags: MessageFlags.Ephemeral
                })

                await interaction.guild.clearGuildCase()

                interaction.editReply({
                    embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:moderation.infractions.data.guildInfraPurge.description'))]
                })
            }
        }
    }
}