const {ChannelType} = require('discord.js');
const Command = require('../../../Structures/Command')
const ms = require('../../../Utils/TimeManipulaton');
const {SlashCommandBuilder} = require('@discordjs/builders');

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: 'giveaway',
      category: "Giveaway",
      description: "Create/End/Reroll/List Giveaways",
      userPermissions: ['ManageGuild'],
      type: "slash",
    })
    this.createSlash(new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(cmd => cmd
        .setName('start')
        .setDescription("Create a giveaway")
        .addIntegerOption(option => option
          .setName('winners')
          .setDescription("Number of winners allowed in this giveaway")
          .setRequired(true)
          .setMinValue(1)
          .setMaxValue(10))
        .addStringOption(option => option
          .setName('giveaway_time')
          .setDescription("The time allowed for this giveaway")
          .setRequired(true)
        )
        .addStringOption(option => option
          .setName('giveaway_prize')
          .setDescription("The prize for the giveaway")
          .setRequired(true))
        .addBooleanOption(option => option
          .setName("role_requirement")
          .setDescription("Does this giveaway have a role requirement for entry?")
          .setRequired(true)
        )
        .addChannelOption(option => option
          .setName("giveaway_channel")
          .setDescription("The channel where the giveaway will be held in")
          .setRequired(false)
          .addChannelTypes(...[ChannelType.GuildText, ChannelType.GuildAnnouncement])
        ))
      .addSubcommand(cmd => cmd
        .setName('end')
        .setDescription("End the specified giveaway")
        .addStringOption(option => option
          .setName('id')
          .setRequired(true)
          .setDescription("The message ID")))
      .addSubcommand(cmd => cmd
        .setName('delete')
        .setDescription('Delete a active/non-active giveaway, as if it never existed before')
        .addStringOption(option => option
          .setName('id')
          .setRequired(true)
          .setDescription("The message ID")))
      .addSubcommand(cmd => cmd
        .setName('reroll')
        .setDescription("Reroll the winner of the specified giveaway")
        .addStringOption(option => option
          .setName('id')
          .setRequired(true)
          .setDescription("The message ID")))
      .addSubcommand(cmd => cmd
        .setName('list')
        .setDescription("List all the active giveaways in server")
      ))
  }

  async execute(interaction, res, t) {
    await interaction.deferReply()

    const premium = res.premium.status;
    const {channel, guild, user} = interaction;

    const commandName = interaction.options.getSubcommand();

    let err = null;

    if (commandName === 'start') {
      const size = await this.client.managers.database.models.giveaway.model.findAll({where: {guildid: guild.id, active: true}}).then(results => results.length);

      if (size >= 10) return await interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:giveaway.giveaway.data.maxGiveaway'), t)]
      });

      const giveawayChannel = interaction.options.getChannel('giveaway_channel') || channel;

      const winners = interaction.options.getInteger('winners');

      const prize = interaction.options.getString('giveaway_prize');

      const givenTime = interaction.options.getString('giveaway_time');

      const boolean = interaction.options.getBoolean('role_requirement')

      const time = ms.timeStringToMS(givenTime);

      if (!time || time < ms.timeStringToMS('1m') || time > ms.timeStringToMS('31d')) return await interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:giveaway.giveaway.data.invalidTime'), t)]
      }).catch(() => {
        //.
      })

      let properRoleReq = [];

      if (boolean) {
        const locateRole = async (msg) => {
          if ((msg || '').toLowerCase() === 'no') return [];
          const splittedString = msg.split(/ +/g);

          const roles = [];

          for (const str of splittedString) {
            const role = await this.client.util.resolveRole(str, interaction.guild);

            if (role && !roles.find(role2 => role2.id === role.id)) roles.push(`${role.id}`);
          }

          if (roles.length > 10 && !premium) return 'requirePremium'

          return roles.length ? roles : [];
        }

        const msg = await interaction.editReply({
          embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:giveaway.giveaway.data.inputPrompt'))],
        })
        const response = msg ? await this.client.util.awaitResponse(msg, interaction.user).catch(() => {
        }) : null;

        if (!await this.client.util.isMessageExist(msg)) return;
        if (!response) return msg.edit({
          embeds: [this.client.managers.embed.error.cmdError(t('general:timeout'), t)]
        })

        const define = await (locateRole(response))

        if (define === 'requirePremium') return interaction.editReply({
          embeds: [this.client.managers.embed.error.cmdError(t('commands:giveaway.giveaway.data.requirePremium'), t)]
        })

        properRoleReq = define;
      }


      await this.client.managers.guild.createGiveaway(giveawayChannel, winners, user.id, prize, time, properRoleReq, res.giveaway.giveaway_log).then(async type => {
        if (type !== 'giveawayCreationSuccess') {
          console.log(type)

          await interaction.editReply({embeds: [this.client.managers.embed.error.cmdError(t('general:dbErr'), t)]})

          return;
        }

        await interaction.editReply({embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:giveaway.giveaway.data.giveawaySuccess', {channel: giveawayChannel.toString()}))]})

        return;
      }).catch(async (err) => {
        this.client.logger.error(err);

        await interaction.editReply({embeds: [this.client.managers.embed.error.cmdError(t('general:dbErr'), t)]})
      })
    } else if (commandName === 'end') {
      const id = interaction.options.getString('id');

      const result = await this.client.managers.database.models.giveaway.model.findOne({
        where: {
          id,
          guildid: guild.id
        }
      })

      if (!result || !result.active) return await interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:giveaway.giveaway.data.giveawayNotFound'), t)]
      });

      await this.client.managers.guild.endGiveaway(result).catch((err2) => {
        console.log(err2)
        err = err2;
      });

      if (err) return await interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('general:dbErr'), t)]
      });

      return await interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:giveaway.giveaway.data.endedGiveaway'))]
      })
    } else if (commandName === 'delete') {
      const id = interaction.options.getString('id');

      const result = await this.client.managers.database.models.giveaway.model.findOne({
        where: {
          id,
          guildid: guild.id
        }
      })

      if (!result) return await interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:giveaway.giveaway.data.giveawayNotFound'), t)]
      });

      await this.client.managers.database.models.giveaway.model.destroy({
        where: {
          id,
          guildid: guild.id
        },
        force: true
      }).catch(err2 => err = err2)

      return await interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:giveaway.giveaway.data.deleteGiveaway'))]
      })
    } else if (commandName === 'reroll') {
      const id = interaction.options.getString('id');
      const result = await this.client.managers.database.models.giveaway.model.findOne({
        where: {
          id,
          guildid: guild.id
        }
      })

      if (!result || result.active) return await interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:giveaway.giveaway.data.giveawayNotFound'), t)]
      });

      await this.client.managers.guild.endGiveaway(result).catch((err2) => {
        err = err2;
      });

      return await interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:giveaway.giveaway.data.rerollGiveaway'))]
      })
    } else if (commandName === 'list') {
      const results = await this.client.managers.database.models.giveaway.model.findAll({
        where: {
          guildid: guild.id
        }
      })
        .then(temp => temp.map((res, i) => `**${i + 1})** ${t('commands:giveaway.giveaway.data.id')}: ${res.id} | ${t('commands:giveaway.giveaway.data.channel')}: <#${res.channelid}> | ${t('commands:giveaway.giveaway.data.host')}: <@${res.host}> | ${t('commands:giveaway.giveaway.data.prize')}: ${res.reward}`))

      if (!results.length) return await interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:giveaway.giveaway.data.noActive'), t)]
      }).catch(() => {
      });

      return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:giveaway.giveaway.data.actGiveaway')).setDescription(results.join('\n'))]
      })
    }
  }
}