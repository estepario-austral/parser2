const {
  values: {
    prorationValues: { PRORATE_OVER_PROMOTED_ITEMS },
  },
} = require("../constants");

const build = () => {
  return {
    value: PRORATE_OVER_PROMOTED_ITEMS,
  };
};

module.exports = {
  build,
};
