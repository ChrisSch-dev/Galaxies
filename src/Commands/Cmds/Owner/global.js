const Command = require("@structures/Command");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "global",
      description: "Modifies the global values of the bot",
      category: "Owner",
      devOnly: true,
      requiredDevTags: ["global_auth"],
      usage: [
        "global disabledcmds <cmd>",
        "global disabledcategories <categories>",
        "global config",
      ],
      type: "text",
    });
  }
  async runLegacy({ args, message, t }) {
    const sub = args[0]?.toLowerCase();
    const string = args[1]?.toLowerCase();
    const glb =
      (await this.client.managers.database.models.global.get("global")) ||
      (await this.client.managers.database.models.global.create("global"));
    let text = "";

    if (!sub || !["disabledcmds", "config", "disabledcategories"].includes(sub))
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(this.usage, "-", t),
        ],
      });

    if (sub === "disabledcmds") {
      if (!string)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.missingArgs(this.usage, "-", t),
          ],
        });

      if (!this.client.commands.has(string))
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              "Thats not a valid command!",
              t,
            ),
          ],
        });

      if (glb.disabledcmds.includes(string)) {
        glb.disabledcmds.splice(
          glb.disabledcmds.findIndex((str) => string === str),
          1,
        );

        text = `Successfully **removed** \`${string}\` from Global Disabled Command List`;
      } else {
        glb.disabledcmds.push(string);
        text = `Successfully **added** \`${string}\` to the Global Disabled Command List`;
      }
    } else if (sub === "config") {
      const db = await this.client.managers.database.models.profiles.model.findAll()
      let amount = 0;

      for (const x of db) {
        if (x.blacklist.status === true) amount++;
      }

      const embed = this.client.managers.embed
        .embed(message)
        .setTitle("Global Config for Galaxies")
        .addFields([
          {
            name: "Disabled Command",
            value: `${glb.disabledcmds.map((c) => `\`${c}\``).join(" | ") || "None"}`,
          },
          {
            name: "Disabled Category",
            value: `${glb.disabledcategories.map((c) => `\`${this.client.util.titleCase(c)}\``).join(" | ") || "None"}`,
          },
        ])
        .setDescription(`Total Amount Of Blacklisted User: ${amount}`);

      message.reply({
        embeds: [embed],
      });
      return;
    } else if (sub === "disabledcategories") {
      if (
        !string ||
        ![
          "general",
          "administrator",
          "moderation",
          "fun",
          "utility",
          "economy",
          "giveaway",
          "level",
        ].includes(string)
      )
        return this.client.util.safeReply(message, {
          embeds: [
            this.client.managers.embed.error.missingArgs(this.usage, "-", t),
          ],
        });

      if (glb.disabledcategories.includes(string)) {
        glb.disabledcategories.splice(
          glb.disabledcategories.findIndex((str) => string === str),
          1,
        );

        text = `Successfully **removed** \`${this.client.util.titleCase(string)}\` from Global Disabled Category List`;
      } else {
        glb.disabledcategories.push(string);

        text = `Successfully **added** \`${this.client.util.titleCase(string)}\` to the Global Disabled Category List`;
      }
    }

    await this.client.managers.database.models.global.update("global", {
      [sub]: glb[sub]
    })

    message.reply({
      embeds: [this.client.managers.embed.embed(message).setDescription(text)],
    });
  }
};
