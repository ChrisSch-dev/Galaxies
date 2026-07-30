const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "debug",
      trigger: "on",
      disabled: true,
      type: "client",
    });
  }
  callback(info) {
    console.log(info);
  }
};
