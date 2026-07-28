const { toISOString } = require("../utilities/dateUtil");
const {
  values: {
    stackabilityOptions,
    priorityLimits: { LOWEST, HIGHEST },
    executionType: { FUTURO },
  },
} = require("../constants");
const { isCombinationPromotion } = require("./discounts/groupDiscountParser");
const { isCombinationDiscountList } = require("./discounts/discountListParser");
const {
  isEnabled,
  ENABLE_SERIAL_CUPONS,
} = require("../utilities/togglesHandler");

const getMetadata = (
  {
    promotion: {
      PRMCODE,
      PRMFDESDE,
      PRMFHASTA,
      PRMNOMB,
      PRMCODUSR,
      PRMESTADO,
      PRMACUM,
      PRMPRIOR,
      PRMREPITE,
      PRMTIPEJEC,
    },
  },
  timezone
) => {
  return {
    PRMCODE,
    PRMFDESDE: toISOString(PRMFDESDE, timezone),
    PRMFHASTA: toISOString(PRMFHASTA, timezone, true),
    PRMNOMB,
    PRMCODUSR,
    PRMESTADO,
    PRMACUM,
    PRMPRIOR,
    PRMREPITE,
    PRMTIPEJEC,
  };
};

const isValidStackability = (metadata) =>
  Object.values(stackabilityOptions).includes(metadata.PRMACUM);

const isValidPriority = (metadata) =>
  parseInt(metadata.PRMPRIOR) >= LOWEST &&
  parseInt(metadata.PRMPRIOR) <= HIGHEST;

const decorateMetadata = (metadata, benefit, conditions) =>
  isCombinationPromotion(benefit.header, benefit.details, conditions) ||
  isCombinationDiscountList(benefit, conditions)
    ? { ...metadata, combinationPromotion: true }
    : { ...metadata, combinationPromotion: false };

const hasForbiddenFutureExecution = (metadata) =>
  metadata.PRMTIPEJEC != null &&
  metadata.PRMTIPEJEC === FUTURO &&
  !isEnabled(ENABLE_SERIAL_CUPONS);

module.exports = {
  getMetadata,
  isValidStackability,
  isValidPriority,
  decorateMetadata,
  hasForbiddenFutureExecution,
};
