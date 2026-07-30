const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "entitlementDelete",
      trigger: "on",
      type: "client",
    });
  }
  async callback(info) {
    await this.client.managers.guild.entitlements.DeleteEntitlement(info)
  }
};
