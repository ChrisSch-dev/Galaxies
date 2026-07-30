/* eslint-disable no-unused-vars */
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const { CalculatorId } = require("@utils/Constants");
const ZWS = "\u200b";
const i18next = require("i18next");

module.exports = class Calculator {
  /**
   *
   * @param {import("../../../Structures/Client")} client
   * @param {import("discord.js").CommandInteraction} interaction
   */
  constructor(client, interaction) {
    this.client = client;
    this.interaction = interaction;

    this.str = ZWS;
    this.stringify = "```\n" + this.str + "\n```";

    this.lastResult = 0;

    this.row = [];
    this.button = [[], [], [], [], []];
    this.text = [
      "(", ")", "^", "%", "AC",
      "7", "8", "9", "÷", "DC",
      "4", "5", "6", "x", "@",
      "1", "2", "3", "-", "⌫",
      ".", "0", "=", "+", ZWS
    ];
    this.message = null;
    this.t = async (user, string, args = {}) => {
      const a = await user.fetchProfile();

      const locale = i18next.getFixedT(a?.locales || "en-US");

      return locale(string, args);
    };

    let current = 0;
    for (let i = 0; i < this.text.length; i++) {
      if (this.button[current].length === 5) current++;

      this.button[current].push(this.createButton(this.text[i], this.text[i] === ZWS, this.client.util.getRandomString));
      if (i === this.text.length - 1) {
        for (const btn of this.button) this.row.push(this.addRow(btn));
      }
    }
  }

  async init() {
    const embed = this.client.managers.embed.embed(this.interaction).setTitle(await (this.t(this.interaction.user, "interactions:calculator.btnCalc"))).setDescription(this.stringify);
    this.message = await this.interaction.reply({
      embeds: [embed],
      components: this.row
    });
    const calc = this.message.createMessageComponentCollector();

    calc.on("collect", async (btn) => {
      if (btn.user.id !== this.interaction.user.id) return btn.reply({
        content: await (this.t(btn.user, "interactions:calculator.belong")),
        flags: MessageFlags.Ephemeral
      });
      if (this.str.length - 1 >= 500 && ![CalculatorId.AC, CalculatorId.DC, CalculatorId["="], CalculatorId["⌫"]].includes(btn.customId)) return btn.reply({
        content: await (this.t(this.interaction.user, "interactions:calculator.tooLong")),
        flags: MessageFlags.Ephemeral
      });

      await btn.deferUpdate();
      if (btn.customId === CalculatorId.AC) {
        this.str = ZWS;
        this.upDisplayStr(this.str);
        await this.edit();
      } else if (btn.customId === CalculatorId.x) {
        this.str += "*";
        this.upDisplayStr(this.str);
        await this.edit();
      } else if (btn.customId === CalculatorId["÷"]) {
        this.str += "/";
        this.upDisplayStr(this.str);
        await this.edit();
      } else if (btn.customId === CalculatorId["@"]) {
        this.str += "@"
        this.upDisplayStr(this.str);
        await this.edit()
      } else if (btn.customId === CalculatorId["⌫"]) {
        if (this.str.length === 1) return;

        this.str = this.str.split("");
        this.str.pop();
        this.str = this.str.join("");
        this.upDisplayStr(this.str);

        await this.edit();
      } else if (btn.customId === CalculatorId["="]) {
        if (this.str.length === 1) return;

        try {
          this.str += " = " + require("mathjs").evaluate(this.str.replaceAll(ZWS, "").replaceAll("@", this.lastResult));
          this.upDisplayStr(this.str);

          this.lastResult = this.str.replace("=", "").trim()

          await this.edit();
          this.str = ZWS;
          this.upDisplayStr(this.str);
        } catch (e) {
          this.str = await (this.t(this.interaction.user, "interactions:calculator.invalid"));
          this.upDisplayStr(this.str);
          await this.edit();
          this.str = ZWS;
          this.upDisplayStr(this.str);
        }
      } else if (btn.customId === CalculatorId.DC) {
        await Promise.all([
          calc.stop(),
          this.lock()
        ]);
      } else {
        this.str += btn.customId.replace("cal_", "");
        this.upDisplayStr(this.str);
        await this.edit();
      }
    });

  }

  async edit() {
    await this.message.edit({
      embeds: [
        this.client.managers.embed.embed(this.interaction).setTitle(await (this.t(this.interaction.user, "interactions:calculator.btnCalc"))).setDescription(this.stringify)
      ],
      components: this.row
    });
  }

  async lock() {
    for (let x = 0; x < this.row.length; x++) {
      for (let y = 0; y < this.row[x].components.length; y++) {
        this.row[x].components[y] = ButtonBuilder.from(this.row[x].components[y]);
        this.row[x].components[y].setDisabled(true);
      }
    }

    await this.message.edit({
      components: this.row
    });
  }

  addRow(btns) {
    const row = new ActionRowBuilder();
    for (const btn of btns) {
      row.addComponents(btn);
    }
    return row;
  }

  createButton(label, disabled, randomString) {
    let style = ButtonStyle.Secondary;
    if (["AC", "DC", "⌫"].includes(label)) {
      style = ButtonStyle.Danger;
    } else if (["="].includes(label)) {
      style = ButtonStyle.Success;
    } else if (["(", ")", "^", "%", "÷", "x", "-", "+", "."].includes(label)) {
      style = ButtonStyle.Primary;
    }

    const btn = new ButtonBuilder().setLabel(label).setStyle(style).setDisabled(disabled);
    if (label === ZWS) btn.setCustomId(randomString(20));
    else btn.setCustomId(CalculatorId[label]);

    return btn;
  }

  upDisplayStr(newData) {
    this.stringify = "```\n" + newData + "\n```";
  }
};
