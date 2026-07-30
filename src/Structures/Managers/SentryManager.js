/* eslint-disable no-undef */
const Sentry = require('@sentry/node');

/**
 * Use the latest v7 version of @sentry/node
 * Do not migrate to v8. The following code has not been updated to support v8 of @sentry/node.
 * 
 * - lead dev, chrissch
 */
module.exports = class SentryManager {
    constructor() {
        Sentry.init({
            dsn: process.env.SENTRY_DSN,
            tracesSampleRate: 1.0,
        });
    }

  /**
   *
   * @param {String|Number} op
   * @param {String} name
   * @param {Error|TypeError|ReferenceError|any} error
   * @returns {Promise<boolean>}
   */
    async errTransaction(op, name, error) {
        try {
            const transcation = await Sentry.startTransaction({ op, name });
            await Sentry.captureException(error);
    
            await transcation.finish();

            return true;
        } catch (err) {
            console.log(err)

            return false;
        }
    }

  /**
   *
   * @param {String} name
   * @param {String} msg
   * @returns {Promise<boolean>}
   */
    async infoTransaction(name, msg) {
        try {
            const trascation = await Sentry.startTransaction({ op: 'info', name });
            await Sentry.captureMessage(msg);
            
            await trascation.finish();    
        } catch (err) {
            console.log(err)

            return false;
        }
    }
}