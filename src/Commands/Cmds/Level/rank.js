const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const canvacord = require("canvacord");
const { AttachmentBuilder } = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "rank",
      description: "Displays your current rank in your server.",
      category: "Level",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addUserOption((opt) =>
        opt.setName("user").setDescription("Select a user").setRequired(false),
      );

    this.createSlash(builder);
  }

  /**
   *
   * @param {import('discord.js').ChatInputCommandInteraction} interaction
   * @param {Object} res
   * @param {import('i18next').getFixedT} t
   */
  async execute(interaction, res, t) {
    await interaction.deferReply()
    
    const user = interaction.options.getMember("user") || interaction.member;

    if (!res.levels.status)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            t('commands:level.systNotEna'),
            t,
          ),
        ],
      });

    const LevelData = await this.client.managers.database.models.levelprofile.model.findOne({
      where: {
        guildid: interaction.guild.id,
        userid: user.user.id
      }
    })

    if (!LevelData)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            this.getLocal('noLvlProf'),
            t
          ),
        ],
      });

    const CustomQuery = await this.client.managers.database.models.levelprofile.model.findAll({
      where: {
        guildid: interaction.guild.id,
      },
      order: [["xp", "DESC"]]
    })

    const findPosition = CustomQuery.findIndex(
      (c) => c.userid === user.user.id,
    );

    const xp = LevelData.xp;
    const level = Math.floor(0.1 * Math.sqrt(xp || 0));
    const xpNeeded = Math.ceil(Math.pow((level + 1) / 0.1, 2));

    const rank = new canvacord.Rank()
      .setAvatar(user.displayAvatarURL({ extension: "png" }))
      .setCurrentXP(xp) // Current EXP
      .setRequiredXP(xpNeeded) // Required EXP
      .setProgressBar("#5865f2", "COLOR")
      .setLevel(level)
      .setUsername(user.user.displayName)
      .setRank(findPosition + 1, "Rank", true);

    const buffer = await rank.build();

    const attachment = new AttachmentBuilder(buffer, {
      name: "lvlrank.png",
    });

    await interaction.editReply({
      files: [attachment],
    });

    if (level !== 0 && interaction.user.id === user.id) {
      if (res.levels.rewardMode === "refresh") {
        const findClosestClosestSmallestOrEqual = this.findClosestSmallest(
          Object.keys(res.levels.rewards).map((c) => Number(c)),
          level,
        );

        if (!findClosestClosestSmallestOrEqual) return;

        const RoleToAdd =
          res.levels.rewards[String(findClosestClosestSmallestOrEqual)];

        if (
          user.roles.cache.has(RoleToAdd) ||
          !interaction.guild.roles.cache.has(RoleToAdd)
        )
          return;

        await user.roles.add(RoleToAdd);
      } else if (res.levels.rewardMode === "tree") {
        const findAllSmallerOrEqual = this.model.findAllSmallerOrEqual(
          Object.keys(res.levels.rewards).map((c) => Number(c)),
          level,
        );

        if (!findAllSmallerOrEqual.length) return;

        for (const x of findAllSmallerOrEqual) {
          const RoleToAdd = res.levels.rewards[String(x)];

          if (
            user.roles.cache.has(RoleToAdd) ||
            !interaction.guild.roles.cache.has(RoleToAdd)
          )
            continue;

          await user.roles.add(RoleToAdd);
        }
      }
    }
  }

  /**
   *
   * @param {Array} numbers
   * @param {Number} target
   */
  findClosestSmallest(numbers, target) {
    let closest = null;
    let closestDiff = Infinity;

    for (let i = 0; i < numbers.length; i++) {
      let current = numbers[i];

      if (current <= target) {
        let currentDiff = Math.abs(target - current);

        if (currentDiff <= closestDiff) {
          closest = current;
          closestDiff = currentDiff;
        }
      }
    }
    return closest;
  }

  /**
   *
   * @param {Array} numbers
   * @param {Number} target
   * @returns {*[]}
   */
  findAllSmallerOrEqual(numbers, target) {
    const smallerOrEqualNumbers = [];

    for (let i = 0; i < numbers.length; i++) {
      let current = numbers[i];

      if (current <= target) {
        smallerOrEqualNumbers.push(current);
      }
    }

    return smallerOrEqualNumbers;
  }
};
