const {
  headers: { ITEM_EXISTS_HEADER },
  operators: { EQUALS_SIGN, IN },
  keys: {
    CATALOG_VARIANT_ID,
    CATALOG_CATEGORY_ID,
    CATALOG_BRAND_ID,
    CATALOG_STYLE_ID,
    CATALOG_SEASON_NAME,
    CATALOG_PRODUCT_TYPE,
    PROMOTION_ITEM_SPEND,
    PRICE_TYPE,
  },
  resources: {
    exceptionMessages: {
      invalidPromotion: { invalidConditionLength },
    },
  },
} = require("../../constants");
const {
  isCategoryVariable,
  isSKUVariable,
  isBrandVariable,
  isStyleIdVariable,
  isSeasonVariable,
  isProductTypeVariable,
  isUnitaryPriceRule,
} = require("../helpers/variableHelper");
const {
  exceptionMessages: {
    invalidPromotion: { invalidSkuLength },
  },
} = require("../../constants/resources");
const {
  getEqualToRule,
  getGreaterThanOrEqualRule,
} = require("../helpers/rulesParser");
const {
  getConditionGroupsForCombo,
} = require("../helpers/comboConditionParser");
const {
  groupDiscountParser: { isCombinationPromotion: isComboDiscount },
  discountListParser: { isCombinationDiscountList: isComboDiscountList },
} = require("../discounts");

const { v5: uuidv5 } = require("uuid");
const {
  getRuleListForEmbeddedConditionsAndVariable,
} = require("../helpers/promotionTreeOperators");

const getConditionRuleForUnitaryPrice = (details) => {
  const detailElements = details.filter((detail) =>
    isUnitaryPriceRule(detail.CONDVARIAB)
  );
  if (detailElements.length == 0) return [];
  if (detailElements.length !== 1) {
    throw new Error(invalidConditionLength);
  }
  return [
    getEqualToRule(PRICE_TYPE, "normal"),
    getGreaterThanOrEqualRule(
      PROMOTION_ITEM_SPEND,
      detailElements[0].CONDVALOR
    ),
  ];
};

const existsAnyValue = ({ details }, filteredDetails) => {
  return filteredDetails.some(
    (element) =>
      details.find(
        (detail) =>
          detail.CONDVARIAB === element.CONDVARIAB &&
          detail.CONDVALOR === element.CONDVALOR
      ) != null
  );
};

const getRuleListForDetailsAndVariable = (details, ruleVariable) =>
  details.map((detailElement) =>
    getEqualToRule(ruleVariable, detailElement.CONDVALOR)
  );

const getSingleRules = (benefits, details, comparator, variable) => {
  const filteredDetails = details.filter(
    (detail) => comparator(detail.CONDVARIAB) && detail.CONDOPER === EQUALS_SIGN
  );
  if (filteredDetails.length > 1) {
    throw new Error(invalidSkuLength);
  }
  return filteredDetails.length === 1 &&
    !existsAnyValue(benefits, filteredDetails)
    ? getRuleListForDetailsAndVariable(filteredDetails, variable)
    : [];
};

const getGroupRules = (benefits, details, comparator, variable) => {
  const filteredDetails = details.filter(
    (detail) => comparator(detail.CONDVARIAB) && detail.CONDOPER === IN
  );
  return filteredDetails.length > 0
    ? getRuleListForEmbeddedConditionsAndVariable(
        benefits,
        filteredDetails,
        variable
      )
    : [];
};

const getConditionRuleSet = (benefits, conditions, tenant) =>
  isComboDiscount(benefits.header, benefits.details, conditions) ||
  isComboDiscountList(benefits, conditions)
    ? Promise.resolve(
        conditions.reduce(
          (result, { header, details }) =>
            header.ACCCODE === ITEM_EXISTS_HEADER
              ? [
                  ...result,
                  {
                    groupId: uuidv5(
                      `${details[0].REGCORR}-
                      ${details[0].PRMCODE}-
                      ${tenant}`,
                      uuidv5.URL
                    ),
                    rules: getConditionGroupsForCombo(benefits, details),
                  },
                ]
              : [...result],
          []
        )
      )
    : Promise.resolve(
        conditions.reduce(
          (result, { header, details }) =>
            header.ACCCODE === ITEM_EXISTS_HEADER
              ? [
                  ...result,
                  ...getGroupRules(
                    benefits,
                    details,
                    isCategoryVariable,
                    CATALOG_CATEGORY_ID
                  ),
                  ...getGroupRules(
                    benefits,
                    details,
                    isSKUVariable,
                    CATALOG_VARIANT_ID
                  ),
                  ...getGroupRules(
                    benefits,
                    details,
                    isBrandVariable,
                    CATALOG_BRAND_ID
                  ),
                  ...getGroupRules(
                    benefits,
                    details,
                    isStyleIdVariable,
                    CATALOG_STYLE_ID
                  ),
                  ...getGroupRules(
                    benefits,
                    details,
                    isProductTypeVariable,
                    CATALOG_PRODUCT_TYPE
                  ),
                ]
              : [...result],
          []
        )
      );

const getConditionRules = (benefits, conditions) =>
  isComboDiscount(benefits.header, benefits.details, conditions) ||
  isComboDiscountList(benefits, conditions)
    ? []
    : Promise.resolve(
        conditions.reduce(
          (result, { header, details }) =>
            header.ACCCODE === ITEM_EXISTS_HEADER
              ? [
                  ...result,
                  ...getSingleRules(
                    benefits,
                    details,
                    isCategoryVariable,
                    CATALOG_CATEGORY_ID
                  ),
                  ...getSingleRules(
                    benefits,
                    details,
                    isSKUVariable,
                    CATALOG_VARIANT_ID
                  ),
                  ...getSingleRules(
                    benefits,
                    details,
                    isBrandVariable,
                    CATALOG_BRAND_ID
                  ),
                  ...getSingleRules(
                    benefits,
                    details,
                    isStyleIdVariable,
                    CATALOG_STYLE_ID
                  ),
                  ...getSingleRules(
                    benefits,
                    details,
                    isSeasonVariable,
                    CATALOG_SEASON_NAME
                  ),
                  ...getSingleRules(
                    benefits,
                    details,
                    isProductTypeVariable,
                    CATALOG_PRODUCT_TYPE
                  ),
                  ...getConditionRuleForUnitaryPrice(details),
                ]
              : [...result],
          []
        )
      );

module.exports = {
  getConditionRules,
  getConditionRuleSet,
};
