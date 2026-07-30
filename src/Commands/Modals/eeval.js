const Modal = require("../../Structures/Modal");
const {ButtonStyle, ButtonBuilder, ActionRowBuilder, AttachmentBuilder} = require("discord.js");
const getFileContent = require("../../Utils/getFileContent");
const sshValidation = require("../../Utils/sshValidation");
const {inspect} = require('util')
const {Type} = require('../../Utils/deeptype')
const {MessageFlags} = require('discord.js')

module.exports = class extends Modal {
  constructor(...args) {
    super(...args, {
      name: "eeval",
      devOnly: true
    });
  }

  /**
   *
   * @param {import('discord.js').CommandInteraction} interaction
   */
  async run(interaction) {
    await interaction.deferReply({flags: MessageFlags.Ephemeral})

    const fetchReply = await interaction.webhook.fetchMessage()

    const fetchOP = await fetchReply.fetchReference();

    const keyinput = interaction.fields.getTextInputValue("sshkey");

    const isGoodKey = await this.validate(interaction.user.id, keyinput);

    if (!isGoodKey.loginSuccess) return interaction.editReply({
      content: `Authentication failed for Account \`${interaction.user.id}\`\nReason: ${isGoodKey.failedReason}`
    })

    const Yes = new ButtonBuilder().setLabel("Yes").setCustomId("yes").setStyle(ButtonStyle.Success)
    const No = new ButtonBuilder().setLabel("No").setCustomId("no").setStyle(ButtonStyle.Danger)
    const ar = new ActionRowBuilder().addComponents([Yes, No])

    const message = await interaction.editReply({
      embeds: [this.client.managers.embed.embed(interaction).setTitle("Eval Confirmation").setDescription(`Are you sure you want to execute the code that this message is referencing?\nThis eval request will be sent to the \`eval-logs\` channel and will be logged in the console for safety reasons.\n\n${fetchOP.author.id === interaction.user.id ? "" : "**WARNING: The message references is not sent from you. Please exercise caution.**"}`)],
      components: [ar],
      content: ""
    });

    let collector = await message.createMessageComponentCollector();

    collector.on('collect', async btn => {
      await btn.deferUpdate().catch(() => {
      })

      if (btn.customId === 'no') {
        collector.stop("aborted")

        await interaction.editReply({
          embeds: [this.client.managers.embed.embed(interaction).setTitle("Aborted Eval Operation")],
          components: []
        })

        return;
      }

      if (btn.customId === 'yes') {
        collector.stop("yes")

        await this.eval(fetchOP, interaction, fetchReply)
      }
    })
  }

  async eval(fetchOP, interaction) {
    const regex = fetchOP.content.match(/^```(?:\S+\n)?([\s\S]*?)```$/)
    const code = regex ? regex[1] : fetchOP.content;

    if (!code.length) return interaction.editReply({
      embeds: [this.client.managers.embed.embed(interaction).setDescription("The message in question did not contain any plain text content.")]
    })

    let evaled, status;
    const start = process.hrtime();
    const startMS = Date.now();

    try {
      evaled = await eval(code);
      status = 'Successful'
    } catch (err) {
      evaled = err;
      status = `Failed`
    }

    const type = new Type(evaled).is
    const timeMS = Math.round(Date.now() - startMS);
    const end = process.hrtime(start);

    await Promise.all([
      this.client.managers.webhook.sendWebhook(this.client.config.webhook.eval, {
        content: `[Eval History] ${interaction.user.tag} issued \`eval\` command in the server **${interaction.guild.name}**\n[Eval Status] ${status}`,
        files: [new AttachmentBuilder(Buffer.from(code), { name: "eval_input.js" })]
      }),
      this.client.logger.log('Eval Request', `${interaction.user.tag} (U${interaction.user.id}) has executed an eval command in ${interaction.guild.name} (G${interaction.guild.id})`)
    ])

    evaled = this.clean(inspect(evaled, {depth: 0}));
    evaled = this.client.util.strkit.toChunks(evaled, 750);

    const txt = ['First', 'Back', 'Next', 'Last'];
    const rb1 = new ActionRowBuilder();
    for (const x of txt) rb1.addComponents([
      new ButtonBuilder().setCustomId(x).setLabel(x).setStyle(ButtonStyle.Primary)
    ])

    let page = 0;
    let evalEmbed = this.client.managers.embed.embed(interaction)
      .setTitle('Evaluation Result')
      .addFields([
        {
          name: "📥 | Input",
          value: `\`\`\`js\n${code.length > 750 ? code.slice(0, 750) : code}\`\`\``.toString()
        },
        {
          name: "📤 | Output",
          value: `\`\`\`js\n${evaled[0]}\n\`\`\``.toString()
        },
        {
          name: ":mailbox_with_mail: | Type",
          value: `\`\`\`ts\n${type}\n\`\`\``.toString()
        },
        {
          name: "⏰ | Execution Time",
          value: `\`\`\`\nPing: ${timeMS}ms\nTime Taken: ${end[0]}s ${end[1] / 1000000}ms\`\`\``.toString()
        }
      ])

    const main = await interaction.editReply({
      embeds: [evalEmbed],
      components: evaled.length === 1 ? [] : [rb1],
    }).catch(() => {
    })

    const ButtonCollector = await main.createMessageComponentCollector({
      time: 300000
    })

    ButtonCollector.on('collect', async btn => {
      await btn.deferUpdate().catch(() => {
      })

      switch (btn.customId) {
        case "First":
          if (evaled.length === 1 || page === 0) return;
          page = 0;
          break;
        case "Back":
          if (evaled.length === 1) return;
          if (page === 0) {
            page = evaled.length - 1;
          } else {
            page -= 1;
          }
          break;
        case "Next":
          if (evaled.length === 1) return;
          if (page === evaled.length - 1) {
            page = 0;
          } else {
            page += 1;
          }
          break;
        case "Last":
          if (evaled.length === 1 || page === evaled.length - 1) return;
          page = evaled.length - 1;
          break;
      }

      evalEmbed = this.client.managers.embed.embed(interaction)
        .setTitle('Evaluation Result')
        .addFields([
          {
            name: "📥 | Input",
            value: `\`\`\`js\n${code.length > 750 ? code.slice(0, 750) : code}\`\`\``
          },
          {
            name: "📤 | Output",
            value: `\`\`\`js\n${evaled[page]}\n\`\`\``
          },
          {
            name: ":mailbox_with_mail: | Type",
            value: `\`\`\`ts\n${type}\n\`\`\``,
          },
          {
            name: "⏰ | Execution Time",
            value: `\`\`\`\nPing: ${timeMS}ms\nTime Taken: ${end[0]}s ${end[1] / 1000000}ms\`\`\``
          }
        ])

      await interaction.editReply({
        embeds: [evalEmbed],
        components: [rb1]
      }).catch(() => {
      })
    })

    ButtonCollector.on('end', async (collected, reason) => {
      if (reason === 'time') return main.edit({
        components: []
      }).catch(() => {
      })
    })
  }

  async validate(userid, providedKey) {
    // Fetches the SSH Key from the Server Side
    const file = await getFileContent(`${process.cwd()}/../.ssh/authorized_keys`);

    // If the fetch status returns as false (meaning the File was not found) or the file length of authorized_keys is empty
    // then negate the SSH Key Validation System, and allows the user to use the command without restriction.
    if (!file.status || !file.result.length) return {
      loginSuccess: true,
      failedReason: null
    }

    // Separate each individual SSH Key.
    // Already confirmed that "\n" is not a possible pattern in the SSH Key itself.
    const array = file.result.split('\n')

    // Remove the last Element of the Array, as the last item of the Array is always an Empty String.
    array.pop();

    // A Collection for all the good SSH Keys
    const goodSsh = {};

    for (const ssh of array) {
      const validate = sshValidation(ssh);
      validate ? goodSsh[validate.keySig] = validate : null;
    }

    let loginSuccess = false;
    let failedReason = "auth_failed|type_invalid";

    for (const key of Object.keys(goodSsh)) {
      if (!this.client.config.owners.includes(userid)) {
        failedReason = 'auth_failed|type_noto'

        break;
      }

      if (key.split('@')[1] === userid) {
        if (goodSsh[key].keyData === providedKey) {
          loginSuccess = true;
          failedReason = null;
        } else {
          failedReason = 'auth_failed|type_incorrect'
        }
        break;
      }
    }

    return {
      loginSuccess,
      failedReason
    }
  }


  clean(text) {
    if (typeof text === 'string') {
      text = text
        .replace(/`/g, `\`${String.fromCharCode(8203)}`)
        .replace(/@/g, `@${String.fromCharCode(8203)}`)
        .replace(new RegExp(`${process.env.BOT_TOKEN}|${process.env.VOID}|${process.env.DBLTOKEN}|${process.env.RADAR}|${process.env.SENTRY_DSN}|${process.env.REDIS_CLI}|${process.env.POSTGRES_ROOT}|${process.env.POSTGRES_POSTGRES}|${process.env.BROKER_AUTH_KEY}|${process.env.BETA_BOT_TOKEN}|${Buffer.from(this.client.user.id).toString('base64')}`, 'gi'), 'Censored Content');
    }
    return text;
  }
};
