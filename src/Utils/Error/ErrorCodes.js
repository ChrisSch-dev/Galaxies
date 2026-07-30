'use strict';

/**
 * @typedef {Object} GaiusErrorCodes
 * 
 * @property {'UnsupportedTableKey'} UnsupportedTableKey
 * @property {'FetchError'} FetchError
 * @property {'IncorrectType'} IncorrectType
 * @property {'MissingArgument'} MissingArgument
 * @property {'DeferError'} DeferError
 * @property {'UnexpectedFile'} UnexpectedFile
 * @property {'LoaderError'} LoaderError
 * @property {'InvalidInput'} InvalidInput
 * @property {'CommandError'} CommandError
 * @property {'EventError'} EventError
 */
const keys = [
    'UnsupportedTableKey',
    'FetchError',
    'IncorrectType',
    'MissingArgument',
    'DeferError',
    'UnexpectedFile',
    'LoaderError',
    'InvalidInput',
    'CommandError',
    'EventError'
];

module.exports = Object.fromEntries(keys.map(key => [key, key]));