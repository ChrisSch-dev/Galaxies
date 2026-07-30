/* eslint-disable no-unused-vars */
const {
  ButtonBuilder,
  ActionRowBuilder,
  EmbedBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");
const row1 = ["1", "2", "3", "4", "5"];
const row2 = ["6", "7"];
const i18next = require("i18next");

module.exports = class Connect4 {
  /**
   *
   * @param {import('../../../Structures/Client')} client
   * @param {import('discord.js').CommandInteraction} interaction
   * @param {import('discord.js').User} target
   */
  constructor(client, interaction, target) {
    this.client = client;
    this.interaction = interaction;
    this.target = target;
    this.player1Turn = true;
    this.t = async (user, string, args = {}) => {
      const a = await user.fetchProfile();

      const locale = i18next.getFixedT(a?.locales || "en-US");

      return !string ? locale : locale(string, args);
    };

    this.gameBoard = [];

    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 7; x++) {
        this.gameBoard[y * 7 + x] = "⚪";
      }
    }
  }

  getBoardContext() {
    let board = "";
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 7; x++) {
        board += this.gameBoard[y * 7 + x];
      }
      board += "\n";
    }
    board += "1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣";
    return board;
  }

  approve() {
    // eslint-disable-next-line no-async-promise-executor
    return new Promise(async (resolve) => {
      const challenger = this.interaction.user;
      const opponent = this.target;

      if (opponent.id === challenger.id)
        return this.interaction.reply({
          embeds: [
            this.interaction.client.managers.embed.error.cmdError(
              await this.t(this.interaction.user, "general:cannotBeAuth"),
              await this.t(this.interaction.user),
            ),
          ],
        });
      if (opponent.bot)
        return this.interaction.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              await this.t(this.interaction.user, "interactions:connect4.bots"),
              await this.t(this.interaction.user),
            ),
          ],
        });

      const sure = new ButtonBuilder()
        .setStyle(ButtonStyle.Success)
        .setLabel(
          await this.t(this.interaction.user, "interactions:connect4.join"),
        )
        .setCustomId("sure");
      const nah = new ButtonBuilder()
        .setStyle(ButtonStyle.Danger)
        .setLabel(
          await this.t(this.interaction.user, "interactions:connect4.nthx"),
        )
        .setCustomId("nah");
      const row = new ActionRowBuilder().addComponents([sure, nah]);

      const embed = new EmbedBuilder()
        .setDescription(
          await this.t(opponent, "interactions:connect4.invitation", {
            challenger: challenger.tag,
          }),
        )
        .setColor(this.client.config.colors.green)
        .setTitle(await this.t(opponent, "interactions:connect4.req"))
        .setFooter({
          text: this.client.user.tag,
          iconURL: this.client.user.avatarURL(),
        })
        .setTimestamp();

      const message = await this.interaction.reply({
        content: `${this.target.toString()}`,
        embeds: [embed],
        components: [row],
      });

      const Collector = message.createMessageComponentCollector({
        time: 60000,
      });

      Collector.on("collect", async (btn) => {
        if (btn.user.id !== this.target.id)
          return btn.reply({
            content: await this.t(btn.user, "interactions:connect4.notBelong"),
            flags: MessageFlags.Ephemeral,
          });

        await btn.deferUpdate();
        Collector.stop(btn.customId);
      });

      Collector.on("end", async (_, reason) => {
        let desc = "";

        if (reason === "time") {
          desc = await this.t(this.interaction.user, "general:timeout");
        } else if (reason === "nah") {
          desc = await this.t(
            this.interaction.user,
            "interactions:connect4.decline",
          );
        } else if (reason === "sure") return resolve(message);

        resolve(false);
        await message.edit({
          content: null,
          embeds: [embed.setDescription(desc).setColor("ff0000")],
          components: [],
        });
      });
    });
  }

  async startGame() {
    const approve = await this.approve();
    if (approve) this.Connect4Game(approve);
  }

  async Connect4Game(message) {
    const embed = new EmbedBuilder()
      .setTitle(
        await this.t(
          this.interaction.user,
          "interactions:connect4.battleEmbed.title",
        ),
      )
      .setDescription(this.getBoardContext())
      .addFields({
        name: await this.t(
          this.interaction.user,
          "interactions:connect4.battleEmbed.gs",
        ),
        value: `${await this.getTurnMessage()}`,
      })
      .setFooter({
        text: `${this.interaction.user.tag} vs ${this.target.tag}`,
        iconURL: this.interaction.guild.iconURL({
          dynamic: true,
        }),
      })
      .setColor(this.client.config.colors.default);

    const btnRow = new ActionRowBuilder().addComponents(
      row1.map((str) =>
        new ButtonBuilder()
          .setCustomId(`connect4_${str}`)
          .setLabel(str)
          .setStyle(ButtonStyle.Success),
      ),
    );
    const btnRow2 = new ActionRowBuilder().addComponents(
      row2.map((str) =>
        new ButtonBuilder()
          .setCustomId(`connect4_${str}`)
          .setLabel(str)
          .setStyle(ButtonStyle.Success),
      ),
    );

    message = await message.edit({
      content: null,
      embeds: [embed],
      components: [btnRow, btnRow2],
    });
    return this.handleButtons(message);
  }

  handleButtons(msg) {
    const collector = msg.createMessageComponentCollector();

    collector.on("collect", async (btn) => {
      if (
        btn.user.id !== this.interaction.user.id &&
        btn.user.id !== this.target.id
      )
        return btn.reply({
          content: await this.t(btn.user, "interactions:connect4.notBelong"),
          flags: MessageFlags.Ephemeral,
        });

      if (
        btn.user.id !==
        (this.player1Turn ? this.interaction.user : this.target).id
      )
        return btn.reply({
          content: await this.t(btn.user, "interactions:connect4.notTurn"),
          flags: MessageFlags.Ephemeral,
        });
      await btn.deferUpdate();
      const column = parseInt(btn.customId.split("_")[1]) - 1;
      const block = { x: -1, y: -1 };

      for (let y = 6 - 1; y >= 0; y--) {
        const chip = this.gameBoard[column + y * 7];
        if (chip === "⚪") {
          this.gameBoard[column + y * 7] = this.getPlayerEmoji();
          block.x = column;
          block.y = y;
          break;
        }
      }

      if (block.y === 0) {
        const components = msg.components[column > 4 ? 1 : 0].components;
        if (column > 4)
          components[column % 5] = ButtonBuilder.from(
            components[column % 5],
          ).setDisabled(true);
        else
          components[column] = ButtonBuilder.from(
            components[column],
          ).setDisabled(true);
      }

      if (this.foundCheck(block.x, block.y) || this.isBoardFull())
        return collector.stop();
      this.player1Turn = !this.player1Turn;

      const embed = new EmbedBuilder()
        .setTitle(
          await this.t(btn.user, "interactions:connect4.battleEmbed.title"),
        )
        .setDescription(this.getBoardContext())
        .addFields({
          name: await this.t(btn.user, "interactions:connect4.battleEmbed.gs"),
          value: `${await this.getTurnMessage()}`,
        })
        .setFooter({
          text: `${this.interaction.user.tag} vs ${this.target.tag}`,
          iconURL: this.interaction.guild.iconURL({
            dynamic: true,
          }),
        })
        .setColor(this.client.config.colors.default);

      return await msg.edit({ embeds: [embed], components: msg.components });
    });

    collector.on("end", (_, reason) => {
      return this.gameOver(msg, this.isBoardFull() ? "Tie" : "Win");
    });
  }

  async gameOver(msg, result) {
    const Connect4Game = {
      player: this.interaction.user,
      opponent: this.target,
    };
    if (result === "win")
      Connect4Game.winner = this.player1Turn
        ? this.interaction.user.id
        : this.target.id;

    const embed = new EmbedBuilder()
      .setTitle(
        await this.t(
          this.interaction.user,
          "interactions:connect4.battleEmbed.title",
        ),
      )
      .setDescription(this.getBoardContext())
      .addFields({
        name: await this.t(
          this.interaction.user,
          "interactions:connect4.battleEmbed.gs",
        ),
        value: `${await this.getTurnMessage(result)}`,
      })
      .setFooter({
        text: `${this.interaction.user.tag} vs ${this.target.tag}`,
        iconURL: this.interaction.guild.iconURL({
          dynamic: true,
        }),
      })
      .setColor(this.client.config.colors.default);

    return await msg
      .edit({ embeds: [embed], components: [] })
      .catch(console.error);
  }

  getPlayerEmoji() {
    return this.player1Turn ? "🔴" : "🟡";
  }

  async getTurnMessage(msg) {
    let action;

    if (msg === "Tie") {
      action = await this.t(this.interaction.user, "interactions:connect4.tie");
    } else if (msg === "Win") {
      action = await this.t(this.interaction.user, "interactions:connect4.win", {
        playerEmoji: this.getPlayerEmoji(),
        player: this.player1Turn ? this.interaction.user.tag : this.target.tag,
      });
    } else {
      action = await this.t(
        this.interaction.user,
        "interactions:connect4.turn",
        {
          playerEmoji: this.getPlayerEmoji(),
          player: this.player1Turn
            ? this.interaction.user.tag
            : this.target.tag,
        },
      );
    }

    return action;
  }

  isBoardFull() {
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 7; x++) {
        if (this.gameBoard[y * 7 + x] === "⚪") return false;
      }
    }
    return true;
  }

  foundCheck(blockX, blockY) {
    const chip = this.getPlayerEmoji();
    const board = this.gameBoard;

    for (let i = Math.max(0, blockX - 3); i <= blockX; i++) {
      const adj = i + blockY * 7;
      if (i + 3 < 7) {
        if (
          board[adj] === chip &&
          board[adj + 1] === chip &&
          board[adj + 2] === chip &&
          board[adj + 3] === chip
        )
          return true;
      }
    }

    // Vertical Check
    for (let i = Math.max(0, blockY - 3); i <= blockY; i++) {
      const adj = blockX + i * 7;
      if (i + 3 < 6) {
        if (
          board[adj] === chip &&
          board[adj + 7] === chip &&
          board[adj + 2 * 7] === chip &&
          board[adj + 3 * 7] === chip
        )
          return true;
      }
    }

    // Ascending Check
    for (let i = -3; i <= 0; i++) {
      const block = { x: blockX + i, y: blockY + i };
      const adj = block.x + block.y * 7;
      if (block.x + 3 < 7 && block.y + 3 < 6) {
        if (
          board[adj] === chip &&
          board[adj + 7 + 1] === chip &&
          board[adj + 2 * 7 + 2] === chip &&
          board[adj + 3 * 7 + 3] === chip
        )
          return true;
      }
    }

    // Descending Check
    for (let i = -3; i <= 0; i++) {
      const block = { x: blockX + i, y: blockY - i };
      const adj = block.x + block.y * 7;
      if (block.x + 3 < 7 && block.y - 3 >= 0 && block.x >= 0) {
        if (
          board[adj] === chip &&
          board[adj - 7 + 1] === chip &&
          board[adj - 2 * 7 + 2] === chip &&
          board[adj - 3 * 7 + 3] === chip
        )
          return true;
      }
    }
    return false;
  }
};
