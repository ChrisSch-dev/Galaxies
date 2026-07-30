/* eslint-disable no-unused-vars */
const Constants = require("../Utils/Constants");
const { Error, ErrorCodes } = require("@utils/Error");
const { SlashCommandBuilder } = require("@discordjs/builders");

/**
 * @typedef {Object} Options
 * @property {?import('@discordjs/builders').SlashCommandBuilder}
 * @property {?string} name
 * @property {?string} description
 * @property {'Administrator'|'Economy'|'Fun'|'General'|'Moderation'|'Owner'|'Utility'|'Giveaway'|'Level'} category
 * @property {'slash'|'text'|'context'} type
 * @property {?import('discord.js').PermissionString[]} userPermissions
 * @property {?import('discord.js').PermissionString[]} botPermissions
 * @property {?text[]} usage
 * @property {?boolean} nsfw
 * @property {?boolean} devOnly
 * @property {?Constants.DevTags[]} requiredDevTags
 */

module.exports = class Command {
  /**
   * Base Command Configuration
   * @param {import('./Client')} client Client
   * @param {Options} options Options
   */
  constructor(client, options) {
    this.client = client;

    this.builder = null;

    this.name = options.name;

    this.description = options.description || "No description provided";

    this.category = options.category;

    this.type = options.type || "slash";

    this.userPermissions = options.userPermissions || [];

    this.botPermissions = options.botPermissions || [];

    this.nsfw = options.nsfw || false;

    this.usage = options.usage || [];

    this.devOnly = options.devOnly || false;

    this.requiredDevTags = options.requiredDevTags || [];

    this.commandPrefix = this.client.config.prefix;

    this.validate();
  }

  /**
   * validate command properties
   */
  validate() {
    if (!this.name)
      throw new Error(
        ErrorCodes.CommandError,
        "The name property is missing from command file",
        this.name,
      );

    if (!this.category)
      throw new Error(
        ErrorCodes.CommandError,
        "The category property is missing from command file",
        this.name,
      );

    if (!["slash", "text", "context"].includes(this.type))
      throw new Error(
        ErrorCodes.CommandError,
        "An invalid command type has been entered",
        this.name,
      );

    if (!Constants.Categories.includes(this.category))
      throw new Error(
        ErrorCodes.CommandError,
        "An invalid command category has been entered",
        this.name,
      );

    if (typeof this.nsfw !== "boolean")
      throw new Error(
        ErrorCodes.CommandError,
        "An invalid nsfw value was entered",
        this.name,
      );

    if (typeof this.devOnly !== "boolean")
      throw new Error(
        ErrorCodes.CommandError,
        "An invalid devOnly value was entered",
        this.name,
      );

    if (!this.devOnly && this.requiredDevTags.length)
      throw new Error(
        ErrorCodes.CommandError,
        "The command's devOnly property is set to false, however requiredDevTags property is not an Empty Array",
        this.name,
      );
  }

  /**
   * Execute Function to execute the command
   * @param {import('discord.js').ChatInputCommandInteraction} interaction Interaction
   * @param {...args} args Args
   */
  async execute(interaction, ...args) {
    throw new Error(
      ErrorCodes.CommandError,
      "The execute method has not been configured for this command",
      this.name,
    );
  }

  /**
   * runLegacy function to execute Run Legacy
   * @param {ctx} ctx ctx
   */
  async runLegacy(ctx) {
    throw new Error(
      ErrorCodes.CommandError,
      "The runLegacy method has not been configured for this command",
      this.name,
    );
  }

  /**
   * Create Slash Comand config
   * @param {SlashCommandBuilder} builder builder
   */
  createSlash(builder) {
    this.builder = builder;
  }

  /**
   * Get locale value
   * @param {string} value value
   * @param {object} context context
   * @returns {string}
   */
  getLocal(value = "", context = {}) {
    // eslint-disable-next-line no-undef
    return t(
      `commands:${this.category.toLowerCase() === "administrator" ? "admin" : this.category.toLowerCase()}.${this.name.toLowerCase()}.data.${value}`,
      context,
    );
  }
};
