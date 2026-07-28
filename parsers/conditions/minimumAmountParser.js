const {
  getGreaterThanOrEqualRule,
  getEqualToRule,
  getAnyOfRule,
} = require("../helpers/rulesParser");

const {
  headers: { MINIMUM_AMOUNT_HEADER },
  variables: { AMOUNT },
  keys: {
    PROMOTION_ITEM_SPEND,
    CATALOG_CATEGORY_ID,
    CATALOG_VARIANT_ID,
    CATALOG_BRAND_ID,
    CATALOG_SEASON_NAME,
    CATALOG_PRODUCT_TYPE,
  },
  operators: { IN, EQUALS_SIGN, NOT_IN, NOT_EQUALS_SIGN },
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
  isSeasonVariable,
  isProductTypeVariable,
} = require("../helpers/variableHelper");
const {
  isEnabled,
  ENABLE_PARENTHESES_LOGIC,
} = require("../../utilities/togglesHandler");
const { TYPE_MAPPING_PRODUCT } = require("../../config/toggles");
const type_mapping_product = TYPE_MAPPING_PRODUCT;
const newMapperCategory = require("../../constants/newmappercategory.json");

const getConditionRuleForAmount = (details) => {
  const detailElements = details.filter(
    (detail) => detail.CONDVARIAB === AMOUNT
  );

  if (detailElements.length !== 1) {
    throw new Error(invalidConditionLength);
  }

  return getGreaterThanOrEqualRule(
    PROMOTION_ITEM_SPEND,
    detailElements[0].CONDVALOR
  );
};

const getRuleListForEmbeddedConditionsAndVariable = (details, variable) => {
  const ruleList = details.reduce(
    (result, { conditions }) => [
      ...result,
      ...conditions.flatMap(({ PLISCODE }) => {
        const mapped = newMapperCategory[PLISCODE];
        if (type_mapping_product === 1) {
          return mapped ? [PLISCODE, mapped] : [PLISCODE];
        } else if (type_mapping_product === 2) {
          return [PLISCODE];
        } else if (type_mapping_product === 3) {
          return mapped ? [mapped] : [PLISCODE];
        }
        return [PLISCODE];
      }),
    ],
    []
  );
  return ruleList.length > 0 ? getAnyOfRule(variable, ruleList) : [];
};

const getRuleListForDetailsAndVariable = (details, ruleVariable) =>
  details.map((detailElement) =>
    getEqualToRule(ruleVariable, detailElement.CONDVALOR)
  );

const getGroupRules = (details, comparator, variable) => {
  const filteredDetails = details.filter(
    (detail) => comparator(detail.CONDVARIAB) && detail.CONDOPER === IN
  );
  return filteredDetails.length >= 1
    ? getRuleListForEmbeddedConditionsAndVariable(filteredDetails, variable)
    : [];
};

const getSingleRules = (details, comparator, variable) => {
  const filteredDetails = details.filter(
    (detail) => comparator(detail.CONDVARIAB) && detail.CONDOPER === EQUALS_SIGN
  );
  return filteredDetails.length >= 1
    ? getRuleListForDetailsAndVariable(filteredDetails, variable)
    : [];
};

// Exclusion mapeo con flag
const getExclusionsByVariableAndOperator = ({
  details,
  comparator,
  variable,
}) => {
  const filteredDetails = details.filter(
    (detail) =>
      comparator(detail.CONDVARIAB) &&
      (detail.CONDOPER === NOT_EQUALS_SIGN || detail.CONDOPER === NOT_IN)
  );
  const exclusionVariables = [];
  filteredDetails.reduce(
    (result, details) =>
      details.CONDOPER === NOT_IN
        ? details.conditions.forEach(({ PLISCODE }) => {
            const mapped = newMapperCategory[PLISCODE];
            if (type_mapping_product === 1) {
              exclusionVariables.push(PLISCODE);
              if (mapped) exclusionVariables.push(mapped);
            } else if (type_mapping_product === 2) {
              exclusionVariables.push(PLISCODE);
            } else if (type_mapping_product === 3) {
              if (mapped) {
                exclusionVariables.push(mapped);
              } else {
                exclusionVariables.push(PLISCODE);
              }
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
              if (mapped) {
                exclusionVariables.push(mapped);
              } else {
                exclusionVariables.push(details.CONDVALOR);
              }
            }
          })(),
    []
  );

  return filteredDetails.length >= 1
    ? getAnyOfRule(variable, exclusionVariables)
    : [];
};

const getParenthesisRules = (details) => {
  const getDetails = (details, comparator, variable) => {
    const values = [];
    let rulesetOperator;
    const filterDetails = details.filter(
      (detail) =>
        detail.CONDOPER === EQUALS_SIGN && comparator(detail.CONDVARIAB)
    );

    filterDetails.forEach((detail) => {
      if (detail.CONDLOGIC) {
        rulesetOperator = detail.CONDLOGIC;
      }
      values.push(detail.CONDVARIAB);
    });

    return filterDetails.length > 0
      ? rulesetOperator
        ? [...getAnyOfRule(variable, values), { rulesetOperator }]
        : getAnyOfRule(variable, values)
      : [];
  };

  return [
    ...getDetails(details, isCategoryVariable, CATALOG_CATEGORY_ID),
    ...getDetails(details, isSKUVariable, CATALOG_VARIANT_ID),
    ...getDetails(details, isBrandVariable, CATALOG_BRAND_ID),
    ...getDetails(details, isSeasonVariable, CATALOG_SEASON_NAME),
    ...getDetails(details, isProductTypeVariable, CATALOG_PRODUCT_TYPE),
  ];
};

const getParenthesisRuleset = (details) => {
  const getDetails = (details, comparator, variable) => {
    const conditions = [];
    let rulesetOperator;
    const filterDetails = details.filter(
      (detail) => detail.CONDOPER === IN && comparator(detail.CONDVARIAB)
    );

    filterDetails.forEach((detail) => {
      if (detail.CONDLOGIC) {
        rulesetOperator = detail.CONDLOGIC;
      }
      conditions.push(...detail.conditions);
    });

    return filterDetails.length > 0
      ? rulesetOperator
        ? [
            {
              rulesetOperator,
              rules: getGroupRules(
                [{ ...filterDetails[0], conditions }],
                comparator,
                variable
              ),
            },
          ]
        : getGroupRules(
            [{ ...filterDetails[0], conditions }],
            comparator,
            variable
          )
      : [];
  };

  return [
    ...getDetails(details, isCategoryVariable, CATALOG_CATEGORY_ID),
    ...getDetails(details, isSKUVariable, CATALOG_VARIANT_ID),
    ...getDetails(details, isBrandVariable, CATALOG_BRAND_ID),
    ...getDetails(details, isProductTypeVariable, CATALOG_PRODUCT_TYPE),
  ];
};

const getParenthesisExclusions = (details) => {
  const getDetails = (details, comparator, variable) => {
    const conditions = [];
    const filterDetails = details.filter(
      (detail) =>
        (detail.CONDOPER === NOT_IN || detail.CONDOPER === NOT_EQUALS_SIGN) &&
        comparator(detail.CONDVARIAB)
    );

    filterDetails.forEach((detail) => {
      if (detail.CONDOPER === NOT_IN) {
        conditions.push(...detail.conditions);
      } else if (detail.CONDOPER === NOT_EQUALS_SIGN) {
        conditions.push(detail.CONDVALOR);
      }
    });

    return filterDetails.length > 0
      ? filterDetails[0].CONDOPER === NOT_IN
        ? getExclusionsByVariableAndOperator({
            details: [{ ...filterDetails[0], conditions }],
            comparator,
            variable,
          })
        : filterDetails[0].CONDOPER === NOT_EQUALS_SIGN
        ? getExclusionsByVariableAndOperator({
            details: filterDetails,
            comparator,
            variable,
          })
        : []
      : [];
  };

  return [
    ...getDetails(details, isCategoryVariable, CATALOG_CATEGORY_ID),
    ...getDetails(details, isSKUVariable, CATALOG_VARIANT_ID),
    ...getDetails(details, isProductTypeVariable, CATALOG_PRODUCT_TYPE),
  ];
};

const getConditionRules = (conditions) =>
  Promise.resolve(
    conditions
      .reduce(
        (result, { header, details }) =>
          header.ACCCODE === MINIMUM_AMOUNT_HEADER
            ? details.some(
                (detail) => detail.CONDPAREINI || detail.CONDPAREFIN
              ) && isEnabled(ENABLE_PARENTHESES_LOGIC)
              ? [
                  getConditionRuleForAmount(details),
                  ...getParenthesisRules(details),
                ]
              : [
                  ...result,
                  getConditionRuleForAmount(details),
                  ...getSingleRules(
                    details,
                    isCategoryVariable,
                    CATALOG_CATEGORY_ID
                  ),
                  ...getSingleRules(details, isSKUVariable, CATALOG_VARIANT_ID),
                  ...getSingleRules(details, isBrandVariable, CATALOG_BRAND_ID),
                  ...getSingleRules(
                    details,
                    isSeasonVariable,
                    CATALOG_SEASON_NAME
                  ),
                  ...getSingleRules(
                    details,
                    isProductTypeVariable,
                    CATALOG_PRODUCT_TYPE
                  ),
                ]
            : [...result],
        []
      )
      .filter((detail) => detail != null)
  );

const getConditionRuleSet = (conditions) =>
  Promise.resolve(
    conditions
      .reduce(
        (result, { header, details }) =>
          header.ACCCODE === MINIMUM_AMOUNT_HEADER
            ? details.some(
                (detail) => detail.CONDPAREINI || detail.CONDPAREFIN
              ) && isEnabled(ENABLE_PARENTHESES_LOGIC)
              ? getParenthesisRuleset(details)
              : [
                  ...result,
                  ...getGroupRules(
                    details,
                    isCategoryVariable,
                    CATALOG_CATEGORY_ID
                  ),
                  ...getGroupRules(details, isSKUVariable, CATALOG_VARIANT_ID),
                  ...getGroupRules(
                    details,
                    isProductTypeVariable,
                    CATALOG_PRODUCT_TYPE
                  ),
                  ...getGroupRules(details, isBrandVariable, CATALOG_BRAND_ID),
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
        return header.ACCCODE === MINIMUM_AMOUNT_HEADER
          ? details.some(
              (detail) => detail.CONDPAREINI || detail.CONDPAREFIN
            ) && isEnabled(ENABLE_PARENTHESES_LOGIC)
            ? getParenthesisExclusions(details)
            : [
                ...result,
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isCategoryVariable,
                  variable: CATALOG_CATEGORY_ID,
                }),
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isSKUVariable,
                  variable: CATALOG_VARIANT_ID,
                }),
                ...getExclusionsByVariableAndOperator({
                  details,
                  comparator: isProductTypeVariable,
                  variable: CATALOG_PRODUCT_TYPE,
                }),
              ]
          : [...result];
      }, [])
      .filter((detail) => detail != null)
  );

module.exports = {
  getConditionRules,
  getExclusionRules,
  getConditionRuleSet,
};
