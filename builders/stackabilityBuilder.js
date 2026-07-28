const {
  values: {
    stackabilityOptions: {
      CUMULATIVE,
      NON_CUMULATIVE,
      BEST_DISCOUNT,
      FINAL_DISCOUNT,
      BEST_FINAL_DISCOUNT,
      SINGLE_DISCOUNT,
    },
    stackabilityTypes: { STACKABLE, NON_STACKABLE, FINAL },
  },
} = require("../constants");

const build = (promotionMetadata) => {
  switch (promotionMetadata.PRMACUM) {
    case CUMULATIVE:
      return {
        priority: parseInt(promotionMetadata.PRMPRIOR),
        type: STACKABLE,
        bestDiscount: false,
      };
    case NON_CUMULATIVE:
      return {
        priority: parseInt(promotionMetadata.PRMPRIOR),
        type: NON_STACKABLE,
        bestDiscount: false,
      };
    case BEST_DISCOUNT:
      return {
        priority: parseInt(promotionMetadata.PRMPRIOR),
        type: NON_STACKABLE,
        bestDiscount: true,
      };
    case FINAL_DISCOUNT:
      return {
        priority: parseInt(promotionMetadata.PRMPRIOR),
        type: FINAL,
        bestDiscount: true,
      };
    case BEST_FINAL_DISCOUNT:
      return {
        priority: parseInt(promotionMetadata.PRMPRIOR),
        type: FINAL,
        bestDiscount: true,
      };
    case SINGLE_DISCOUNT:
      return {
        priority: parseInt(promotionMetadata.PRMPRIOR),
        type: NON_STACKABLE,
        bestDiscount: true,
      };
  }
};

module.exports = {
  build,
};
