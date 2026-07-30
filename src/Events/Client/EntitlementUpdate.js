const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "entitlementUpdate",
      trigger: "on",
      type: "client",
    });
  }
  async callback(oldEntitlement, newEntitlement) {
    await this.client.managers.guild.entitlements.UpdateEntitlement(oldEntitlement, newEntitlement)
  }
};
