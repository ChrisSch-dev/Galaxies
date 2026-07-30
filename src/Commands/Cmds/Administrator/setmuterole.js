const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "setmuterole",
            description: "Configure the Mute Role Settings",
            category: "Administrator",
            userPermissions: ["ManageGuild"],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addRoleOption(opt => opt.setName('role').setDescription('Select a role').setRequired(false))

        this.createSlash(builder);
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()
        
        const role = interaction.options.getRole('role');

        if (!role) return interaction.editReply({
          embeds: [this.client.managers.embed.embed(interaction).setDescription(`
          ${this.getLocal("mr")}: \`${interaction.guild.roles.cache.get(res.muterole) ? interaction.guild.roles.cache.get(res.muterole).name : this.getLocal('nMr')}\`
          `)]
        })

        res.muterole = role.id;

        await interaction.guild.updateConfig({
            muterole: res.muterole
        })

        interaction.editReply({
            embeds: [this.client.managers.embed.custom()
                .setAuthor({ name: t('commands:admin.setmuterole.data.updated'), iconURL: interaction.guild.iconURL({ dynamic: true }) })
                .setDescription(t('commands:admin.setmuterole.data.mrole', { role: role.toString() }))
                .setColor(this.client.config.colors.default)]
        })
    }
}
