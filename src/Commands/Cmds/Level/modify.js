const Command = require("../../../Structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "modify",
      category: "Level",
      description: "Modifies a user's xp",
      userPermissions: ["ManageGuild"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommandGroup((grp) =>
        grp
          .setName("level")
          .setDescription("Add/remove/set levels from a user")
          .addSubcommand((opt) =>
            opt
              .setName("add")
              .setDescription("Add levels to a user")
              .addUserOption((opt) =>
                opt
                  .setName("user")
                  .setDescription("User to add to")
                  .setRequired(true),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("amount")
                  .setDescription("Amount of Levels to add")
                  .setRequired(true)
                  .setMinValue(1)
                  .setMaxValue(1000),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("remove")
              .setDescription("Remove levels to a user")
              .addUserOption((opt) =>
                opt
                  .setName("user")
                  .setDescription("User to remove from")
                  .setRequired(true),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("amount")
                  .setDescription("Amount of Levels to remove")
                  .setRequired(true)
                  .setMinValue(1)
                  .setMaxValue(1000),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("set")
              .setDescription("Set levels to a user")
              .addUserOption((opt) =>
                opt
                  .setName("user")
                  .setDescription("User to set to")
                  .setRequired(true),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("amount")
                  .setDescription("Amount of Levels to set")
                  .setRequired(true)
                  .setMinValue(1)
                  .setMaxValue(1000),
              ),
          ),
      )
      .addSubcommandGroup((grp) =>
        grp
          .setName("xp")
          .setDescription("Add/remove/set xp from a user")
          .addSubcommand((opt) =>
            opt
              .setName("add")
              .setDescription("Add xp to a user")
              .addUserOption((opt) =>
                opt
                  .setName("user")
                  .setDescription("User to add to")
                  .setRequired(true),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("amount")
                  .setDescription("Amount of xp to add")
                  .setRequired(true)
                  .setMinValue(1)
                  .setMaxValue(100000000),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("remove")
              .setDescription("Remove xp to a user")
              .addUserOption((opt) =>
                opt
                  .setName("user")
                  .setDescription("User to remove from")
                  .setRequired(true),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("amount")
                  .setDescription("Amount of xp to remove")
                  .setRequired(true)
                  .setMinValue(1)
                  .setMaxValue(100000000),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("set")
              .setDescription("Set xp to a user")
              .addUserOption((opt) =>
                opt
                  .setName("user")
                  .setDescription("User to set to")
                  .setRequired(true),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("amount")
                  .setDescription("Amount of xp to set")
                  .setRequired(true)
                  .setMinValue(1)
                  .setMaxValue(100000000),
              ),
          ),
      );
    this.createSlash(builder);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply()
    
    const group = interaction.options.getSubcommandGroup();
    const sub = interaction.options.getSubcommand();

    const member = interaction.options.getMember("user");
    const amount = interaction.options.getInteger("amount");

    if (!res.levels.status)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:level.systNotEna"),
            t,
          ),
        ],
      });

    if (!member)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            this.getLocal("cannotFindMember"),
            t,
          ),
        ],
      });

    const LevelProfile = await this.client.managers.database.models.levelprofile.model.findOne({
      where: {
        guildid: interaction.guild.id,
        userid: member.user.id
      }
    })

    if (!LevelProfile)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            this.getLocal("cannotFind"),
            t,
          ),
        ],
      });

    const xp = LevelProfile.xp;
    const level = Math.floor(0.1 * Math.sqrt(xp || 0));
    const embed = this.client.managers.embed.embed(interaction);

    if (group === "level") {
      if (sub === "add") {
        if (level + amount > 1000)
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                this.getLocal("over1000Lvls", {
                  type: t("commands:level.lvl"),
                }),
                t,
              ),
            ],
          });

        const xpToAdd = ((level + amount) / 0.1) ** 2 - (level / 0.1) ** 2;
        LevelProfile.xp += xpToAdd;

        embed.setDescription(
          this.getLocal("levelGranted", {
            amount: String(amount),
            type: t("commands:level.lvl"),
            user: member.user.toString(),
          }),
        );
      } else if (sub === "remove") {
        if (level - amount < 0)
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                this.getLocal("lower0Lvls", {type: t("commands:level.lvl")}),
                t,
              ),
            ],
          });

        const xpToRemove = (level / 0.1) ** 2 - ((level - amount) / 0.1) ** 2;
        LevelProfile.xp -= xpToRemove;

        embed.setDescription(
          this.getLocal("levelRemoved", {
            amount: String(amount),
            type: t("commands:level.lvl"),
            user: member.user.toString(),
          }),
        );
      } else if (sub === "set") {
        LevelProfile.xp = (amount / 0.1) ** 2 - (0 / 0.1) ** 2;

        embed.setDescription(
          this.getLocal("levelSet", {
            user: member.user.toString(),
            type: t("commands:level.lvl"),
            amount: String(amount),
          }),
        );
      }
    } else if (group === "xp") {
      if (sub === "add") {
        if (xp + amount > 100000000)
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                this.getLocal("over1000Lvls", {
                  type: t("commands:level.xp"),
                }),
                t,
              ),
            ],
          });

        LevelProfile.xp += amount;

        embed.setDescription(
          this.getLocal("levelGranted", {
            amount: String(amount),
            type: t("commands:level.xp"),
            user: member.user.toString(),
          }),
        );
      } else if (sub === "remove") {
        if (xp - amount < 0)
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                this.getLocal("lower0Lvls", {type: t("commands:level.xp")}),
                t,
              ),
            ],
          });

        LevelProfile.xp -= amount;

        embed.setDescription(
          this.getLocal("levelRemoved", {
            amount: String(amount),
            type: t("commands:level.xp"),
            user: member.user.toString(),
          }),
        );
      } else if (sub === "set") {
        LevelProfile.xp = amount;

        embed.setDescription(
          this.getLocal("levelSet", {
            user: member.user.toString(),
            type: t("commands:level.xp"),
            amount: String(amount),
          }),
        );
      }
    }

    await this.client.managers.database.models.levelprofile.update(`${interaction.guild.id}_${member.user.id}`, {
      xp: LevelProfile.xp
    })

    await interaction.editReply({
      embeds: [embed],
    });
  }
};
