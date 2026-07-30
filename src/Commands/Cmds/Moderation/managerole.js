const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "managerole",
            description: "Creates/Deletes a role",
            category: "Moderation",
            userPermissions: ['ManageRoles'],
            botPermissions: ['ManageRoles'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('create')
                    .setDescription('Creates a role')
                    .addStringOption(opt => opt.setName('name').setDescription('The role name').setRequired(true))
                    .addStringOption(opt => opt.setName('hex').setDescription('The role\'s hex code'))
            )
            .addSubcommand(opt =>
                opt.setName('delete')
                    .setDescription('Deletes a role')
                    .addRoleOption(opt => opt.setName('role').setDescription('Select a role to delete').setRequired(true))
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        const sub = interaction.options.getSubcommand()

        if (sub === "create") {
            const name = interaction.options.getString('name')
            const hex = interaction.options.getString('hex') || "#000000";

            if (name.length > 100) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.managerole.data.inputExceed'), t)],
            })
            if (!hex.match("(^(#|0x)?([a-fA-F0-9]){6}$)|(^(#|0x)?([a-fA-F0-9]){3}$)")) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.managerole.data.invalidHex'), t)],
            })

            await interaction.guild.roles.create({
                name: name,
                color: this.client.util.resolveColor(hex),
                reason: t('commands:moderation.managerole.data.createReason', { user: interaction.user.username, name })
            })

            interaction.reply({
                embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:moderation.managerole.data.create.description', { name, hex }))]
            })
        } else if (sub === 'delete') {
            const role = interaction.options.getRole('role');

            if (role.position > interaction.guild.members.me.roles.highest.position) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.managerole.data.higherAuth'), t)],
            })

            await interaction.guild.roles.delete(role.id, t('commands:moderation.managerole.data.deleteReason', { user: interaction.user.username, name: role.name }))

            return interaction.reply({
                embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:moderation.managerole.data.delete.description', { name: role.name }))]
            })
        }
    }
}