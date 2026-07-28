const {
  headers: { RANGE_AMOUNT_QUANTITY_HEADER },
  variables: { QUANTITY },
  keys: {
    CATALOG_VARIANT_ID,
    CATALOG_CATEGORY_ID,
    CATALOG_BRAND_ID,
    CATALOG_SEASON_NAME,
    CATALOG_PRODUCT_TYPE,
    PROMOTION_ITEM_QUANTITY_TO_BUY,
  },
  operators: { EQUALS_SIGN, IN },
} = require("../../constants");
const { numberToString } = require("../../utilities/stringUtil");
const {
  getEqualToRule,
  getRule,
  getRuleForAnyOf,
} = require("../helpers/rulesParser");
const {
  isCategoryVariable,
  isSKUVariable,
  isBrandVariable,
  isSeasonVariable,
  isProductTypeVariable,
} = require("../helpers/variableHelper");

const filterRulesByVariableAndQuantity = (details, comparator) => {
  const filteredDetails = [
    ...new Set(
      details.filter(
        ({ CONDVARIAB }) => comparator(CONDVARIAB) || CONDVARIAB === QUANTITY
      )
    ),
  ];
  return filteredDetails.length === 2 ? filteredDetails : [];
};

const getInListRule = (filteredDetails, variable) => {
  const detailList = filteredDetails.reduce(
    (result, { conditions }) => [
      ...result,
      ...conditions.map(({ PLISCODE }) => PLISCODE),
    ],
    []
  );
  return getRuleForAnyOf(variable, detailList);
};

const getSingleAndQuantityRules = ({ details }, comparator, variable) =>
  filterRulesByVariableAndQuantity(details, comparator)
    .map((detail) => {
      if (comparator(detail.CONDVARIAB)) {
        if (detail.CONDOPER === EQUALS_SIGN) {
          return getEqualToRule(variable, detail.CONDVALOR);
        } else if (detail.CONDOPER === IN) {
          return getInListRule([detail], variable);
        }
      } else {
        return getRule(PROMOTION_ITEM_QUANTITY_TO_BUY, detail.CONDOPER, {
          singleValue: numberToString(detail.CONDVALOR),
        });
      }
    })
    .filter((detail) => detail != null);

const getConditionRules = (conditions) =>
  Promise.resolve(
    conditions
      .filter(({ header }) => header.ACCCODE === RANGE_AMOUNT_QUANTITY_HEADER)
      .reduce(
        (result, condition) => [
          ...result,
          ...getSingleAndQuantityRules(
            condition,
            isCategoryVariable,
            CATALOG_CATEGORY_ID
          ),
          ...getSingleAndQuantityRules(
            condition,
            isSKUVariable,
            CATALOG_VARIANT_ID
          ),
          ...getSingleAndQuantityRules(
            condition,
            isBrandVariable,
            CATALOG_BRAND_ID
          ),
          ...getSingleAndQuantityRules(
            condition,
            isSeasonVariable,
            CATALOG_SEASON_NAME
          ),
          ...getSingleAndQuantityRules(
            condition,
            isProductTypeVariable,
            CATALOG_PRODUCT_TYPE
          ),
        ],
        []
      )
  );

module.exports = {
  getConditionRules,
};
