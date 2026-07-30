/* eslint-disable no-undef */
module.exports = class EternalLogger {
  constructor(client) {
    this.client = client;
    this.err = this.error;
  }

  /**
   *
   * @param {String} title
   * @param {String} content
   */
  log(title, content) {
    console.log(`[Process ${process.pid}] [${title}] » ${content}`);
  }

  /**
   *
   * @param {any} error
   */
  error(...error) {
    console.error(`[Process ${process.pid}] [Error]  »`, ...error.map(err2 => err2.stack || err2));
  }

  /**
   *
   * @param {String} title
   * @param {String} content
   */
  debug(title, content) {
    console.log(`[Process ${process.pid}] [${title} - Debug] » ${content}`);
  }

  /**
   *
   * @param {String} title
   * @param {String} content
   */
  warn(title, content) {
    console.warn(`[Process ${process.pid}] [${title} - WARN] » ${content}`);

  }
};
