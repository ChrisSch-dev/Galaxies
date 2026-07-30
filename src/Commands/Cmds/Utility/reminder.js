const Command = require("../../../Structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");
const ms = require("../../../Utils/TimeManipulaton");
const humanizeDuration = require("humanize-duration");
const {ActionRowBuilder} = require("discord.js")
const getComponents = require('../../../Utils/getComponent')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "reminder",
      description: "Manages your Galaxies reminders",
      category: "Utility",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand((cmd) =>
        cmd
          .setName("set")
          .setDescription("Set a reminder")
          .addStringOption((opt) =>
            opt
              .setName("timer")
              .setDescription("Time until I remind you")
              .setRequired(true)
          )
          .addStringOption((opt) =>
            opt
              .setName("reason")
              .setDescription("Reason to remind you.")
              .setRequired(true)
          )
      )
      .addSubcommand((cmd) =>
        cmd
          .setName("delete")
          .setDescription("Delete a reminder")
          .addStringOption((opt) =>
            opt.setName("id").setDescription("Reminder ID").setRequired(true)
          )
      )
      .addSubcommand((cmd) =>
        cmd.setName("list").setDescription("List all your reminders")
      );

    this.createSlash(builder);
  }

  /**
   *
   * @param {import('discord.js').CommandInteraction} interaction Interaction
   * @param {Object} res Guild Setting Object
   * @param {import('i18next').getFixedT} t
   */
  async execute(interaction, res, t) {
    await interaction.deferReply()
    
    const subcmd = interaction.options.getSubcommand();
    const time = interaction.options.getString("timer");
    const reason = interaction.options.getString("reason");

    if (subcmd === "set") {
      const msTime = ms.timeStringToMS(time);
      if (!msTime)
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal('invalidTime'),
              t
            ),
          ],
        });

      const uuid = this.client.util.uuid(4);

      await this.client.managers.database.models.reminder.create(
        uuid,
        interaction.guildId,
        interaction.user.id,
        interaction.channelId,
        reason,
        {
          date: Date.now(),
          time: msTime
        }
      ).catch(err => {
        console.error(err);

        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal('errorOnCreation')
            ),
          ],
        });
      })

      return interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setTitle(this.getLocal('created'))
            .setDescription(
              this.getLocal('createdDesc', {humanTime: humanizeDuration(msTime), item: reason})
            ),
        ],
      });
    } else if (subcmd === "delete") {
      const id = interaction.options.getString("id");

      const getReminder = await this.client.managers.database.models.reminder.model.findOne({
        where: {
          id,
          guildid: interaction.guild.id,
          userid: interaction.user.id
        }
      })

      if (!getReminder)
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal('cannotFind', {id}),
              t
            ),
          ],
        });

      try {
        await Promise.all([
          this.client.managers.database.models.reminder.model.destroy({
            where: {
              id,
              guildid: interaction.guild.id,
              userid: interaction.user.id
            },
            force: true
          }),
        ]);
      } catch (err) {
        console.log(err);

        return await interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal('errorOnDelete'),
              t
            ),
          ],
        });
      }

      return interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(
              this.getLocal('deleted', {id})
            ),
        ],
      });
    } else if (subcmd === 'list') {
      const getAll = await this.client.managers.database.models.reminder.model.findAll({
        where: {
          guildid: interaction.guild.id,
          userid: interaction.user.id
        }
      })

      if (!getAll.length) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal('noReminds'), t)]
      });

      const row = new ActionRowBuilder()
      const mapping = getAll.map(r => `**${r.id}**\n${this.getLocal('crOn')} <t:${Math.round(r.durations.date / 1000)}:F>\n${this.getLocal('remindingIn')} <t:${Math.round((r.durations.date + r.durations.time) / 1000)}:R>\n${this.getLocal('reason')} ${r.reason}`);
      const {results, page, pages} = this.client.util.page(mapping, 5);

      const embed = this.client.managers.embed.embed(interaction)
        .setTitle(this.getLocal('listTitle', {user: interaction.user.username}))
        .setDescription(results[page - 1] || this.getLocal('noRemind'))

      row.addComponents(getComponents.pagination);

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [row]
      })

      await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
    }
  }
};