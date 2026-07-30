const Command = require("@structures/Command");
const { stripIndent } = require("common-tags");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "badge",
      category: "Owner",
      description:
        "Grants/Remove the specified badge to/from the specified user",
      devOnly: true,
      requiredDevTags: ["badge_auth"],
      usage: [
        "badge grant <@user> <Developer/Staff/Contributor/Partnership>",
        "badge remove <@user> <Developer/Staff/Contributor/Partnership>",
      ],
      type: "text",
    });
  }
  async runLegacy({ args, message, t }) {
    let opt = args[0];
    let user =
      message.mentions.members.first()?.user ??
      this.client.users.cache.get(args[1]) ??
      (await this.client.users.fetch(args[1]).catch(() => {}));
    let badge = args[2];

    if (!opt || !["grant", "remove"].includes(opt))
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(this.usage, "-", t),
        ],
      });
    if (!user || !args[1])
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(this.usage, "-", t),
        ],
      });
    if (
      !badge ||
      !["developer", "staff", "contributor", "partnership", "premium"].includes(
        badge.toLowerCase(),
      )
    )
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(this.usage, "-", t),
        ],
      });

    const result = (await user.fetchProfile()) || (await user.createProfile());
    const embed = this.client.managers.embed
      .custom()
      .setAuthor({
        name: `Successfully ${this.getCorrectText(opt)} Badge`,
        iconURL: this.client.user.avatarURL(),
      })
      .setColor(this.client.config.colors.failed)
      .setTimestamp()
      .setFooter({ text: "Galaxies", iconURL: this.client.user.avatarURL() })
      .setDescription(
        `${this.client.config.emotes.success} Successfully ${this.getCorrectText(opt, false)} **${badge}** badge from the specified user`,
      );

    if (opt === "grant") {
      if (result.badges.includes(this.client.util.titleCase(badge)))
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              `The specified user already has the \`${this.client.util.titleCase(badge)}\` badge`,
              t,
            ),
          ],
        });

      result.badges.push(this.client.util.titleCase(badge));
    } else if (opt === "remove") {
      const search = result.badges.findIndex(
        (str) => this.client.util.titleCase(badge) === str,
      );
      if (search === -1)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              `The specified user does not have the \`${this.client.util.titleCase(badge)}\` badge`,
              t,
            ),
          ],
        });

      result.badges.splice(search, 1);
    }

    await user.updateProfile({
      badges: result.badges
    })

    message.reply({
      embeds: [
        embed.addFields({
          name: "Details",
          value: stripIndent(`
            User: ${user.tag}
            Granted By: ${message.author.tag}
            Badge ${opt === "remove" ? "Removed" : "Granted"}: ${badge}
                `),
        }),
      ],
    });
  }
  getCorrectText(opt, titleCase = true) {
    const text = opt === "grant" ? "granted" : "removed";

    return titleCase ? this.client.util.titleCase(text) : text;
  }
};
