const {
  getEqualToRule,
  getAnyOfRule,
  getGreaterThanOrEqualRule,
} = require("../helpers/rulesParser");
const {
  isCategoryVariable,
  isSKUVariable,
  isBrandVariable,
  isProductTypeVariable,
  isStyleIdVariable,
  isSeasonVariable,
  isUnitaryPriceRule,
} = require("../helpers/variableHelper");
const {
  headers: { FOR_EVERY_ITEM_HEADER, DISCOUNT_LIST },
  operators: { EQUALS_SIGN, IN, NOT_EQUALS_SIGN, NOT_IN },
  keys: {
    CATALOG_CATEGORY_ID,
    CATALOG_VARIANT_ID,
    CATALOG_BRAND_ID,
    CATALOG_PRODUCT_TYPE,
    CATALOG_STYLE_ID,
    CATALOG_SEASON_NAME,
    PROMOTION_ITEM_SPEND,
    PRICE_TYPE,
  },
  variables: { DEPARTMENT },
  values: { departmentCategories },
  resources: {
    exceptionMessages: {
      invalidPromotion: { invalidConditionLength },
    },
  },
} = require("../../constants");
const {
  getRuleListForEmbeddedConditionsAndVariable,
} = require("../helpers/promotionTreeOperators");
const {
  isEnabled,
  ENABLE_PARENTHESES_LOGIC,
} = require("../../utilities/togglesHandler");
const {
  groupDiscountParser: { isCombinationPromotion: isComboDiscount },
  discountListParser: { isCombinationDiscountList: isComboDiscountList },
} = require("../discounts");
const { v5: uuidv5 } = require("uuid");
const {
  getConditionGroupsForCombo,
} = require("../helpers/comboConditionParser");
const newMapperCategory = require("../../constants/newmappercategory.json");
const { TYPE_MAPPING_PRODUCT } = require("../../config/toggles");
const type_mapping_product = TYPE_MAPPING_PRODUCT;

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

const getSingleRules = (benefits, details, comparator, variable) => {
  const filteredDetails = details.filter(
    (detail) => comparator(detail.CONDVARIAB) && detail.CONDOPER === EQUALS_SIGN
  );
  return filteredDetails.length > 0 &&
    !existsAnyValue(benefits, filteredDetails)
    ? getRuleListForDetailsAndVariable(filteredDetails, variable)
    : [];
};

const categoriesForDiscountList = (benefits, header, details) => {
  return (
    benefits.header.ACCCODE === DISCOUNT_LIST &&
    details.length === 1 &&
    details[0].CONDVARIAB === DEPARTMENT &&
    details[0].conditions.length === 5 &&
    departmentCategories.every((element) =>
      details[0].conditions.find((condition) => condition.PLISCODE === element)
    )
  );
};

const getExclusionsByVariableAndOperator = ({
  details,
  comparator,
  variable,
}) => {
  const filteredDetails = details.filter(
    (detail) =>
      comparator(detail.CONDVARIAB) &&
      (detail.CONDOPER === NOT_EQUALS_SIGN || detail.CONDOPER === NOT_IN || detail.CONDOPER === "notin")
  );
  const exclusionVariables = [];
  filteredDetails.reduce(
    (result, details) =>
      details.CONDOPER === NOT_IN || details.CONDOPER === "notin"
        ? details.conditions.forEach(({ PLISCODE }) => {
            const mapped = newMapperCategory[PLISCODE];
            if (type_mapping_product === 1) {
              exclusionVariables.push(PLISCODE);
              if (mapped) exclusionVariables.push(mapped);
            } else if (type_mapping_product === 2) {
              exclusionVariables.push(PLISCODE);
            } else if (type_mapping_product === 3) {
              exclusionVariables.push(mapped || PLISCODE);
            }
          })
        : (() => {
            const mapped = newMapperCategory[details.CONDVALOR];
            if (type_mapping_product === 1) {
              exclusionVariables.push(details.CONDVALOR);
              if (mapped) exclusionVariables.push(mapped);
            } else if (type_mapping_product === 2) {
              exclusionVariables.push(details.CONDVALOR);
            } else if (type_mapping_product === 3) {
              exclusionVariables.push(mapped || details.CONDVALOR);
            }
          })(),
    []
  );

  return filteredDetails.length >= 1
    ? getAnyOfRule(variable, exclusionVariables)
    : [];
};

const getParenthesisRuleset = (benefits, details) => {
  const getDetails = (benefits, details, comparator, variable) => {
    const conditions = [];
    const filterDetails = details.filter(
      (detail) =>
        (detail.CONDOPER === IN || detail.CONDOPER === EQUALS_SIGN) &&
        comparator(detail.CONDVARIAB)
    );

    filterDetails.forEach((detail) => {
      conditions.push(...detail.conditions);
    });

    return filterDetails.length > 0
      ? filterDetails[0].CONDOPER === EQUALS_SIGN
        ? getSingleRules(
            benefits,
            [{ ...filterDetails[0], conditions }],
            comparator,
            variable
          )
        : getGroupRules(
            benefits,
            [{ ...filterDetails[0], conditions }],
            comparator,
            variable
          )
      : [];
  };

  const getGroupedDetails = (details) => {
    let groupedDetails = [];
    let singleGroup = [];
    const orOnlyRuleConditionMet =
      !details.some((detail) => detail.CONDPAREINI) &&
      details.some((detail) => detail.CONDLOGIC == "O");
    let onlyOrRuleGroupingInit = false;
    let parenthesesClose = false;

    details.forEach((detail) => {
      let orOnlyRule =
        orOnlyRuleConditionMet &&
        detail.CONDLOGIC == "O" &&
        !onlyOrRuleGroupingInit;

      let isSingleGroup = detail.CONDPAREINI && detail.CONDPAREFIN;
      if (
        !isSingleGroup &&
        (detail.CONDPAREINI || parenthesesClose || orOnlyRule)
      ) {
        let detailTemp = null;
        parenthesesClose = false;
        if (singleGroup.length) {
          if (orOnlyRule) {
            onlyOrRuleGroupingInit = true;
            detailTemp = singleGroup.pop();
          }
          if (singleGroup.length) groupedDetails.push(singleGroup);
        }
        singleGroup = [detail];
        if (detailTemp) singleGroup.push(detailTemp);
      } else {
        singleGroup.push(detail);
      }
      parenthesesClose = !isSingleGroup && detail.CONDPAREFIN ? true : false;
    });
    if (singleGroup.length) groupedDetails.push(singleGroup);
    return groupedDetails;
  };

  const groupedDetails = getGroupedDetails(details);

  let rules = [];
  groupedDetails.forEach((details) => {
    const groupRules = [
      ...getDetails(benefits, details, isCategoryVariable, CATALOG_CATEGORY_ID),
      ...getDetails(benefits, details, isSKUVariable, CATALOG_VARIANT_ID),
      ...getDetails(benefits, details, isBrandVariable, CATALOG_BRAND_ID),
      ...getDetails(benefits, details, isStyleIdVariable, CATALOG_STYLE_ID),
      ...getDetails(
        benefits,
        details,
        isProductTypeVariable,
        CATALOG_PRODUCT_TYPE
      ),
      ...getDetails(benefits, details, isSeasonVariable, CATALOG_SEASON_NAME),
      ...getConditionRuleForUnitaryPrice(details),
    ];
    if (groupRules.length)
      rules.push({
        rulesetOperator: details.some((detail) => detail.CONDLOGIC == "O")
          ? "O"
          : "Y",
        rules: groupRules,
      });
  });
  return rules;
};

const getParenthesisExclusions = (details) => {
  const getDetails = (details, comparator, variable) => {
    const conditions = [];
    const filterDetails = details.filter(
      (detail) =>
        (detail.CONDOPER === NOT_IN || detail.CONDOPER === NOT_EQUALS_SIGN) &&
        comparator(detail.CONDVARIAB)
    );
    if (filterDetails.length > 0) {
      filterDetails.forEach((detail) => {
        if (detail.CONDOPER === NOT_IN) {
          conditions.push(...detail.conditions);
        } else if (detail.CONDOPER === NOT_EQUALS_SIGN) {
          conditions.push(detail.CONDVALOR);
        }
      });

      return filterDetails[0].CONDOPER === NOT_IN
        ? getExclusionsByVariableAndOperator({
            details: [{ ...filterDetails[0], conditions }],
            comparator,
            variable,
          })
        : filterDetails[0].CONDOPER === NOT_EQUALS_SIGN
        ? getAnyOfRule(variable, conditions)
        : [];
    }
    return [];
  };

  return [
    ...getDetails(details, isProductTypeVariable, CATALOG_PRODUCT_TYPE),
    ...getDetails(details, isStyleIdVariable, CATALOG_STYLE_ID),
    ...getDetails(details, isBrandVariable, CATALOG_BRAND_ID),
    ...getDetails(details, isSKUVariable, CATALOG_VARIANT_ID),
    ...getDetails(details, isSeasonVariable, CATALOG_SEASON_NAME),
    ...getDetails(details, isCategoryVariable, CATALOG_CATEGORY_ID),

  ];
};

const getConditionRuleSet = (benefits, conditions, tenant) => {
  return isComboDiscount(benefits.header, benefits.details, conditions) ||
    isComboDiscountList(benefits, conditions)
    ? Promise.resolve(
        conditions.reduce(
          (result, { header, details }) =>
            header.ACCCODE === FOR_EVERY_ITEM_HEADER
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
            header.ACCCODE === FOR_EVERY_ITEM_HEADER &&
            !categoriesForDiscountList(benefits, header, details)
              ? details.some(
                  (detail) =>
                    detail.CONDPAREINI ||
                    detail.CONDPAREFIN ||
                    detail.CONDLOGIC == "O"
                ) && isEnabled(ENABLE_PARENTHESES_LOGIC)
                ? getParenthesisRuleset(benefits, details)
                : [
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
                      isProductTypeVariable,
                      CATALOG_PRODUCT_TYPE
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
                      isSeasonVariable,
                      CATALOG_SEASON_NAME
                    ),
                  ]
              : [...result],
          []
        )
      );
};

const getConditionRules = (benefits, conditions) =>
  isComboDiscount(benefits.header, benefits.details, conditions) ||
  isComboDiscountList(benefits, conditions)
    ? []
    : Promise.resolve(
        conditions
          .reduce(
            (result, { header, details }) =>
              header.ACCCODE === FOR_EVERY_ITEM_HEADER
                ? details.some(
                    (detail) =>
                      detail.CONDPAREINI ||
                      detail.CONDPAREFIN ||
                      detail.CONDLOGIC == "O"
                  ) && isEnabled(ENABLE_PARENTHESES_LOGIC)
                  ? []
                  : [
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
                        isProductTypeVariable,
                        CATALOG_PRODUCT_TYPE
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
                      ...getConditionRuleForUnitaryPrice(details),
                    ]
                : [...result],
            []
          )
          .filter((detail) => detail != null)
      );

const getExclusionRules = (conditions) =>
  Promise.resolve(
    conditions
      .reduce((result, { header, details }) => {
        return header.ACCCODE === FOR_EVERY_ITEM_HEADER
          ? details.some(
              (detail) => detail.CONDPAREINI || detail.CONDPAREFIN
            ) && isEnabled(ENABLE_PARENTHESES_LOGIC)
            ? getParenthesisExclusions(details)
            : [
                ...result,
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isProductTypeVariable,
                  variable: CATALOG_PRODUCT_TYPE,
                }),
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isStyleIdVariable,
                  variable: CATALOG_STYLE_ID,
                }),
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isBrandVariable,
                  variable: CATALOG_BRAND_ID,
                }),
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isSKUVariable,
                  variable: CATALOG_VARIANT_ID,
                }),
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isSeasonVariable,
                  variable: CATALOG_SEASON_NAME,
                }),
                ...getExclusionsByVariableAndOperator({
                 details,
                 comparator: isCategoryVariable,
                 variable: CATALOG_CATEGORY_ID,
                 }),
              ]
          : [...result];
      }, [])
      .filter((detail) => detail != null)
  );

module.exports = {
  getConditionRules,
  getConditionRuleSet,
  getExclusionRules,
};
