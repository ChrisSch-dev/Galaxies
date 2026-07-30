const {
  ButtonBuilder,
  ActionRowBuilder,
  AttachmentBuilder,
  EmbedBuilder,
  ButtonStyle,
} = require("discord.js");
const {TwoZeroFourEightColors} = require("@assets/color.json");
const chars = "0123456789abcdefghijklmnopqrstuvwxyz";
const Canvas = require("canvas");
const i18next = require("i18next");

module.exports = class TwoZeroFourEight {
  constructor(options) {
    this.interaction = options.interaction;
    this.gameBoard = [];
    this.mergedPos = [];
    this.length = 4;
    this.score = 0;
    this.t = async (string, args = {}) => {
      const a = await options.interaction.user.fetchProfile();

      const locale = i18next.getFixedT(a?.locales || "en-US");

      return locale(string, args);
    };

    for (let y = 0; y < this.length; y++) {
      for (let x = 0; x < this.length; x++) {
        this.gameBoard[y * this.length + x] = 0;
      }
    }
  }

  placeNewRandomTile() {
    let newPos = {x: 0, y: 0};

    do {
      newPos = {
        x: parseInt(Math.random() * this.length),
        y: parseInt(Math.random() * this.length),
      };
    } while (this.gameBoard[newPos.y * this.length + newPos.x] !== 0);
    this.gameBoard[newPos.y * this.length + newPos.x] =
      Math.random() > 0.8 ? 2 : 1;
  }

  getImage() {
    return new AttachmentBuilder(this.genBoard(this.gameBoard), {
      name: "gameboard.png",
    });
  }

  async startGame() {
    await this.interaction.deferReply();

    this.placeNewRandomTile();
    this.placeNewRandomTile();

    const embed = new EmbedBuilder()
      .setColor(this.interaction.client.config.colors.default)
      .setTitle(await this.t("interactions:2048.embed.title"))
      .setImage("attachment://gameboard.png")
      .addFields([
        {
          name: await this.t("interactions:2048.embed.cs"),
          value: this.score.toString(),
        },
      ])
      .setFooter({
        text: this.interaction.user.tag,
        iconURL: this.interaction.user.avatarURL({
          dynamic: true,
        }),
      });

    const up = new ButtonBuilder()
      .setEmoji({id: "893037706425286686"})
      .setStyle(ButtonStyle.Primary)
      .setCustomId("2048_up");
    const left = new ButtonBuilder()
      .setEmoji({id: "893037840605249567"})
      .setStyle(ButtonStyle.Primary)
      .setCustomId("2048_left");
    const down = new ButtonBuilder()
      .setEmoji({id: "893037706425290822"})
      .setStyle(ButtonStyle.Primary)
      .setCustomId("2048_down");
    const right = new ButtonBuilder()
      .setEmoji({id: "893037706425290823"})
      .setStyle(ButtonStyle.Primary)
      .setCustomId("2048_right");
    const cancel = new ButtonBuilder()
      .setEmoji({id: "843718036522270720"})
      .setStyle(ButtonStyle.Danger)
      .setCustomId("2048_cancel");

    const row = new ActionRowBuilder().addComponents([
      cancel,
      up,
      left,
      down,
      right,
    ]);

    const msg = await this.interaction.editReply({
      embeds: [embed],
      components: [row],
      files: [this.getImage()],
    });

    this.ButtonInteraction(msg);
  }

  /**
   *
   * @param {import('discord.js').Message} msg
   * @constructor
   */
  ButtonInteraction(msg) {
    const collector = msg.createMessageComponentCollector();

    collector.on("collect", async (btn) => {
      await btn.deferUpdate();

      if (btn.user.id !== this.interaction.user.id) return;

      let moved = false;
      this.mergedPos = [];

      const dir = btn.customId.split("_")[1];
      if (dir === "left" || dir === "right") moved = this.shiftHorizontal(dir);
      if (dir === "up" || dir === "down") moved = this.shiftVertical(dir);
      if (dir === "cancel")
        return this.gameOver(
          msg,
          await this.t("interactions:2048.embed.cancelReason.req"),
        );

      if (moved) this.placeNewRandomTile();

      if (this.isBoardFull() && this.possibleMoves() === 0) {
        collector.stop();
        return this.gameOver(
          msg,
          await this.t("interactions:2048.embed.cancelReason.noMoves"),
        );
      } else {
        const edit = new EmbedBuilder()
          .setColor(this.interaction.client.config.colors.default)
          .setTitle(await this.t("interactions:2048.embed.title"))
          .setImage("attachment://gameboard.png")
          .addFields([
            {
              name: await this.t("interactions:2048.embed.cs"),
              value: this.score.toString(),
            },
          ])
          .setFooter({
            text: this.interaction.user.tag,
            iconURL: this.interaction.user.avatarURL({
              dynamic: true,
            }),
          });

        msg.edit({
          embeds: [edit],
          components: msg.components,
          files: [this.getImage()],
          attachments: [],
        });
      }
    });
  }

  /**
   *
   * @param {Message} msg
   * @param {String} reason
   * @returns {Promise<void>}
   */
  async gameOver(msg, reason) {
    const edit = new EmbedBuilder()
      .setColor(this.interaction.client.config.colors.failed)
      .setTitle(await this.t("interactions:2048.embed.title"))
      .setImage("attachment://gameboard.png")
      .setDescription(
        await this.t("interactions:2048.embed.endMessage", {
          reason,
          score: this.score.toString(),
        }),
      )
      .setFooter({
        text: this.interaction.user.tag,
        iconURL: this.interaction.user.avatarURL({
          dynamic: true,
        }),
      });

    msg.edit({
      embeds: [edit],
      components: [],
      files: [this.getImage()],
      attachments: [],
    });
  }

  isBoardFull() {
    for (let y = 0; y < this.length; y++)
      for (let x = 0; x < this.length; x++)
        if (this.gameBoard[y * this.length + x] === 0) return false;
    return true;
  }

  possibleMoves() {
    let numMoves = 0;
    for (let y = 0; y < this.length; y++) {
      for (let x = 0; x < this.length; x++) {
        const posNum = this.gameBoard[y * this.length + x];
        ["down", "left", "right", "up"].forEach((dir) => {
          const newPos = this.move({x, y}, dir);
          if (
            this.isInBlock(newPos) &&
            (this.gameBoard[newPos.y * this.length + newPos.x] === 0 ||
              this.gameBoard[newPos.y * this.length + newPos.x] === posNum)
          )
            numMoves++;
        });
      }
    }
    return numMoves;
  }

  /**
   *
   * @param {String} dir
   * @returns {boolean}
   */
  shiftVertical(dir) {
    let moved = false;
    for (let x = 0; x < this.length; x++) {
      if (dir === "up") {
        for (let y = 1; y < this.length; y++)
          moved = this.shift({x, y}, "up") || moved;
      } else {
        for (let y = this.length - 2; y >= 0; y--)
          moved = this.shift({x, y}, "down") || moved;
      }
    }
    return moved;
  }

  /**
   *
   * @param {String} dir
   * @returns {boolean}
   */
  shiftHorizontal(dir) {
    let moved = false;
    for (let y = 0; y < this.length; y++) {
      if (dir === "left") {
        for (let x = 1; x < this.length; x++)
          moved = this.shift({x, y}, "left") || moved;
      } else {
        for (let x = this.length - 2; x >= 0; x--)
          moved = this.shift({x, y}, "right") || moved;
      }
    }
    return moved;
  }

  /**
   *
   * @param {Object} pos
   * @param {String} dir
   * @returns {boolean}
   */
  shift(pos, dir) {
    let moved = false;
    const movingNum = this.gameBoard[pos.y * this.length + pos.x];

    if (movingNum === 0) {
      return false;
    }

    let moveTo = pos;
    let set = false;
    while (!set) {
      moveTo = this.move(moveTo, dir);
      const moveToNum = this.gameBoard[moveTo.y * this.length + moveTo.x];

      if (
        !this.isInBlock(moveTo) ||
        (moveToNum !== 0 && moveToNum !== movingNum) ||
        !!this.mergedPos.find((p) => p.x === moveTo.x && p.y === moveTo.y)
      ) {
        const moveBack = this.move(moveTo, this.oppDirection(dir));
        if (!(moveBack.x === pos.x && moveBack.y === pos.y)) {
          this.gameBoard[pos.y * this.length + pos.x] = 0;
          this.gameBoard[moveBack.y * this.length + moveBack.x] = movingNum;
          moved = true;
        }
        set = true;
      } else if (moveToNum === movingNum) {
        moved = true;
        this.gameBoard[moveTo.y * this.length + moveTo.x] += 1;
        this.score += Math.floor(
          Math.pow(this.gameBoard[moveTo.y * this.length + moveTo.x], 2),
        );
        this.gameBoard[pos.y * this.length + pos.x] = 0;
        set = true;
        this.mergedPos.push(moveTo);
      }
    }
    return moved;
  }

  /**
   *
   * @param {Object} pos
   * @param {String} dir
   * @returns {{x: number, y}|{x, y: number}|{x, y: *}|{x: *, y}}
   */
  move(pos, dir) {
    switch (dir) {
      case "up":
        return {x: pos.x, y: pos.y - 1};
      case "down":
        return {x: pos.x, y: pos.y + 1};
      case "left":
        return {x: pos.x - 1, y: pos.y};
      case "right":
        return {x: pos.x + 1, y: pos.y};
    }
  }

  /**
   *
   * @param {Object} pos
   * @returns {boolean}
   */
  isInBlock(pos) {
    return (
      pos.x >= 0 && pos.y >= 0 && pos.x < this.length && pos.y < this.length
    );
  }

  /**
   *
   * @param {String} dir
   * @returns {string}
   */
  oppDirection(dir) {
    switch (dir) {
      case "up":
        return "down";
      case "down":
        return "up";
      case "left":
        return "right";
      case "right":
        return "left";
    }
  }

  /**
   *
   * @param {Array} board
   * @returns {Buffer}
   */
  genBoard(board) {
    board = board.map((chip) => (chip === 0 ? 0 : chars.indexOf(chip)));

    const canvas = Canvas.createCanvas(500, 500);
    const ctx = canvas.getContext("2d");

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#c0aca4";
    this.roundReact(ctx, 0, 0, 500, 500, 6);

    for (let i = 0; i < 16; i++) {
      if (board[i] === 0) {
        ctx.fillStyle = "#d0c4b4";
        this.roundReact(
          ctx,
          15 + 121.25 * (i % 4),
          15 + 121.25 * Math.floor(i / 4),
          106.25,
          106.25,
          3,
        );
      } else {
        ctx.fillStyle = `#${TwoZeroFourEightColors[Math.min(board[i] - 1, 14)]}`;
        this.roundReact(
          ctx,
          15 + 121.25 * (i % 4),
          15 + 121.25 * Math.floor(i / 4),
          106.25,
          106.25,
          3,
        );

        const tile = 2 ** board[i];
        const fontSize = this.getFontSize(tile);
        const fontColor = tile < 8 ? "#776e65" : "#f9f6f2";

        ctx.font = `${fontSize}px 'Clear-Sans'`;
        ctx.fillStyle = fontColor;
        ctx.fillText(
          tile,
          68.125 + 121.25 * (i % 4),
          68.125 + 121.25 * Math.floor(i / 4),
        );
      }
    }

    return canvas.toBuffer();
  }

  /**
   *
   * @param {Number} tile
   * @returns {number}
   */
  getFontSize(tile) {
    return tile < 128
      ? 55
      : tile < 1024
        ? 45
        : tile < 16384
          ? 35
          : tile < 32768
            ? 30
            : 25;
  }

  roundReact(ctx, x, y, w, h, r) {
    if (w < 2 * r) {
      r = w / 2;
    }
    if (h < 2 * r) {
      r = h / 2;
    }

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();

    return ctx.fill();
  }
};
