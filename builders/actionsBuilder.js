const {
  operators: { AND, OR },
  offers: { ITEM_DISCOUNT_OFFER_VALUE },
  keys: { CATALOG_PRODUCT_TYPE },
  variables: { PRODUCT_CONCESSION },
} = require("../constants");
const {
  offerTypeParser: { getActionRules: getOfferTypeActionRules },
  discountTypeParser: { getActionRules: getDiscountTypeActionRules },
  skuActionParser: {
    getActionRules: getSkuActionRules,
    getActionExclusionRuleset,
  },
  precioAfectoParser: { getActionRules: getPrecioAfectoRules },
  quantityToDiscountParser: { getActionRules: getQuantityToDiscountRules },
  discountListParser: { getActionRules: getDiscountListActionRules },
} = require("../parsers/actions");
const {
  // eslint-disable-next-line no-unused-vars
  getParenthesisRuleSet,
  getAnyOfRule,
} = require("../parsers/helpers/rulesParser");
const { getCleanRules, getCleanRuleForList } = require("./helpers/rulesHelper");
const {
  // eslint-disable-next-line no-unused-vars
  checkParenthesesHierarchy,
} = require("./helpers/parenthesesHierarchyHandler");
const { isMxNDiscount } = require("../parsers/discounts/BXGYDiscountParser");

const baseSchema = {
  offers: {
    operator: AND,
  },
  ruleset: {},
  exclusions: {},
};

const reduceRules = (rulesToReduce) =>
  rulesToReduce.reduce(
    (result, actionRule) =>
      actionRule
        ? Array.isArray(actionRule)
          ? [...result, ...getCleanRules(actionRule)]
          : [...result, actionRule]
        : [...result],
    []
  );

const offers = async (benefits, conditions, offerType) => {
  const rules = await Promise.all([
    offerType,
    getDiscountTypeActionRules(benefits, conditions),
    getDiscountListActionRules(benefits),
  ]);
  return reduceRules(rules);
};

const ruleSet = async (benefits, conditions, offerType) => {
  const rules = [
    ...(await getQuantityToDiscountRules(benefits)),
    ...(await getPrecioAfectoRules(benefits)),
  ];
  if (
    offerType &&
    offerType.value &&
    offerType.value.singleValue !== ITEM_DISCOUNT_OFFER_VALUE
  ) {
    const skuActionRules = await getSkuActionRules(benefits, conditions);
    if (skuActionRules.operator) {
      return {
        operator: skuActionRules.operator,
        rules: reduceRules([...rules, ...skuActionRules.rules]),
      };
    }
    return reduceRules([...rules, ...skuActionRules]);
  } else {
    return reduceRules([...rules]);
  }
};

const exclusionRuleSet = async (benefits, conditions, offerType) => {
  if (
    offerType &&
    offerType.value &&
    offerType.value.singleValue !== ITEM_DISCOUNT_OFFER_VALUE
  ) {
    const productConcessionRule = [];
    const exclusionRules = await getActionExclusionRuleset(
      benefits,
      conditions
    );
    conditions.forEach((condition) => {
      const result = condition.details.filter((detail) => {
        return (
          detail.CONDVARIAB === PRODUCT_CONCESSION && detail.CONDVALOR === "S"
        );
      });
      productConcessionRule.push(...result);
    });

    return isMxNDiscount(benefits, conditions) &&
      productConcessionRule.length === 0
      ? reduceRules([
          ...exclusionRules,
          ...getAnyOfRule(CATALOG_PRODUCT_TYPE, ["C", "X"]),
        ])
      : reduceRules([...exclusionRules]);
  }
  return [];
};

const build = async (benefits, conditions, panguiPromoType) => {
  const actions = JSON.parse(JSON.stringify(baseSchema));
  const offerTypeRule = await getOfferTypeActionRules(
    benefits,
    conditions,
    panguiPromoType
  );
  const actionsRules = await Promise.all([
    offers(benefits, conditions, offerTypeRule),
    ruleSet(benefits, conditions, offerTypeRule),
    exclusionRuleSet(benefits, conditions, offerTypeRule),
  ]);
  actions.offers.rules = actionsRules[0];
  if (actionsRules[1].operator && actionsRules[1].rules.length > 0) {
    actions.ruleset = actionsRules[1];
  } else if (actionsRules[1].length > 0) {
    actions.ruleset = {
      operator: "AND",
      rules: actionsRules[1],
    };
  }
  if (actionsRules[2].length > 0) {
    actions.exclusions.operator = OR;
    actions.exclusions.rules = getCleanRuleForList(actionsRules[2]);
  }

  if (actions.ruleset.rules && actions.ruleset.rules.length > 0) {
    // TODO: we will going to remove this logic in future.
    // actions.ruleset = await checkParenthesesHierarchy(
    //   getParenthesisRuleSet(actionsRules[1]),
    //   conditions
    // );
  }

  return actions;
};

module.exports = {
  build,
};
