const {SlashCommandBuilder} = require('@discordjs/builders');
const Command = require('@structures/Command')

module.exports = class extends Command {
  constructor(...args) {
    super(
      ...args,
      {
        name: "commands",
        description: "Disables/Enables a command",
        category: 'Administrator',
        userPermissions: ['Administrator'],
        type: "slash"
      }
    )
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addStringOption(opt => opt.setName('command').setDescription('Command to disable/enable').setRequired(false))
      
    this.createSlash(builder)
  }

  async execute(interaction, res, t) {
    await interaction.deferReply()
    const string = interaction.options.getString('command')
    let text;

    if (!string) return interaction.editReply({
      embeds: [this.client.managers.embed.embed(interaction).addFields([
        {
          name: this.getLocal("disCmd"),
          value: `${res.disabled.commands.map(c => `\`${c}\``).join(' | ') || this.getLocal("nDisCmd")}`
        }
      ])]
    })

    if (!this.client.commands.get(string)) return this.client.util.safeReply(interaction, {
      embeds: [this.client.managers.embed.error.cmdError(t('commands:admin.commands.data.notFound'), t)]
    })

    if (res.disabled.commands.includes(string)) {
      res.disabled.commands.splice(res.disabled.commands.findIndex(strSe => string === strSe), 1)

      text = t('commands:admin.commands.data.removed', {cmdName: string})
    } else if (!res.disabled.commands.includes(string)) {
      res.disabled.commands.push(string);

      text = t('commands:admin.commands.data.added', {cmdName: string})
    }
    await interaction.guild.updateConfig({disabled: res.disabled})

    interaction.editReply({
      embeds: [this.client.managers.embed.embed(interaction).setDescription(text)]
    })
  }
}