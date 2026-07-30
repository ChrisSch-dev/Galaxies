const Event = require('../../Structures/Event')

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "subscriptionUpdate",
      trigger: 'on',
      type: 'client'
    });
  }
  async callback(oldSubscription, newSubscription) {
    const Buyer = await this.client.managers.database.models.profiles.fetch(newSubscription.userId);

    if (!Buyer) return null;

    /**
     * Status 0: Active (Entitlement granted)
     * Status 1: Ending (Entitlement not yet granted, or the subscription is canceled and is waiting to be ended. (Waiting for End Date)
     * Status 2: Subscription ended, inactive. (Entitlement Removed)
     */
    if (newSubscription.status === 0 || (oldSubscription.status === 0 && newSubscription.status === 1)) {
      if (!Buyer.badges.find(b => b === 'Premium')) Buyer.badges.push("Premium")
    } else {
      Buyer.badges.splice(Buyer.badges.findIndex(b => b === "Premium"), 1)
    }

    await this.client.managers.database.models.profiles.update(newSubscription.userId, {
      badges: Buyer.badges
    })
  }
}