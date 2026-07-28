const {
  operators: { EQUALS_SIGN, IN, NOT_EQUALS_SIGN, NOT_IN },
  variables: { SKU },
  keys: {
    CATALOG_VARIANT_ID,
    APPLY_DISCOUNT_TO,
    LOWEST_PRICE_FIRST,
    CATALOG_CATEGORY_ID,
    CATALOG_STYLE_ID,
    CATALOG_BRAND_ID,
    CATALOG_PRODUCT_TYPE,
  },
  headers: {
    CHEAPER_ITEM_HEADER,
    ITEM_EXISTS_HEADER,
    CHEAPER_ITEM_WITH_DESC_HEADER,
    FOR_EVERY_ITEM_HEADER,
  },
} = require("../../constants");
const {
  isBXGYDiscount,
  isMxNDiscount,
} = require("../discounts/BXGYDiscountParser");
const { getEqualToRule, getAnyOfRule } = require("../helpers/rulesParser");
const {
  getProductCategoriesInBenefits,
  getProductCategoriesInConditions,
  getSkusInConditions,
  getProductCategoriesInConditionsByOper,
  getSkusInConditionsByOper,
  getStyleIdsInConditionsByOper,
  getBrandsInConditionsByOper,
  getSkusInBenefits,
  getProductTypeInConditionsByOper,
  getBrandsInBenefits,
  getBrandsInConditions,
  getStyleIdInBenefits,
  getStyleIdInConditions,
} = require("../helpers/promotionTreeOperators");
const {
  isEnabled,
  ENABLE_PARENTHESES_LOGIC,
} = require("../../utilities/togglesHandler");

const cleanGroupRules = require("../../utilities/cleanGroupRules");
const {
  forEveryItemParser: { getConditionRuleSet: getForEveryItemRuleSet },
} = require("../conditions");
const getListOfRulesForInSKUsInCondition = ({ conditions }) => {
  const conditionRules = conditions.map(({ PLISCODE }) => PLISCODE);
  return getAnyOfRule(CATALOG_VARIANT_ID, conditionRules);
};

const getActionRulesForInSKU = (details) => {
  const detailsWithInSKU = details.find(
    ({ CONDVARIAB, CONDOPER }) => CONDVARIAB === SKU && CONDOPER === IN
  );
  return detailsWithInSKU
    ? getListOfRulesForInSKUsInCondition(detailsWithInSKU)
    : [];
};

const getListOfRulesForCheaperItemSkus = (benefits, conditions) =>
  benefits.header.ACCCODE === CHEAPER_ITEM_HEADER ||
  benefits.header.ACCCODE === CHEAPER_ITEM_WITH_DESC_HEADER
    ? [
        ...conditions.reduce(
          (result, { header, details }) =>
            header.ACCCODE === ITEM_EXISTS_HEADER
              ? [...result, ...getActionRulesForInSKU(details)]
              : [...result],
          []
        ),
        getEqualToRule(APPLY_DISCOUNT_TO, LOWEST_PRICE_FIRST),
      ]
    : [];

const getActionRulesForInSKUsInBenefits = ({ details }) =>
  getActionRulesForInSKU(details);

const getActionRulesForSKU = ({ details }) => {
  const skuDetailElement = details.filter(
    ({ CONDVARIAB, CONDOPER }) => CONDVARIAB === SKU && CONDOPER === EQUALS_SIGN
  );
  return skuDetailElement.length === 1
    ? getEqualToRule(CATALOG_VARIANT_ID, skuDetailElement[0].CONDVALOR)
    : null;
};

const getRulesForAttribute = (attribute, conditions) => {
  let multiValueElements = [];
  let rules = [];
  conditions.forEach((element) => {
    if (element.CONDOPER === EQUALS_SIGN) {
      rules.push(getEqualToRule(attribute, element.CONDVALOR));
    } else if (element.CONDOPER === IN) {
      multiValueElements.push(...element.CONDVALOR);
    }
  });
  if (multiValueElements.length > 0) {
    rules.push(...getAnyOfRule(attribute, multiValueElements));
  }
  return rules;
};

const getExclusionForAttribute = (attribute, conditions) => {
  let multiValueElements = [];
  let rules = [];
  conditions.forEach((element) => {
    if (element.CONDOPER === NOT_EQUALS_SIGN) {
      rules.push(...getAnyOfRule(attribute, [element.CONDVALOR]));
    } else if (element.CONDOPER === NOT_IN) {
      multiValueElements.push(...element.CONDVALOR);
    }
  });

  if (multiValueElements.length > 0) {
    rules.push(...getAnyOfRule(attribute, multiValueElements));
  }
  return rules;
};

const hasParenthesisRule = (conditions) =>
  conditions &&
  conditions.filter(
    ({ header, details }) =>
      header.ACCCODE == FOR_EVERY_ITEM_HEADER &&
      details.some(
        (detail) =>
          detail.CONDPAREINI || detail.CONDPAREFIN || detail.CONDLOGIC == "O"
      ) &&
      isEnabled(ENABLE_PARENTHESES_LOGIC)
  ).length > 0;

const getParenthesisRule = async (benefits, conditions, tenant = "") => {
  let everyItemRules = await getForEveryItemRuleSet(
    benefits,
    conditions,
    tenant
  );
  if (everyItemRules.length <= 0) return [];

  everyItemRules.forEach((rule) => {
    rule.operator = rule.rulesetOperator == "O" ? "OR" : "AND";
    delete rule.rulesetOperator;
  });

  everyItemRules = cleanGroupRules(
    {
      ruleset: {
        rules: everyItemRules,
        operator: "AND",
      },
    },
    true
  );
  return everyItemRules.ruleset;
};

const getRulesForMxN = async (benefits, conditions) => {
  let parenthesisRules = [];
  if (hasParenthesisRule(conditions)) {
    parenthesisRules = await getParenthesisRule(benefits, conditions);
    conditions = conditions.filter(
      (condition) => !hasParenthesisRule([condition])
    );
  }

  const allRules = [
    getEqualToRule(APPLY_DISCOUNT_TO, LOWEST_PRICE_FIRST),
    ...(conditions.length
      ? [
          ...getRulesForAttribute(
            CATALOG_VARIANT_ID,
            getSkusInConditionsByOper(conditions, IN)
          ),
          ...getRulesForAttribute(
            CATALOG_CATEGORY_ID,
            getProductCategoriesInConditionsByOper(conditions, IN)
          ),
          ...getRulesForAttribute(
            CATALOG_STYLE_ID,
            getStyleIdsInConditionsByOper(conditions, IN)
          ),
          ...getRulesForAttribute(
            CATALOG_BRAND_ID,
            getBrandsInConditionsByOper(conditions, IN)
          ),
        ]
      : []),
  ];

  if (parenthesisRules.rules && parenthesisRules.operator) {
    return {
      operator: "AND",
      rules: [...allRules, ...[parenthesisRules.rules]],
    };
  }
  return allRules;
};

const getExclusionForMxN = (attribute, conditions) => {
  return [
    ...getExclusionForAttribute(
      CATALOG_VARIANT_ID,
      getSkusInConditionsByOper(conditions, NOT_IN)
    ),
    ...getExclusionForAttribute(
      CATALOG_CATEGORY_ID,
      getProductCategoriesInConditionsByOper(conditions, NOT_IN)
    ),
    ...getExclusionForAttribute(
      CATALOG_STYLE_ID,
      getStyleIdsInConditionsByOper(conditions, NOT_IN)
    ),
    ...getExclusionForAttribute(
      CATALOG_BRAND_ID,
      getBrandsInConditionsByOper(conditions, NOT_IN)
    ),
    ...getExclusionForAttribute(
      CATALOG_PRODUCT_TYPE,
      getProductTypeInConditionsByOper(conditions, NOT_IN)
    ),
  ];
};

const getRulesForBXGY = (benefits, conditions) => {
  let rules = [];
  const skusInConditions = getSkusInConditions(conditions);
  const skusInBenefits = getSkusInBenefits(benefits);
  const skuIntersection = skusInConditions.filter((skuCondition) =>
    skusInBenefits.includes(skuCondition)
  );
  if (skuIntersection.length === 1) {
    rules.push(getEqualToRule(CATALOG_VARIANT_ID, skuIntersection[0]));
  } else if (skuIntersection.length > 1) {
    rules.push(...getAnyOfRule(CATALOG_VARIANT_ID, skuIntersection));
  } else if (skusInBenefits.length > 0) {
    rules.push(...getAnyOfRule(CATALOG_VARIANT_ID, skusInBenefits));
  }
  // const deliveryProductRules = getSkusInBenefitsForDeliveryProduct(benefits);
  // if (deliveryProductRules) {
  //   if (deliveryProductRules[0]) rules.push(deliveryProductRules[0]);
  //   if (deliveryProductRules[1].length > 0) rules.push(deliveryProductRules[0]);
  // }

  const hierarchiesInConditions = getProductCategoriesInConditions(conditions);
  const hierarchiesInBenefits = getProductCategoriesInBenefits(benefits);
  const hierarchyIntersection = hierarchiesInConditions.filter((hierarchy) =>
    hierarchiesInBenefits.includes(hierarchy)
  );
  if (hierarchyIntersection.length === 1) {
    rules.push(
      hierarchyIntersection.map((hierarchy) =>
        getEqualToRule(CATALOG_CATEGORY_ID, hierarchy)
      )
    );
  } else if (hierarchyIntersection.length > 1) {
    rules.push(...getAnyOfRule(CATALOG_CATEGORY_ID, hierarchyIntersection));
  } else if (hierarchiesInBenefits.length > 0) {
    rules.push(...getAnyOfRule(CATALOG_CATEGORY_ID, hierarchiesInBenefits));
  }

  const brandsInConditions = getBrandsInConditions(conditions);
  const brandsInBenefits = getBrandsInBenefits(benefits);
  const brandsIntersection = brandsInConditions.filter((hierarchy) =>
    brandsInBenefits.includes(hierarchy)
  );
  if (brandsIntersection.length === 1) {
    rules.push(
      brandsIntersection.map((hierarchy) =>
        getEqualToRule(CATALOG_BRAND_ID, hierarchy)
      )
    );
  } else if (brandsIntersection.length > 1) {
    rules.push(...getAnyOfRule(CATALOG_BRAND_ID, brandsIntersection));
  } else if (brandsInBenefits.length > 0) {
    rules.push(...getAnyOfRule(CATALOG_BRAND_ID, brandsInBenefits));
  }

  const styleIdInConditions = getStyleIdInConditions(conditions);
  const styleIdInBenefits = getStyleIdInBenefits(benefits);
  const styleIdItersection = styleIdInConditions.filter((hierarchy) =>
    styleIdInBenefits.includes(hierarchy)
  );
  if (styleIdItersection.length === 1) {
    rules.push(
      styleIdItersection.map((hierarchy) =>
        getEqualToRule(CATALOG_STYLE_ID, hierarchy)
      )
    );
  } else if (styleIdItersection.length > 1) {
    rules.push(...getAnyOfRule(CATALOG_STYLE_ID, styleIdItersection));
  } else if (styleIdInBenefits.length > 0) {
    rules.push(...getAnyOfRule(CATALOG_STYLE_ID, styleIdInBenefits));
  }

  return rules;
};

const getActionRules = (benefits, conditions) => {
  if (isBXGYDiscount(benefits, conditions)) {
    return Promise.resolve(getRulesForBXGY(benefits, conditions));
  } else if (isMxNDiscount(benefits, conditions)) {
    return Promise.resolve(getRulesForMxN(benefits, conditions));
  } else {
    return Promise.resolve(
      [
        getActionRulesForSKU(benefits),
        getActionRulesForInSKUsInBenefits(benefits),
        getListOfRulesForCheaperItemSkus(benefits, conditions),
      ]
        .filter((rule) => rule != null)
        .reduce(
          (result, rule) =>
            Array.isArray(rule) ? [...result, ...rule] : [...result, rule],
          []
        )
    );
  }
};

const getActionExclusionRuleset = (benefits, conditions) => {
  if (isMxNDiscount(benefits, conditions)) {
    return Promise.resolve(getExclusionForMxN(benefits, conditions));
  }
  return [];
};

module.exports = {
  getActionRules,
  getRulesForMxN,
  getActionExclusionRuleset,
};
