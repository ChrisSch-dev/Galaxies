const ErrorCodes = require('./ErrorCodes')
const Messages = require('./Message')

function makeGalaxiesError(Base) {
    return class GalaxiesError extends Base {
        constructor(code, ...args) {
            super(message(code, args));
            this.code = code;
            Error.captureStackTrace?.(this, GalaxiesError)
        }
        get name() {
            return  `${super.name} [${this.code}]`
        }
    }
}

function message(code, args) {
    if (!(code in ErrorCodes)) throw new Error("Error code must be a valid GalaxiesError");
    const msg = Messages[code];
    if (!msg) throw new Error(`No messages assoicated with error code: ${code}`)

    if (typeof msg === 'function') return msg(...args);
    if (!args?.length) return msg;
    args.unshift(msg);
    return String(...args);
}

module.exports = {
    Error: makeGalaxiesError(Error),
    TypeError: makeGalaxiesError(TypeError),
    RangeError: makeGalaxiesError(RangeError)
}