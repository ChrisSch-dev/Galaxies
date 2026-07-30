'use strict';

const GaiusErrors = require('./ErrorCodes');

const Messages = {
    [GaiusErrors.UnsupportedTableKey]: (enteredKey) => `${enteredKey} is not supported by the "query" function`,
    [GaiusErrors.FetchError]: (err) => `${err}`,
    [GaiusErrors.IncorrectType]: (expected, received) => `Expected ${expected} but received ${received}`,
    [GaiusErrors.MissingArgument]: (missing) => `Missing argument ${missing}`,
    [GaiusErrors.DeferError]: "interaction must be deferred",
    [GaiusErrors.UnexpectedFile]: (fileName, folder) => `File ${fileName || "Unknown"} does not belong in the ${folder} folder`,
    [GaiusErrors.LoaderError]: (msg) => `${msg}`,
    [GaiusErrors.InvalidInput]: (received) => `Received invalid input ${received}`,
    [GaiusErrors.CommandError]: (message, cmdName) => `${message} ${cmdName ? `(Command: ${cmdName})` : ""}`,
    [GaiusErrors.EventError]: (message, eventName) => `${message} ${eventName ? `(Event: ${eventName})` : ""}`
}

module.exports = Messages;