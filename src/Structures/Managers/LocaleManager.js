const fs = require('fs')
const i18next = require('i18next')
const i18nbackend = require('i18next-fs-backend')

module.exports = class LocaleManager {
    constructor(client) {
        this.client = client;

        this.#loadLocales()
    }
    async #loadLocales() {
        try {
            await i18next.use(i18nbackend).init({
                ns: ['commands', 'events', 'general', 'interactions'],
                defaultNS: "commands",
                preload: fs.readdirSync('src/Locales/'),
                fallbackLng: "en-US",
                backend: { loadPath: "src/Locales/{{lng}}/{{ns}}.json" },
                interpolation: {
                    escapeValue: false,
                    useRawValueToEscape: true
                },
                returnEmptyString: false,
                returnObjects: true
            })

            this.client.logger.log('LocaleManager', `Loaded ${i18next.options.preload.length} Locales`)
        // eslint-disable-next-line no-unused-vars
        } catch (err) { 
            this.client.logger.log('LocaleManager', "Failed to load Locales")
        }
    }
}