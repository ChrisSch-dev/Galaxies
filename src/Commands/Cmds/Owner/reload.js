const Command = require("@structures/Command");
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "reload",
      description: "Reload the specified command (client-side)",
      category: "Owner",
      devOnly: true,
      usage: ["reloadc <command>"],
      requiredDevTags: ["reload_auth"],
      type: "text",
    });
  }

  async runLegacy({ args, message, t }) {
    const str = args[0];

    if (!str)
      return message.reply({
        embeds: [
          this.client.managers.embed.error.missingArgs(
            this.usage,
            this.commandPrefix,
            t,
          ),
        ],
      });

    const cmdProperty = this.client.commands.get(str);
    if (!cmdProperty && str.toLowerCase() !== "slash")
      return message.reply({
        content: "The given input is not a valid command name.",
      });

    if (str.toLowerCase() === "slash") {
      try {
        await this.client.util.RegisterSlash();
      } catch (err) {
        this.client.logger.error(err.stack ?? err);

        message.reply({
          content: "Something went wrong while reloading the Slash Commands.",
        });

        return;
      }

      message.reply({
        content:
          "Successfully reloaded Slash Commands according to the current Command Files.",
      });

      return;
    }

    try {
      await this.client.cluster.broadcastEval(
        (client, context) => {
          const name = context.name;
          const category = context.category;

          delete require.cache[
            require.resolve(`@root/src/Commands/Cmds/${category}/${name}`)
          ];

          client.commands.delete(name);

          const pull = require(`@root/src/Commands/Cmds/${category}/${name}`);
          const classFile = new pull(client);

          client.commands.set(classFile.name, classFile);
        },
        { context: { name: cmdProperty.name, category: cmdProperty.category } },
      );

      return message.reply({
        content: `Successfully reloaded **${cmdProperty.name}.js** with no errors`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (e) {
      console.log(e.stack);

      return message.reply({
        content: `Something went wrong while reloading this command!\nError: ${e}`,
      });
    }
  }
};
