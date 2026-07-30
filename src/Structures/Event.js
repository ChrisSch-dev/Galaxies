/* eslint-disable no-unused-vars */
const { Error, ErrorCodes } = require('@utils/Error')

/**
 * @typedef {Object} Options
 * @property {?string} name
 * @property {'once'|'on'} trigger
 * @property {?boolean} disabled
 * @property {'process'|'client'} type
*/

module.exports = class Event {
    /**
     * Base Event Configuration
     * @param {import('./Client')} client Client
     * @param {Options} options Options
     */
    constructor(client, options) {
        this.client = client;

        this.name = options.name;

        this.trigger = options.trigger;

        this.disabled = options.disabled || false;

        this.type = options.type

        this.validate()
    }
    /**
     * Validate Event Property
     */
    validate() {
        if (!this.name) throw new Error(ErrorCodes.EventError, 'Event name is missing from event file')

        if (!['once', 'on'].includes(this.trigger)) throw new Error(ErrorCodes.EventError, 'An invalid trigger type was entered', this.name)

        if (!['process', 'client'].includes(this.type)) throw new Error(ErrorCodes.EventError, 'An invalid process type was entered', this.name)

        if (typeof this.disabled !== 'boolean') throw new Error(ErrorCodes.EventError, 'An invalid disabled type was entered', this.name);


    }
    /**
     * Callback function to execute the event
     * @param  {...any} args Args
     */
    async callback(...args) {
        throw new Error(ErrorCodes.EventError, "The callback method has not been implemented for this event", this.name)
    }
}
