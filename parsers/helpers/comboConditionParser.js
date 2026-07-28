const {
  isProductHierarchyElement,
} = require("../helpers/promotionTreeOperators");

const {
  getEqualToRule,
  getEqualsSignRule,
  getAnyOfRule,
} = require("../helpers/rulesParser");

const {
  isCategoryVariable,
  isBrandVariable,
  isStyleIdVariable,
  isSKUVariable,
  isSeasonVariable,
} = require("../helpers/variableHelper");

const {
  operators: { EQUALS_SIGN, IN },
  variables: { QUANTITY },
  keys: {
    CATALOG_VARIANT_ID,
    PROMOTION_ITEM_QUANTITY_TO_BUY,
    CATALOG_CATEGORY_ID,
    CATALOG_BRAND_ID,
    CATALOG_STYLE_ID,
    CATALOG_SEASON_NAME,
  },
  resources: {
    exceptionMessages: {
      invalidPromotion: { invalidSkuLength },
    },
  },
} = require("../../constants");

const getRuleListForDetailsAndVariable = (details, ruleVariable) =>
  details.map((detailElement) =>
    getEqualToRule(ruleVariable, detailElement.CONDVALOR)
  );

const getSingleRules = (benefits, details, comparator, variable) => {
  const filteredDetails = details.filter(
    (detail) => comparator(detail.CONDVARIAB) && detail.CONDOPER === EQUALS_SIGN
  );
  return filteredDetails.length > 0
    ? getRuleListForDetailsAndVariable(filteredDetails, variable)
    : [];
};

const { numberToString } = require("../../utilities/stringUtil");

const getListOfRules = (benefits, details, variable, attributeKey) => {
  const variableList = details.conditions.map(
    (condition) => condition.PLISCODE
  );
  return existsAnyRuleValue(benefits, variable) &&
    existsAnyValueInList(benefits, variable, variableList)
    ? []
    : getAnyOfRule(attributeKey, variableList);
};

const existsAnyRuleValue = ({ details }, variable) =>
  details.some((detail) => detail.CONDVARIAB === variable);

const existsAnyValueInList = (benefits, variable, variableList) => {
  const benefitVariable = benefits.details.find(
    (detail) => detail.CONDVARIAB === variable
  );
  return (
    variableList.find((variable) =>
      benefitVariable.CONDVALOR.includes(variable)
    ) != null
  );
};

const isQuantityVariable = (variable) => variable === QUANTITY;

const getConditionGroupsForCombo = (benefits, details) => {
  const detailAnyHierarchyElement = details.filter(
    (detail) =>
      isProductHierarchyElement(detail) && detail.CONDOPER === EQUALS_SIGN
  );

  const detailQuantityElement = details.filter((detail) =>
    isQuantityVariable(detail.CONDVARIAB)
  );
  const detailInSkuElement = details.filter(
    (detail) => isSKUVariable(detail.CONDVARIAB) && detail.CONDOPER === IN
  );
  const detailInStyleIdElement = details.filter(
    (detail) => isStyleIdVariable(detail.CONDVARIAB) && detail.CONDOPER === IN
  );
  const detailInBrandIdElement = details.filter(
    (detail) => isBrandVariable(detail.CONDVARIAB) && detail.CONDOPER === IN
  );
  const detailInCategoryIdElement = details.filter(
    (detail) => isCategoryVariable(detail.CONDVARIAB) && detail.CONDOPER === IN
  );

  const productKeyMap = [
    {
      isValid: isSKUVariable,
      key: CATALOG_VARIANT_ID,
      inListMap: detailInSkuElement,
    },
    {
      isValid: isStyleIdVariable,
      key: CATALOG_STYLE_ID,
      inListMap: detailInStyleIdElement,
    },
    {
      isValid: isBrandVariable,
      key: CATALOG_BRAND_ID,
      inListMap: detailInBrandIdElement,
    },
    {
      isValid: isCategoryVariable,
      key: CATALOG_CATEGORY_ID,
      inListMap: detailInCategoryIdElement,
    },
  ];

  if (detailQuantityElement.length > 1) {
    throw new Error(invalidSkuLength);
  }
  const ruleSet = [];

  if (detailAnyHierarchyElement.length >= 1) {
    detailAnyHierarchyElement.forEach((productRule) => {
      for (let i = 0; i < productKeyMap.length; i++) {
        if (productKeyMap[i].isValid(productRule.CONDVARIAB)) {
          ruleSet.push(
            getEqualToRule(productKeyMap[i].key, productRule.CONDVALOR)
          );
          break;
        }
      }
    });
  }

  for (let i = 0; i < productKeyMap.length; i++) {
    if (productKeyMap[i].inListMap.length > 0) {
      const rules = getListOfRules(
        benefits,
        productKeyMap[i].inListMap[0],
        productKeyMap[i].inListMap[0].CONDVARIAB,
        productKeyMap[i].key
      );
      ruleSet.push(...rules);
    }
  }

  const seasonRule = getSingleRules(
    benefits,
    details,
    isSeasonVariable,
    CATALOG_SEASON_NAME
  );
  if (seasonRule.length > 0) {
    ruleSet.push(...seasonRule);
  }

  if (detailQuantityElement.length === 1 && ruleSet.length > 0) {
    ruleSet.unshift(
      getEqualsSignRule(
        PROMOTION_ITEM_QUANTITY_TO_BUY,
        numberToString(detailQuantityElement[0].CONDVALOR)
      )
    );
  }

  return ruleSet;
};

module.exports = {
  getConditionGroupsForCombo,
};
