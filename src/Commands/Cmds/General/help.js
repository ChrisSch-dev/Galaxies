/* eslint-disable no-irregular-whitespace */
const { stripIndent } = require("common-tags");
const { StringSelectMenuBuilder, ActionRowBuilder } = require("discord.js");
const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const Constants = require("../../../Utils/Constants");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "help",
      description: "Sends the help menu",
      category: "General",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addStringOption((opt) =>
        opt
          .setName("command")
          .setDescription("Command Name")
          .setRequired(false),
      )
      
    this.createSlash(builder);
  }
  async execute(interaction, res, t) {
    const string = interaction.options.getString("command");

    if (!string) {
      const commands = this.client.commands
        .filter(
          (cmd) =>
            cmd.category !== "Owner" && !cmd.devOnly && cmd.hidden !== true,
        )
        .sort((a, b) => a.name.localeCompare(b.name));

      const categories = this.client.util
        .removeDuplicates(commands.map((cmd) => cmd.category))
        .sort((a, b) => a.localeCompare(b));
      let text = "";

      for (const category of categories) {
        const categoryCommands = commands.filter(
          (c) => c.category === category,
        );

        text += `${Constants.CategoryEmojis[category]} **${t(`commands:general.help.data.${category.toLowerCase()}`)}** (${categoryCommands.size})\n`;
      }

      const help = this.client.managers.embed
        .custom()
        .setAuthor({
          name: `${interaction.user.tag}`,
          iconURL: interaction.user.avatarURL({ dynamic: true }),
        })
        .setColor(this.client.config.colors.default)
        .setTitle(
          `${t("commands:general.help.hTitle")} ${t("commands:general.help.data.hp")}`,
        )
        .setDescription(t("commands:general.help.hDescription"))
        .addFields([
          {
            name: t("commands:general.help.data.categories"),
            value: `${text}`,
            inline: true,
          },
        ])
        .setTimestamp()
        .setThumbnail(this.client.user.avatarURL());

      const row = new ActionRowBuilder().addComponents([
        new StringSelectMenuBuilder()
          .setCustomId("select")
          .setPlaceholder(t("commands:general.help.data.ssmPlaceholder"))
          .addOptions([
            {
              label: t("commands:general.help.data.hp"),
              value: "homepage",
              emoji: "🏘️",
              description: t("commands:general.help.data.hpDesc"),
            },
            {
              label: t("commands:general.help.data.general"),
              value: "general",
              emoji: { id: "769344629182300210" },
              description: `${t("commands:general.help.data.general")} ${t("commands:general.help.data.cmds")}`,
            },
            {
              label: t("commands:general.help.data.moderation"),
              value: "moderation",
              emoji: { id: "769344534458794005" },
              description: `${t("commands:general.help.data.moderation")} ${t("commands:general.help.data.cmds")}`,
            },
            {
              label: t("commands:general.help.data.administrator"),
              value: "administrator",
              emoji: { id: "1286341621301907536" },
              description: `${t("commands:general.help.data.administrator")} ${t("commands:general.help.data.cmds")}`,
            },
            {
              label: t("commands:general.help.data.fun"),
              value: "fun",
              emoji: { id: "777739068544647178" },
              description: `${t("commands:general.help.data.fun")} ${t("commands:general.help.data.cmds")}`,
            },
            {
              label: t("commands:general.help.data.utility"),
              value: "utility",
              emoji: { id: "769344567496933446" },
              description: `${t("commands:general.help.data.utility")} ${t("commands:general.help.data.cmds")}`,
            },
            {
              label: t("commands:general.help.data.economy"),
              value: "economy",
              emoji: "💰",
              description: `${t("commands:general.help.data.economy")} ${t("commands:general.help.data.cmds")}`,
            },
            {
              label: t("commands:general.help.data.giveaway"),
              value: "giveaway",
              emoji: { id: "1260545622415642724" },
              description: `${t("commands:general.help.data.giveaway")} ${t("commands:general.help.data.cmds")}`,
            },
            {
              label: "Level",
              value: "level",
              emoji: "🆙",
              description: "Level Commands",
            },
          ]),
      ]);

      const msg = await interaction.reply({
        embeds: [help],
        components: [row],
      });

      const collector = msg.createMessageComponentCollector({
        time: 60000,
      });

      collector.on("collect", (menu) => {
        const amount = this.client.commands.filter(
          (c) => c.category.toLowerCase() === menu.values[0],
        ).size;
        const name = this.client.util.titleCase(menu.values[0]);

        const embed = this.client.managers.embed
          .custom()
          .setAuthor({
            name: `${interaction.user.tag}`,
            iconURL: interaction.user.avatarURL({
              dynamic: true,
            }),
          })
          .setTitle(
            `${t("commands:general.help.hTitle")} ${t(`commands:general.help.data.${name.toLowerCase()}`)}`,
          )
          .setColor(this.client.config.colors.default)
          .setThumbnail(this.client.user.avatarURL())
          .setDescription(t("commands:general.help.hDescription"))
          .addFields([
            {
              name: `• ${t(`commands:general.help.data.${name.toLowerCase()}`)} ${t("commands:general.help.data.cmds")} (${amount})`,
              value: `> ${this.client.commands
                .filter((c) => c.category.toLowerCase() === menu.values[0])
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((c) => `\`${c.name}\``)
                .join(" | ")}`,
            },
          ])
          .setTimestamp();

        menu.update({
          embeds: [menu.values[0] === "homepage" ? help : embed],
        });
      });

      collector.on("end", () => {
        interaction
          .editReply({
            components: [],
          })
          .catch(() => {});
      });
    } else {
      const commandGet = this.client.commands.get(string);
      if (!commandGet)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.help.data.notValidCmd"),
              t,
            ),
          ],
        });
      if (commandGet.devOnly && !interaction.user.owner)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.help.data.cannotAccess"),
              t,
            ),
          ],
        });

      const userPerms = commandGet.userPermissions;
      const botPerms = commandGet.botPermissions;

      interaction.reply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setTitle(
              `${this.client.util.titleCase(commandGet.name)} ${t("commands:general.help.data.cmdInfo")}`,
            )
            .setDescription(
              t(
                `commands:${commandGet.category.toLowerCase()}.${commandGet.name}.description`,
              ),
            )
            .addFields([
              {
                name: t("commands:general.help.data.i"),
                value: stripIndent(`
                            **${t("commands:general.help.data.cmdName")}:** ${commandGet.name}
                            **${t("commands:general.help.data.categories")}:** ${commandGet.category}
                            **${t("commands:general.help.data.upr")}:** ${userPerms[0] ? userPerms.join(", ") : t("commands:general.help.data.noPermsReq")}
                            **${t("commands:general.help.data.bpr")}:** ${botPerms[0] ? botPerms.join(", ") : t("commands:general.help.data.noPermsReq")}
                            **${t("commands:general.help.data.nsfw")}:** ${commandGet.nsfw ? t("general:yes") : t("general:no")}
                            **${t("commands:general.help.data.devOnly")}:** ${commandGet.devOnly ? t("general:yes") : t("general:no")}       
                            `),
              },
            ])
            .setThumbnail(this.client.user.avatarURL()),
        ],
      });
    }
  }
};
