const {
  variables: { QUANTITY },
  keys: { PROMOTION_QUANTITY_TO_DISCOUNT },
} = require("../../constants");

const { getEqualsSignRule } = require("../helpers/rulesParser");

const getQuantityToDiscount = ({ details }) => {
  const quantityElement = details.filter(
    (element) => element.CONDVARIAB === QUANTITY
  );
  return quantityElement.length === 1
    ? getEqualsSignRule(
        PROMOTION_QUANTITY_TO_DISCOUNT,
        quantityElement[0].CONDVALOR
      )
    : null;
};

const getActionRules = (benefits) =>
  Promise.resolve(
    [getQuantityToDiscount(benefits)].filter((rule) => rule != null)
  );

module.exports = {
  getActionRules,
};
