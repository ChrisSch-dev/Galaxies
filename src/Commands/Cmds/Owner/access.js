const Command = require("../../../Structures/Command");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "access",
      description: "Manages dev-access controls",
      category: "Owner",
      type: "text",
      devOnly: true,
      requiredDevTags: ["*"],
      usage: [
        'access <grant/revoke> <@user> <dev_tag|"*"|"info_auth"|"bl_auth"|"badge_auth"|"reload_auth"|"prem_auth"|"global_auth"|"bypass_auth">',
      ],
    });
  }

  async runLegacy({message, args, t}) {
    const action = args[0];
    if (!action || !["grant", "revoke"].includes(action))
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(
            this.usage,
            this.commandPrefix,
            t,
          ),
        ],
      });

    const user =
      message.mentions.members.first()?.user ??
      this.client.users.cache.get(args[1]) ??
      (await this.client.users.fetch(args[1]).catch(() => {
      }));

    if (!args[1] || !user)
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(
            this.usage,
            this.commandPrefix,
            t,
          ),
        ],
      });

    const authTag = args[2];
    if (
      !authTag ||
      ![
        "*",
        "info_auth",
        "bl_auth",
        "badge_auth",
        "reload_auth",
        "prem_auth",
        "global_auth",
        "bypass_auth",
      ].includes(authTag.toLowerCase())
    )
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(
            this.usage,
            this.commandPrefix,
            t,
          ),
        ],
      });

    const lowerAuth = authTag.toLowerCase();
    if (lowerAuth === "*")
      return message.reply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            "The `*` tag cannot be granted by this command.",
            t,
          ),
        ],
      });

    const MentionProfile =
      (await user.fetchProfile(true)) || (await user.createProfile());

    if (action === "grant") {
      if (MentionProfile.tags.includes(lowerAuth))
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              `This user has already has the tag \`${lowerAuth}\``,
              t,
            ),
          ],
        });

      MentionProfile.tags.push(lowerAuth);
    } else if (action === "revoke") {
      const search = MentionProfile.tags.findIndex((str) => lowerAuth === str);
      if (search === -1)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              `The specified user does not have the \`${lowerAuth}\` badge`,
              t,
            ),
          ],
        });

      MentionProfile.tags.splice(search, 1);
    }

    await user.updateProfile({
      tags: MentionProfile.tags
    })

    return message.reply({
      embeds: [
        this.client.managers.embed
          .embed(message)
          .setDescription("Updated user permission tag with no errors."),
      ],
    });
  }
};
