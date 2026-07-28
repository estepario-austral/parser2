const { getEqualsSignRule } = require("../helpers/rulesParser");
const {
  BXGYDiscountParser: { isThisDiscount: isBXGYDiscount },
  groupDiscountParser: { isCombinationPromotion: isComboDiscount },
  discountListParser: { isCombinationDiscountList: isComboDiscountList },
} = require("../discounts");
const {
  variables: { QUANTITY, SKU, STYLE_ID },
  headers: {
    CHEAPER_ITEM_HEADER,
    ITEM_EXISTS_HEADER,
    FOR_EVERY_ITEM_HEADER,
    CHEAPER_ITEM_WITH_DESC_HEADER,
    RANGE_AMOUNT_QUANTITY_HEADER,
  },
  keys: { PROMOTION_ITEM_QUANTITY_TO_BUY },
  operators: { EQUALS_SIGN, IN },
} = require("../../constants");
const {
  getQuantityDifferenceForAllRepeatedHierarchies,
  getFixedValue,
} = require("../helpers/promotionTreeOperators");
const { numberToString } = require("../../utilities/stringUtil");

const getNotRepeatedQuatitiesForBenefits = ({ details }, repeatedQuantities) =>
  details
    .map((detail) =>
      detail.CONDVARIAB === QUANTITY &&
      !repeatedQuantities
        .map(({ benefitRegistry }) => benefitRegistry)
        .includes(detail.REGCORR)
        ? detail.CONDVALOR
        : null
    )
    .filter((response) => response != null);

const getNotRepeatedQuatitiesForConditions = (
  conditions,
  repeatedQuantities
) => {
  return [
    ...new Set(
      conditions.reduce(
        (result, { details }) => [
          ...result,
          ...details
            .map((detail) => {
              return detail.CONDVARIAB === QUANTITY &&
                !repeatedQuantities
                  .map(({ conditionRegistry }) => conditionRegistry)
                  .includes(detail.REGCORR)
                ? detail.CONDVALOR
                : null;
            })
            .filter((response) => response != null),
        ],
        []
      )
    ),
  ];
};

const getQuantityRules = (quantities) =>
  quantities.map((quantity) =>
    quantity > 0
      ? getEqualsSignRule(
          PROMOTION_ITEM_QUANTITY_TO_BUY,
          numberToString(quantity)
        )
      : null
  );

const getRulesForBXGY = (benefits, conditions) => {
  conditions = conditions.filter(
    ({ header }) => header.ACCCODE != RANGE_AMOUNT_QUANTITY_HEADER
  );
  const repeatedQuantities = getQuantityDifferenceForAllRepeatedHierarchies(
    benefits,
    conditions
  );

  const notRepeatedBenefitQuantities = getNotRepeatedQuatitiesForBenefits(
    benefits,
    repeatedQuantities
  );
  const notRepeatedConditionsQuantities = getNotRepeatedQuatitiesForConditions(
    conditions,
    repeatedQuantities
  );

  return repeatedQuantities.length > 0
    ? [
        ...getQuantityRules(repeatedQuantities.map(({ quantity }) => quantity)),
        ...getQuantityRules(notRepeatedBenefitQuantities),
        ...getQuantityRules(notRepeatedConditionsQuantities),
      ]
    : getQuantityRules([
        getFixedValue(notRepeatedConditionsQuantities[0]) -
          getFixedValue(notRepeatedBenefitQuantities[0]),
      ]).filter((quantities) => quantities);
};

const getRuleByQuantity = (detailQtyElement) =>
  detailQtyElement.length === 1
    ? getEqualsSignRule(
        PROMOTION_ITEM_QUANTITY_TO_BUY,
        numberToString(detailQtyElement[0].CONDVALOR)
      )
    : [];

const existsAnySKUValue = ({ details }, conditionVariable) =>
  details.find(
    (detail) =>
      (detail.CONDVARIAB === SKU || detail.CONDVARIAB === STYLE_ID) &&
      (!conditionVariable || detail.CONDVALOR === conditionVariable)
  );

const getConditionRulesForSKU = (benefits, details) => {
  const detailSkuElement = details.filter(
    (detail) =>
      (detail.CONDVARIAB === SKU || detail.CONDVARIAB == STYLE_ID) &&
      (detail.CONDOPER === EQUALS_SIGN || detail.CONDOPER === IN)
  );
  return detailSkuElement.length === 1 &&
    !existsAnySKUValue(benefits, detailSkuElement[0].CONDVALOR)
    ? [
        benefits.header.ACCCODE !== CHEAPER_ITEM_HEADER &&
        benefits.header.ACCCODE !== CHEAPER_ITEM_WITH_DESC_HEADER
          ? getRuleByQuantity(
              details.filter(
                (detail) =>
                  detail.CONDVARIAB === QUANTITY &&
                  detail.REGCORR === detailSkuElement[0].REGCORR
              )
            )
          : null,
      ].filter((rule) => rule != null)
    : [];
};

const getConditionRules = (benefit, conditions) => {
  if (
    isComboDiscountList(benefit, conditions) ||
    isComboDiscount(benefit.header, benefit.details, conditions)
  ) {
    return [];
  } else if (isBXGYDiscount(benefit, conditions)) {
    return Promise.resolve(
      getRulesForBXGY(benefit, conditions).filter(
        (response) => response != null
      )
    );
  } else {
    return Promise.resolve(
      conditions
        .reduce(
          (ruleSet, { header, details }) =>
            header.ACCCODE === ITEM_EXISTS_HEADER ||
            header.ACCCODE === FOR_EVERY_ITEM_HEADER
              ? [...ruleSet, ...getConditionRulesForSKU(benefit, details)]
              : [...ruleSet],
          []
        )
        .reduce(
          (result, rules) =>
            Array.isArray(rules) ? [...result, ...rules] : [...result, rules],
          []
        )
    );
  }
};

module.exports = {
  getConditionRules,
};
