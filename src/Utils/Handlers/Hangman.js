const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const words = require("@assets/words.json");
const Events = require("events");
const i18next = require("i18next");

module.exports = class Hangman extends Events {
  /**
   *
   * @param {import('../../../Structures/Client')} client
   * @param {import('discord.js').CommandInteraction} interaction
   */
  constructor(client, interaction) {
    super();
    this.client = client;
    this.interaction = interaction;

    this.buttonPage = 0;
    this.guessed = [];
    this.damage = 0;

    this.word = words[Math.floor(Math.random() * words.length)];
    this.playerId = interaction.user.id;
    this.hangman = {
      hat: "🎩",
      head: "😟",
      shirt: "👕",
      pants: "🩳",
      boots: "👞👞",
    };

    this.t = async (string, args = {}) => {
      const a = await interaction.user.fetchProfile();

      const locale = i18next.getFixedT(a?.locales || "en-US");

      return locale(string, args);
    };
  }

  getBoardContent() {
    let board = "```\n|‾‾‾‾‾‾| \n|      ";
    board += (this.damage > 0 ? this.hangman.hat : " ") + " \n|      ";
    board += (this.damage > 1 ? this.hangman.head : " ") + " \n|      ";
    board += (this.damage > 2 ? this.hangman.shirt : " ") + " \n|      ";
    board += (this.damage > 3 ? this.hangman.pants : " ") + " \n|     ";
    board += (this.damage > 4 ? this.hangman.boots : " ") + " \n|     ";
    board += "\n|__________                      ```";
    return board;
  }

  async sendMessage(content) {
    return await this.interaction.editReply(content);
  }

  async startGame() {
    await this.interaction.deferReply().catch(() => {});

    const embed = new EmbedBuilder()
      .setColor(this.client.config.colors.default)
      .setDescription(this.getBoardContent())
      .addFields({
        name: await this.t("interactions:hangman.word", {
          length: String(this.word.length),
        }),
        value: this.getWordEmojis(),
      });

    const msg = await this.sendMessage({
      embeds: [embed],
      components: this.getComponents(),
    });

    await this.client.managers.webhook.sendWebhook(
      this.client.config.webhook.eval,
      {
        embeds: [
          this.client.managers.embed
            .custom()
            .setDescription(`[Hangman Answer] ${this.word}`),
        ],
      },
    );

    await this.handleButton(msg);
  }

  handleButton(msg) {
    const collector = msg.createMessageComponentCollector();

    collector.on("collect", async (btn) => {
      await btn.deferUpdate().catch(() => {});
      if (btn.user.id !== this.playerId) return;

      const guess = btn.customId.split("_")[1];
      if (guess === "stop") return collector.stop();
      if (guess === 0 || guess === 1)
        return msg.edit({ components: this.getComponents(parseInt(guess)) });
      if (this.guessed.includes(guess)) return;
      this.guessed.push(guess);

      if (!this.word.toUpperCase().includes(guess)) this.damage += 1;
      if (this.damage > 4 || this.foundWord()) return collector.stop();

      const embed = new EmbedBuilder()
        .setColor(this.client.config.colors.default)
        .setDescription(this.getBoardContent())
        .addFields([
          {
            name: await this.t("interactions:hangman.lettGuess"),
            value: "`" + this.guessed.join(", ") + "`",
          },
          {
            name: await this.t("interactions:hangman.word", {
              length: String(this.word.length),
            }),
            value: this.getWordEmojis(),
          },
        ]);

      return msg.edit({ embeds: [embed], components: this.getComponents() });
    });

    collector.on("end", async (_, reason) => {
      if (reason === "idle" || reason === "user") {
        return await this.gameOver(msg, this.foundWord());
      }
    });
  }

  async gameOver(msg, result) {
    const HangmanGame = {
      player: this.interaction.user,
      word: this.word,
      damage: this.damage,
      guessed: this.guessed,
    };
    this.emit("gameOver", { result: result ? "win" : "lose", ...HangmanGame });

    const embed = new EmbedBuilder()
      .setColor(this.client.config.colors.default)
      .setDescription(this.getBoardContent());

    if (this.guessed.length)
      embed.addFields([
        {
          name: await this.t("interactions:hangman.lettGuess"),
          value: "`" + this.guessed.join(", ") + "`",
        },
        {
          name: await this.t("interactions:hangman.go"),
          value: result
            ? await this.t("interactions:hangman.won")
            : await this.t("interactions:hangman.lose"),
        },
      ]);

    return msg.edit({ embeds: [embed], components: [] });
  }

  getComponents(page) {
    const components = [];
    if (page === 0 || page === 1) this.buttonPage = page;
    const letters = this._getAlphaEmoji(this.buttonPage ?? 0);
    const pageID = "hangman_" + (this.buttonPage ? 0 : 1);

    for (let y = 0; y < 3; y++) {
      const row = new ActionRowBuilder();
      for (let x = 0; x < 4; x++) {
        const letter = letters[y * 4 + x];

        const btn = new ButtonBuilder()
          .setStyle(ButtonStyle.Primary)
          .setLabel(letter)
          .setCustomId(`hangman_${letter}`)
          .setDisabled(this.guessed.includes(letter));
        row.addComponents(btn);
      }
      components.push(row);
    }

    const row4 = new ActionRowBuilder();
    const stop = new ButtonBuilder()
      .setStyle(ButtonStyle.Danger)
      .setLabel("Stop")
      .setCustomId("hangman_stop");
    const pageBtn = new ButtonBuilder()
      .setStyle(ButtonStyle.Success)
      .setEmoji(this.buttonPage ? "⬅️" : "➡️")
      .setCustomId(pageID);
    const letterY = new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setLabel("Y")
      .setCustomId("hangman_Y");
    const letterZ = new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setLabel("Z")
      .setCustomId("hangman_Z");

    if (this.guessed.includes("Y")) letterY.setDisabled(true);
    if (this.guessed.includes("Z")) letterZ.setDisabled(true);

    row4.addComponents(pageBtn, stop);
    if (this.buttonPage) row4.addComponents(letterY, letterZ);
    components.push(row4);
    return components;
  }

  foundWord() {
    return this.word
      .toUpperCase()
      .replace(/ /g, "")
      .split("")
      .every((l) => this.guessed.includes(l));
  }

  getWordEmojis() {
    return this.word
      .toUpperCase()
      .split("")
      .map((l) =>
        this.guessed.includes(l)
          ? this._getAlphaEmoji(l)
          : l === " "
            ? "⬜"
            : "🔵",
      )
      .join(" ");
  }

  _getAlphaEmoji(letter) {
    const letters = {
      A: "🇦",
      B: "🇧",
      C: "🇨",
      D: "🇩",
      E: "🇪",
      F: "🇫",
      G: "🇬",
      H: "🇭",
      I: "🇮",
      J: "🇯",
      K: "🇰",
      L: "🇱",
      M: "🇲",
      N: "🇳",
      O: "🇴",
      P: "🇵",
      Q: "🇶",
      R: "🇷",
      S: "🇸",
      T: "🇹",
      U: "🇺",
      V: "🇻",
      W: "🇼",
      X: "🇽",
      Y: "🇾",
      Z: "🇿",
    };

    if (letter === 0) return Object.keys(letters).slice(0, 12);
    if (letter === 1) return Object.keys(letters).slice(12, 24);
    return letters[letter];
  }
};
