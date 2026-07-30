const {
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
} = require("discord.js");
const squares = ["🟨", "🟥", "🟦", "🟪", "🟩"];
const events = require("events");
const i18next = require("i18next");

module.exports = class extends events {
  constructor(options = {}) {
    super();
    this.interaction = options.interaction;
    this.client = options.client;
    this.length = 13;
    this.gameBoard = [];
    this.maxTurns = 0;
    this.turns = 0;
    this.t = async (string, args = {}) => {
      const a = await options.interaction.user.fetchProfile();

      const locale = i18next.getFixedT(a?.locales || "en-US");

      return locale(string, args);
    };

    for (let y = 0; y < this.length; y++) {
      for (let x = 0; x < this.length; x++) {
        this.gameBoard[y * this.length + x] =
          squares[Math.floor(Math.random() * squares.length)];
      }
    }
  }

  getBoardContext() {
    let board = "";
    for (let y = 0; y < this.length; y++) {
      for (let x = 0; x < this.length; x++) {
        board += this.gameBoard[y * this.length + x];
      }
      board += "\n";
    }
    return board;
  }

  async startGame() {
    await this.interaction.deferReply();

    this.maxTurns = Math.floor((25 * (this.length * 2)) / 26);

    const embed = new EmbedBuilder()
      .setColor(this.client.config.colors.default)
      .setTitle(await this.t("interactions:flood.title"))
      .setDescription(this.getBoardContext())
      .addFields([
        {
          name: await this.t("interactions:flood.field"),
          value: `${this.turns}/${this.maxTurns}`,
        },
      ]);

    const btn1 = new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setEmoji("🟨")
      .setCustomId("flood_0");
    const btn2 = new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setEmoji("🟥")
      .setCustomId("flood_1");
    const btn3 = new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setEmoji("🟦")
      .setCustomId("flood_2");
    const btn4 = new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setEmoji("🟪")
      .setCustomId("flood_3");
    const btn5 = new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setEmoji("🟩")
      .setCustomId("flood_4");
    const row = new ActionRowBuilder().addComponents([
      btn1,
      btn2,
      btn3,
      btn4,
      btn5,
    ]);

    const msg = await this.interaction.editReply({
      embeds: [embed],
      components: [row],
    });
    const collector = msg.createMessageComponentCollector({ idle: 60000 });

    collector.on("collect", async (btn) => {
      await btn.deferUpdate().catch(() => {});

      if (btn.user.id !== this.interaction.user.id) return;

      const update = await this.updateGame(
        squares[btn.customId.split("_")[1]],
        msg,
      );
      if (!update && update !== false) return collector.stop();
      if (update === false) return;

      const embed = new EmbedBuilder()
        .setColor(this.client.config.colors.default)
        .setTitle(await this.t("interactions:flood.title"))
        .setDescription(this.getBoardContext())
        .addFields([
          {
            name: await this.t("interactions:flood.field"),
            value: `${this.turns}/${this.maxTurns}`,
          },
        ]);

      return msg.edit({ embeds: [embed], components: [row] });
    });

    collector.on("end", (_, reason) => {
      if (reason === "idle") return this.gameOver(msg, false);
    });
  }

  async gameOver(msg, result) {
    const Game = {
      player: this.interaction.user,
      turns: this.turns,
      maxTurns: this.maxTurns,
    };
    const gameOver = await (result
      ? this.t("interactions:flood.win")
      : this.t("interactions:flood.lose"));
    this.emit("gameOver", result ? "win" : "lose", Game);

    const embed = new EmbedBuilder()
      .setColor(this.client.config.colors.default)
      .setTitle(await this.t("interactions:flood.title"))
      .setDescription(this.getBoardContext())
      .addFields([
        {
          name: await this.t("interactions:flood.go"),
          value: `${await this.t("interactions:flood.field", { amount: this.turns.toString() })}\n${gameOver}`,
        },
      ]);

    return msg.edit({ embeds: [embed], components: [] }).catch(() => {});
  }

  updateGame(selected, msg) {
    if (selected === this.gameBoard[0]) return false;
    const firstBlock = this.gameBoard[0];
    const queue = [{ x: 0, y: 0 }];
    const visited = [];
    this.turns += 1;

    while (queue.length > 0) {
      const block = queue.shift();
      if (!block || visited.some((v) => v.x === block.x && v.y === block.y))
        continue;
      const index = block.y * this.length + block.x;

      visited.push(block);
      if (this.gameBoard[index] === firstBlock) {
        this.gameBoard[index] = selected;

        const up = { x: block.x, y: block.y - 1 };
        if (!visited.some((v) => v.x === up.x && v.y === up.y) && up.y >= 0)
          queue.push(up);

        const down = { x: block.x, y: block.y + 1 };
        if (
          !visited.some((v) => v.x === down.x && v.y === down.y) &&
          down.y < this.length
        )
          queue.push(down);

        const left = { x: block.x - 1, y: block.y };
        if (
          !visited.some((v) => v.x === left.x && v.y === left.y) &&
          left.x >= 0
        )
          queue.push(left);

        const right = { x: block.x + 1, y: block.y };
        if (
          !visited.some((v) => v.x === right.x && v.y === right.y) &&
          right.x < this.length
        )
          queue.push(right);
      }
    }

    let gameOver = true;
    for (let y = 0; y < this.length; y++) {
      for (let x = 0; x < this.length; x++) {
        if (this.gameBoard[y * this.length + x] !== selected) gameOver = false;
      }
    }

    if (this.turns >= this.maxTurns && !gameOver)
      return this.gameOver(msg, false);
    if (gameOver) return this.gameOver(msg, true);
    return true;
  }
};
