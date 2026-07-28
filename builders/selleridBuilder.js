const {
  values: {
    sellerValues: { SELLERID },
  },
  keys: { SELLER_ID_KEY },
} = require("../constants");
const { getRuleForAnyOf } = require("../parsers/helpers/rulesParser");
const build = () =>
  getRuleForAnyOf(SELLER_ID_KEY, SELLERID != null ? [SELLERID] : []);

module.exports = {
  build,
};
