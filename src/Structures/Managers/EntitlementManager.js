/* eslint-disable no-undef */
const {AttachmentBuilder} = require("discord.js");

module.exports = class EntitlementManager {
  /**
   * Client
   * @param {import('../Client')} client client
   */
  constructor(client) {
    this.client = client;
  }

  async HandleMissedSubscriptions() {
    const AllCurrentSubscriptions = await this.getAllActiveEntitlements()
    const Receipts = await this.client.managers.database.models.subscription.model.findAll()

    const SubscriptionJSON = AllCurrentSubscriptions.toJSON()

    // Checking for new subscriptions // Handle any UNSUBSCRIPTION of Entitlements that was missed during the bot's offline period.
    for (const Subscription of SubscriptionJSON) {
      if (Subscription.isTest()) continue;

      const FindReceipt = Receipts.find(r => r.id === Subscription.id);
      if (FindReceipt) {
        if (FindReceipt.endtimestamp !== Subscription.endsTimestamp) await this.UpdateEntitlement(FindReceipt, Subscription)
      } else {
        await this.HandleSubscribe(Subscription)
      }
    }

    // Handle any Entitlements that was DELETED/MISSED during the Bot's Offline Period.
    for (const Receipt of Receipts) {
      const FindSubscription = SubscriptionJSON.find(s => s.id === Receipt.id);
      if (!FindSubscription) await this.DeleteEntitlement(Receipt)
    }
  }

  /**
   * Fetches all the Existing Client SKU Products
   * @returns {Promise<Collection<import('discord.js').Snowflake, import('discord.js').SKU>>}
   */
  async getSKUs() {
    return await this.client.application.fetchSKUs();
  }

  /**
   * Fetches all current Entitlements
   * @returns {Promise<Collection<import('discord.js').Snowflake, import('discord.js').SKU>>}
   */
  async getAllActiveEntitlements() {
    return await this.client.application.entitlements.fetch({
      skus: ["1261290389415919646"]
    });
  }

  /**
   * Gift Premium to a Guild
   * @param {String} guildid
   * @returns {Promise<import('discord.js').Entitlement>}
   * @constructor
   */
  async GiftPremium(guildid) {
    return await this.client.application.entitlements.createTest({
      guild: guildid,
      sku: "1261290389415919646"
    })
  }

  /**
   * Handler for a new subscription || PAID SUBSCRIPTIONS ONLY || GIFTS ARE NOT HANDLED BY THIS
   * @param {import('discord.js').Entitlement} Entitlement
   * @returns {Promise<Boolean>}
   * @constructor
   */
  async HandleSubscribe(Entitlement) {
    if (!Entitlement || !Object.keys(Entitlement).length) return false;

    // All Developer Gifts are handled differently.
    // Everything that is processed here are SUBSCRIPTION PAID BY AN END-USER
    if (Entitlement.isTest()) return false;

    try {
      const GuildProfile = await this.client.managers.database.models.guilds.fetch(Entitlement.guildId);

      GuildProfile.premium = {
        status: true,
        entitlementId: Entitlement.id,
        type: "paid",
        durations: {
          date: Entitlement.startsTimestamp,
          time: null
        }
      };

      await Promise.all([
        this.client.managers.database.models.subscription.create(
          Entitlement.id,
          Entitlement.guildId,
          Entitlement.startsTimestamp,
          Entitlement.endsTimestamp,
          Entitlement.skuId,
          false,
        ),
        this.client.managers.database.models.guilds.update(GuildProfile.id, {
          premium: GuildProfile.premium
        })
      ])
    } catch (err) {
      await this.client.managers.webhook.sendWebhook(this.client.config.webhook.premium, {
        content: `[AUTO_HANDLER_FAILURE] Failed to grant Premium Entitlement to G${Entitlement.guildId}`,
        files: [
          new AttachmentBuilder(Buffer.from(JSON.stringify(Entitlement)), { name: "purchase_receipt.json" }),
          new AttachmentBuilder(Buffer.from(err.toString()), { name: "error_report.txt" }),
        ]
      })

      return false;
    }

    await this.client.managers.webhook.sendWebhook(this.client.config.webhook.premium, {
      content: `[AUTO_HANDLER_SUCCESS] Type: Grant | Guild: ${Entitlement.guildId} | Grant Status: Success | Reason: Purchased`
    })

    return true;
  }

  /**
   * Handles Subscription Metadata Updates
   * Only refers to "ends_at" property being updated, which only occurs when an ENTITLEMENT ENDS. (EXPIRES)
   * @param {import('discord.js').Entitlement} OldEntitlement
   * @param {import('discord.js').Entitlement} NewEntitlement
   * @returns {Promise<Boolean>}
   * @constructor
   */
  async UpdateEntitlement(OldEntitlement, NewEntitlement) {
    if (OldEntitlement.endsTimestamp === NewEntitlement.endsTimestamp) return false;

    if (NewEntitlement.isTest() || OldEntitlement.isTest()) return false;

    const FindReceipt = await this.client.managers.database.model.subscription.model.findOne({
      where: {
        id: NewEntitlement.id,
        guildid: NewEntitlement.guildId,
        skuid: NewEntitlement.skuId
      }
    });

    if (!FindReceipt) throw new Error("[ERROR] Entitlement Update received from Discord API, but no existing record of Entitlement Record in Database.")

    try {
      await this.DeleteEntitlement(NewEntitlement.id || OldEntitlement.id);
    } catch (err) {
      await this.client.managers.webhook.sendWebhook(this.client.config.webhook.premium, {
        content: `[AUTO_HANDLER_FAILURE] Failed to remove Premium Entitlement to G${NewEntitlement.guildId}`,
        files: [
          new AttachmentBuilder(Buffer.from(JSON.stringify(OldEntitlement)), { name: "old_purchase_receipt.json" }),
          new AttachmentBuilder(Buffer.from(JSON.stringify(NewEntitlement)), { name: "new_purchase_receipt.json" }),
          new AttachmentBuilder(Buffer.from(err.toString()), { name: "error_report.txt" })
        ]
      })
      return false;
    }

    await this.client.managers.webhook.sendWebhook(this.client.config.webhook.premium, {
      content: `[AUTO_HANDLER_SUCCESS] Type: Remove | Guild: ${NewEntitlement.guildId} | Remove Status: Success | Remove Reason: Expired`
    })

    return true;
  }

  /**
   * Handles Subscription being deleted via Discord. (Refer to the Docs for More Info)
   * This event is NOT used to handle Entitlement Expiration. Please use UpdateEntitlement Function to handle Entitlement Expiration.
   *
   * This function is only used to serve the following purpose:
   *
   * - Upon a subscription expires *AUTOMATICALLY* (Timer handled by client-side)
   * - Missed Events during Bot was offline, and a Subscription was Deleted during this period.
   * - Discord forcefully removes an Entitlement
   * - A test entitlement is created
   * @param {import('discord.js').Snowflake} Entitlement
   * @returns {Promise<void>}
   * @constructor
   */
  async DeleteEntitlement(Entitlement) {
    return this.client.managers.database.models.subscription.destroy(Entitlement.id)
  }
}