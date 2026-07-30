const Command = require("../../../Structures/Command");
const { timeStringToMS } = require("@utils/TimeManipulaton");
const humanizeDuration = require("humanize-duration");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "entitlement",
      description: "Manages premium configurations",
      category: "Owner",
      devOnly: true,
      type: "text",
      requiredDevTags: ["prem_auth"],
      usage: [
        "grantpremium <grant/remove> <guild_id> <duration(not_applicable_if_param1_is_'remove')>",
      ],
    });
  }
  async runLegacy({ args, message, t }) {
    const action = args[0];
    if (!action || !["grant", "remove"].includes(action.toLowerCase()))
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(this.usage, "-", t),
        ],
      });

    const guildId = args[1];
    if (!guildId)
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(this.usage, "-", t),
        ],
      });

    const Guild = await this.client.util.getGuild(guildId);
    if (!Guild)
      return message.reply({
        embeds: [
          this.client.managers.embed.error.cmdError("Guild not found", t),
        ],
      });

    const GuildConfig =
      (await this.client.managers.database.models.guilds.get(Guild.id)) ||
      (await this.client.managers.database.models.guilds.create(Guild.id));

    const humanTime = args[2];
    let msTime;

    if (action === "grant") msTime = timeStringToMS(humanTime);
    if (
      action === "grant" &&
      (!humanTime || !msTime || msTime < timeStringToMS("1m")) &&
      humanTime?.toLowerCase() !== "permanent"
    )
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(this.usage, "-", t),
        ],
      });

    if (action === "grant") {
      if (GuildConfig.premium.status)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              "This guild already has premium.",
              t,
            ),
          ],
        });

      GuildConfig.premium = {
        status: true,
        entitlementId: null,
        type: 'gift',
        durations: {
          date: Date.now(),
          time: humanTime.toLowerCase() === "permanent" ? null : msTime,
        },
      };

      await this.client.managers.database.models.guilds.update(Guild.id, {
        premium: GuildConfig.premium
      })

      await this.client.managers.guild.entitlements.GiftPremium(Guild.id)

      await this.client.managers.webhook.sendWebhook(
        this.client.config.webhook.premium,
        {
          content: `[GMT+8 ${new Date().toLocaleString("en-US", { timeZone: "Australia/Perth" })}] [Premium Status Updated - Human Intervention] Type: Granted | Granted Guild: ${Guild.name} (${Guild.id}) | Duration: ${humanTime.toLowerCase() === "permanent" ? this.client.util.titleCase(humanTime) : humanizeDuration(msTime)}`,
        },
      );
      this.client.logger.log(
        "Premium Status Update - Human Intervention",
        `Granted Guild: ${Guild.name} (${Guild.id}) | Duration: ${humanTime.toLowerCase() === "permanent" ? this.client.util.titleCase(humanTime) : humanizeDuration(msTime)}`,
      );

      return message.reply({
        content: `Successfuly granted the guild **${Guild.name} (${Guild.id})** premium status ${humanTime.toLowerCase() === "permanent" ? "permanently" : `for ${humanizeDuration(msTime)}`}`,
      });
    } else if (action === "remove") {
      if (!GuildConfig.premium.status)
        return message.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              "This guild does not have premium",
              t,
            ),
          ],
        });
      
      await this.client.managers.database.models.guilds.update(Guild.id, {
        premium: {
          status: false,
          entitlementId: null,
          type: null,
          durations: {
            date: null,
            time: null
          }
        }
      })

      const Entitlements = await (this.client.managers.guild.entitlements.getAllActiveEntitlements()).toJSON()

      if (Entitlements.find(j => j.guildId === Guild.id)) await this.client.application.entitlements.deleteTest(Entitlements.find(j => j.guildId === Guild.id).id)

      await this.client.managers.webhook.sendWebhook(
        this.client.config.webhook.premium,
        {
          content: `[GMT +8 ${new Date().toLocaleString("en-US", { timeZone: "Australia/Perth" })}] [Premium Status Updated - Human Intervention] Type: Removed | Removed Guild: ${Guild.name} (${Guild.id})`,
        },
      );
      this.client.logger.log(
        "Premium Status Update - Human Intervention",
        `Removed Guild: ${Guild.name} (${Guild.id})`,
      );

      return message.reply({
        content: `Successfully removed the guild **${Guild.name} (${Guild.id})** premium status`,
      });
    }
  }
};
