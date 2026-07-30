const { Error, ErrorCodes } = require("@utils/Error");

/**
 * @typedef {Object} Options
 * @property {?string} name
 * @property {?boolean} disabled
 * @property {?boolean} devOnly
 */
module.exports = class Modal {
  /**
   *
   * @param {import('./Client')} client
   * @param {Options} options
   */
  constructor(client, options) {
    this.client = client;

    this.name = options.name;

    this.disabled = options.disabled || false;

    this.devOnly = options.devOnly || false;
  }

  /**
   *
   * @param {import('discord.js').CommandInteraction} interaction
   * @param {...args} args args
   */
  // eslint-disable-next-line no-unused-vars
  async run(interaction, ...args) {
    throw new Error(
      ErrorCodes.CommandError,
      "The run method has not been configured for this modal",
      this.name,
    );
  }
};
