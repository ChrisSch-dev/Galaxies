const Command = require('../../../Structures/Command')
const {SlashCommandBuilder} = require("@discordjs/builders")
const getComponents = require('../../../Utils/getComponent')
const {ActionRowBuilder} = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "reactionrole",
      description: "Configures reaction role in your server.",
      category: "Administrator",
      userPermissions: ['ManageGuild', "ManageRoles"],
      botPermissions: ['ManageRoles'],
      type: "slash"
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(sub => sub
        .setName("add")
        .setDescription("Adds a reaction role")
        .addStringOption(str => str.setName("msg_id").setDescription("The message to create a reaction role on.").setRequired(true))
        .addRoleOption(str => str.setName("role").setDescription("The role to be given upon reacting").setRequired(true))
        .addStringOption(str => str.setName("emoji").setDescription("The emoji bound to this role.").setRequired(true))
      )
      .addSubcommand(sub => sub
        .setName("remove")
        .setDescription("Removes a reaction role")
        .addStringOption(str => str.setName("msg_id").setDescription("The message to create a reaction role on.").setRequired(true))
        .addRoleOption(str => str.setName("role").setDescription("The role to be given upon reacting").setRequired(true))
      )
      .addSubcommand(sub => sub
        .setName("list")
        .setDescription("Lists server wide reaction message")
      )
      .addSubcommand(sub => sub
        .setName("wipe")
        .setDescription("Wipes a message of its reaction-roles.")
        .addStringOption(str => str.setName("msg_id").setDescription("The message to create a reaction role on.").setRequired(true))
      )
      .addSubcommand(sub => sub
        .setName("fs")
        .setDescription('Wipes server wide reaction message.')
      )
      .addSubcommand(sub => sub
        .setName("reactionreply")
        .setDescription("DMs the user about their role addition/removal after reacting to Reaction Role")
      )

    this.createSlash(builder)
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();
    
    const sub = interaction.options.getSubcommand()

    const bundle = interaction.options.getString('msg_id');
    const role = interaction.options.getRole('role')
    const rawEmoji = interaction.options.getString('emoji')

    if (['add', 'remove', 'wipe'].includes(sub)) {
      if (!bundle.includes('-')) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("invalidFormat"), t)]
      })

      const [chanId, msgid] = bundle.split('-');

      const chan = interaction.guild.channels.cache.get(chanId);

      if (!chan) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("chanNotExist"), t)]
      })

      const msg = await chan.messages.fetch(msgid)

      if (!msg) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("msgNotExist"), t)]
      })

      let ReactionProfile = await this.client.managers.database.models.reactionrole.get(`${interaction.guild.id}_${chanId}_${msgid}`)

      switch (sub) {
        case 'add': {
          if (!ReactionProfile) ReactionProfile = await this.client.managers.database.models.reactionrole.create(`${interaction.guild.id}_${chanId}_${msgid}`);

          const inputs = rawEmoji.match(/<a?:[a-zA-Z0-9_-]+:[0-9]+>/g) || [rawEmoji];

          const emoji = this.client.util.parseEmoji(inputs[0]);

          if (!emoji.name) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("invalid"), t)]
          })

          const fetchEmoji = await interaction.guild.emojis.fetch(emoji.id).catch(() => {})

          if (emoji.id && !fetchEmoji) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("emoNotExist"), t)]
          })

          const AlreadyExistEmoji = ReactionProfile.roles.find(c => c.emojiid === (emoji.id || emoji.name))

          if (AlreadyExistEmoji) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("emoAlrdyExist"), t)]
          })

          const AlreadyExistRole = ReactionProfile.roles.find(c => c.roleid === role.id);

          if (AlreadyExistRole) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("roleAlrdyExist"), t)]
          });

          if (ReactionProfile.roles.length >= 10) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("exceedLimit"), t)]
          })

          ReactionProfile.roles.push({
            emojiid: emoji.id ? emoji.id : emoji.name,
            roleid: role.id
          });

          await this.client.managers.database.models.reactionrole.update(`${interaction.guild.id}_${chanId}_${msgid}`, {
            roles: ReactionProfile.roles
          })

          await msg.react(inputs[0]);

          await interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction)
              .setDescription(this.getLocal("newRR", {bundle: bundle}))
            ]
          })
          break;
        }
        case "remove": {
          if (!ReactionProfile) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("noRR"), t)]
          });

          const findIndex = ReactionProfile.roles.findIndex(str => str.roleid === role.id);

          if (findIndex === -1) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notBound"), t)]
          });

          const toBeDel = ReactionProfile.roles[findIndex];
          ReactionProfile.roles.splice(findIndex, 1);

          await this.client.managers.database.models.reactionrole.update(`${interaction.guild.id}_${chanId}_${msgid}`, {
            roles: ReactionProfile.roles
          })

          await msg.reactions.cache.get(toBeDel.emojiid)?.remove().catch(() => {
          })

          await interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction)
              .setDescription(this.getLocal("delete"))
            ]
          })

          break;
        }
        case "wipe": {
          if (!ReactionProfile) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("noRR"), t)]
          });

          await this.client.managers.database.models.reactionrole.delete(`${interaction.guild.id}_${chanId}_${msgid}`)

          await interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("wipe"))]
          })

          break;
        }
      }
    } else if (sub === 'list') {
      const data = await this.client.managers.database.models.reactionrole.model.findAll({where: {guildid: interaction.guild.id}})

      if (!data.length) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("noneConfigured"), t)]
      })

      const mapping = data.map(r => `**${r.id}**\n\n${this.getLocal("locatedIn")}: <#${r.id.split("_")[1]}>\n${this.getLocal("msgId")}: ${r.id.split('_')[2]}\n${this.getLocal("nor")}: ${r.roles.length}\n${this.getLocal("redirect")}: [Click Me](https://discord.com/channels/${r.guildid}/${r.id.split('_')[1]}/${r.id.split('_')[2]})`);
      const {page, pages, results} = this.client.util.page(mapping, 3);

      const embed = this.client.managers.embed.embed(interaction)
        .setDescription(results[0] || this.getLocal("noRes"))
        .setTitle(`${interaction.guild.name} ${this.getLocal("rsl")}`)

      const as = new ActionRowBuilder().addComponents(getComponents.pagination);

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [as]
      })

      await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
    } else if (sub === 'fs') {
      const data = await this.client.managers.database.models.reactionrole.model.findAll({
        where: {
          guildid: interaction.guild.id
        }
      })

      if (!data.length) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("noneConfigured"), t)]
      })

      await this.client.managers.database.models.reactionrole.model.destroy({
        where: {
          guildid: interaction.guild.id
        },
        force: true
      })

      await interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("wiped"))]
      })
    } else if (sub === 'reactionreply') {
      res.reactionreply = !res.reactionreply;

      await this.client.managers.database.models.guilds.update(interaction.guild.id, {
        reactionreply: res.reactionreply
      })

      await interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("dmRes", {status: res.reactionreply ? "enabled" : "disabled"}))]
      })
    }
  }
}