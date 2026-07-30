const { EmbedBuilder } = require("discord.js");

module.exports = class ErrorEmbeds {
  constructor(client) {
    this.client = client;
  }
  missingArgs(usage, prefix, locale) {
    return new EmbedBuilder()
      .setAuthor({
        name: locale("general:args.missingArgs"),
        iconURL: this.client.user.avatarURL(),
      })
      .setDescription(
        `${this.client.config.emotes.error} ${locale("general:args.missing")}`,
      )
      .addFields([
        {
          name: locale("general:args.missingArgs"),
          value: usage.map((c) => `${prefix}${c}`).join("\n"),
        },
      ])
      .setFooter({
        text: `${this.client.user.username}`,
        iconURL: this.client.user.avatarURL(),
      })
      .setTimestamp()
      .setColor(this.client.config.colors.failed);
  }
  missingPerms(permission, locale) {
    return new EmbedBuilder()
      .setAuthor({
        name: locale("general:cmdExeFail"),
        iconURL: this.client.user.avatarURL(),
      })
      .setDescription(
        `${this.client.config.emotes.error} ${locale("general:permissions.user")}.`,
      )
      .addFields([
        {
          name: locale("general:permissions.missing"),
          value: permission,
        },
      ])
      .setFooter({
        text: `${this.client.user.username}`,
        iconURL: this.client.user.avatarURL(),
      })
      .setTimestamp()
      .setColor(this.client.config.colors.failed);
  }
  clientMissingPerms(permission, locale) {
    return new EmbedBuilder()
      .setAuthor({
        name: locale("general:cmdExeFail"),
        iconURL: this.client.user.avatarURL(),
      })
      .setDescription(
        `${this.client.config.emotes.error} ${locale("general:permissions.client")}.`,
      )
      .addFields([
        {
          name: locale("general:permissions.missing"),
          value: permission,
        },
      ])
      .setColor(this.client.config.colors.failed)
      .setFooter({
        text: `${this.client.user.username}`,
        iconURL: this.client.user.avatarURL(),
      })
      .setTimestamp();
  }
  cmdError(expmsg, locale) {
    return new EmbedBuilder()
      .setAuthor({
        name: locale("general:cmdExeFail"),
        iconURL: this.client.user.avatarURL(),
      })
      .setDescription(`${this.client.config.emotes.error} ${expmsg}`)
      .setColor(this.client.config.colors.failed)
      .setFooter({
        text: `${this.client.user.username}`,
        iconURL: this.client.user.avatarURL(),
      })
      .setTimestamp();
  }
  faultyError(err, locale) {
    return this.cmdError(locale("general:error.faulty"), locale).addFields([
      {
        name: locale("general:error.exceptStatus.title"),
        value: locale("general:error.exceptStatus.field"),
        inline: true,
      },
      {
        name: locale("general:error.errCode.title"),
        value: `${err.code || locale("general:error.errCode.notFound")}`,
        inline: true,
      },
      {
        name: locale("general:error.errCode.message"),
        value: `\`\`\`\n${err.message}\n\`\`\``,
      },
    ]);
  }
};
