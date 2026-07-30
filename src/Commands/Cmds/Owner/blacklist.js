const Command = require("../../../Structures/Command");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "blacklist",
      category: "Owner",
      description: "Adds/Removes someone to/from blacklist",
      devOnly: true,
      usage: ["blacklist user <add/remove> <user> <level> <reason>"],
      requiredDevTags: ["bl_auth"],
      type: "text",
    });
  }

  async runLegacy({args, message, t}) {
    const subject = args[0];
    if (!subject || !["user", "guild"].includes(subject.toLowerCase()))
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(
            this.usage,
            this.commandPrefix,
            t,
          ),
        ],
      });

    const action = args[1];
    if (!action || !["add", "remove", "list"].includes(action.toLowerCase()))
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(
            this.usage,
            this.commandPrefix,
            t,
          ),
        ],
      });

    const target =
      subject === "user"
        ? (message.mentions.members.first()?.user ??
          this.client.users.cache.get(args[2]) ??
          (await this.client.users.fetch(args[2]).catch(() => {
          })))
        : await this.client.util.getGuild(args[2]);

    if (!target || !args[2])
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(
            this.usage,
            this.commandPrefix,
            t,
          ),
        ],
      });

    const SubjectProfile =
      subject === "user"
        ? await target.fetchProfile(true) || await target.createProfile()
        : await this.client.managers.database.models.guilds.get(target.id);

    if (action === "list") {
      const input = parseInt(args[3]) || 1;
      if (!input || isNaN(input))
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError("Invalid page number", t),
          ],
        });

      if (!SubjectProfile || !SubjectProfile?.blacklist.length)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              `This ${subject} has no blacklists.`,
              t,
            ),
          ],
        });

      const mapStyle = SubjectProfile.blacklist.map(
        (c) =>
          `**${c.id}**\nIssued On: <t:${Math.round(c.start_date / 1000)}:F>\nIssued By: <@${c.issued_by}>\nIssue Weight: ${c.level}\nReason: ${c.reason}`,
      );
      const {page, pages, results} = this.client.util.page(
        mapStyle,
        5,
        "\n\n",
      );

      message.reply({
        embeds: [
          this.client.managers.embed
            .custom()
            .setTitle(
              `${subject === "user" ? target.username : target.name}'s Warning History`,
            )
            .setColor(this.client.config.colors.default)
            .setDescription(results[page - 1] || "No Warnings On This Page.")
            .addFields([
              {
                name: "Total Number of Warnings",
                value: mapStyle.length.toString(),
                inline: true,
              },
            ])
            .setFooter(`Total Pages: ${pages} | Viewing Page: ${page}`),
        ],
      });

      return;
    }

    if (action === "remove") {
      const id = args[3];
      if (!id)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.missingArgs(
              this.usage,
              this.commandPrefix,
              t,
            ),
          ],
        });

      if (SubjectProfile.blacklist.findIndex((obj) => obj.id === id) === -1)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              `This warning does not exist for this ${subject}`,
              t
            ),
          ],
        });

      SubjectProfile.blacklist.splice(
        SubjectProfile.blacklist.findIndex((obj) => obj.id === id),
        1,
      );

      subject === 'user' ?
        await this.client.managers.database.models.profiles.update(target.id, {
          blacklist: SubjectProfile.blacklist
        }) :
        await this.client.managers.database.models.guilds.update(target.id, {
          blacklist: SubjectProfile.blacklist
        })

      message.reply({
        embeds: [
          this.client.managers.embed
            .custom()
            .setDescription(
              `Successfully removed the warning issued from ${subject} ${target[subject === "user" ? "username" : "name"]}`,
            ),
        ],
      });

      return;
    }

    if (action === "add") {
      const level = args[3];
      if (!parseInt(level) || isNaN(level))
        return message.reply({
          embeds: [
            this.client.managers.embed.error.missingArgs(
              this.usage,
              this.commandPrefix,
              t,
            ),
          ],
        });

      const reason = args.slice(4).join(" ") || "No Reason Specified";

      const actualLevel = parseInt(level);

      if (![1, 2, 3, 4].includes(actualLevel))
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              "Invalid weight count. Please try again.",
              t,
            ),
          ],
        });

      if (
        this.client.util.getCurrentOffenseLevel(SubjectProfile) === 4 ||
        this.client.util.getCurrentOffenseLevel(SubjectProfile) + actualLevel >
        4
      )
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              "You cannot issue this weight of warning. As either the user is already at level 4 or the user's level will exceed 4 after adding the inputted level.",
              t,
            ),
          ],
        });

      SubjectProfile.blacklist.push({
        id: `${subject === "user" ? "user" : "guild"}_blacklist:${this.client.util.snowflake}`,
        start_date: Date.now(),
        issued_by: message.author.id,
        level: actualLevel,
        reason,
      });

      subject === 'user' ?
        await this.client.managers.database.models.profiles.update(target.id, {
          blacklist: SubjectProfile.blacklist
        }) :
        await this.client.managers.database.models.guilds.update(target.id, {
          blacklist: SubjectProfile.blacklist
        })

      message.reply({
        embeds: [
          this.client.managers.embed
            .custom()
            .setDescription(
              `Successfully issued a warning to ${subject} ${target[subject === "user" ? "username" : "name"]}`,
            ),
        ],
      });
    }
  }
};
