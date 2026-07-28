const {
  storesParser: { getStoreRules },
} = require("../parsers/conditions");

const build = (conditions) => getStoreRules(conditions);

module.exports = {
  build,
};
