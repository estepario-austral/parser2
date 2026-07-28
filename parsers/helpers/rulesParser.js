const {
  rules: { BENEFITS_VALUE, CONDITIONS_VALUE },
  operators: {
    EQUAL,
    EQUAL_TO,
    EQUALS_SIGN,
    GREATER_THAN_OR_EQUAL_SIGN,
    OR,
    AND,
    ANY_OF,
    NONE_OF,
  },
  keys: {
    CATALOG_VARIANT_ID,
    CATALOG_CATEGORY_ID,
    CATALOG_BRAND_ID,
    CATALOG_STYLE_ID,
    PAYMENT_OPTION_VALUE,
    PAYMENT_ISSUER_VALUE,
  },
  resources: {
    exceptionMessages: {
      invalidPromotion: { initialParseBenefits, initialParseConditions },
    },
  },
} = require("../../constants");

const { getUUID } = require("../../utilities/attributesHandler");
const {
  ENABLE_PARENTHESES_LOGIC,
  isEnabled,
} = require("../../utilities/togglesHandler");

const removeDuplicates = (array) =>
  array.filter((item, index) => array.indexOf(item) === index);

const getBenefits = (rules) => {
  try {
    const benefits = rules.filter(
      (rule) => rule.header.REGTIPO === BENEFITS_VALUE
    );
    return benefits && benefits.length === 1
      ? benefits[0]
      : benefits && benefits.length > 1
      ? benefits
      : null;
  } catch (ex) {
    throw new Error(`${initialParseBenefits} (${ex.message})`);
  }
};

const getConditions = (rules) => {
  try {
    return rules.filter((rule) => rule.header.REGTIPO === CONDITIONS_VALUE);
  } catch (ex) {
    throw new Error(`${initialParseConditions} (${ex.message})`);
  }
};

const getRule = (key, operator, value) => ({
  key: getUUID(key),
  operator,
  value,
});

function isValidOrRule(rule) {
  return [
    getUUID(CATALOG_VARIANT_ID),
    getUUID(CATALOG_CATEGORY_ID),
    getUUID(CATALOG_BRAND_ID),
    getUUID(CATALOG_STYLE_ID),
    getUUID(PAYMENT_OPTION_VALUE),
    getUUID(PAYMENT_ISSUER_VALUE),
  ].includes(rule.key);
}

const isKeyValidForORRule = (rule) =>
  Array.isArray(rule)
    ? rule.length > 1 && rule.every((ruleElement) => isValidOrRule(ruleElement))
    : false;

const splitRulesByOperator = (rules) =>
  rules.reduce(
    (result, rule) =>
      isKeyValidForORRule(rule.rules ? rule.rules : rule)
        ? {
            ...result,
            orRules: [...result.orRules, rule],
            andRules: [...result.andRules],
          }
        : {
            ...result,
            orRules: [...result.orRules],
            andRules: [...result.andRules, rule],
          },
    { orRules: [], andRules: [] }
  );

const splitRulesByParenthesisOperator = (rules, condLogic) =>
  rules.reduce(
    (result, rule) =>
      isEnabled(ENABLE_PARENTHESES_LOGIC) && condLogic === "O"
        ? {
            ...result,
            orRules: [...result.orRules, rule],
            andRules: [...result.andRules],
          }
        : isEnabled(ENABLE_PARENTHESES_LOGIC) && condLogic === "Y"
        ? {
            ...result,
            orRules: [...result.orRules],
            andRules: [...result.andRules, rule],
          }
        : { orRules: [], andRules: [] },
    { orRules: [], andRules: [] }
  );

const mapOrRuleSet = (rulesToMap) => {
  const ruleSet = [];
  const simpleRules = [];
  if (rulesToMap && rulesToMap.length > 0) {
    rulesToMap.map((ruleToMap) => {
      if (Array.isArray(ruleToMap.rules ? ruleToMap.rules : ruleToMap)) {
        if (ruleToMap.groupId) {
          ruleSet.push({
            operator: OR,
            groupId: ruleToMap.groupId,
            rules: [...ruleToMap.rules],
          });
        } else {
          ruleSet.push({
            operator: OR,
            rules: [...(ruleToMap.rules ? ruleToMap.rules : ruleToMap)],
          });
        }
      } else {
        if (ruleToMap.groupId) {
          simpleRules.push({
            groupId: ruleToMap.groupId,
            rules: ruleToMap.rules,
          });
        } else {
          simpleRules.push(ruleToMap);
        }
      }
    });
    if (simpleRules.length > 0) {
      ruleSet.push({ operator: OR, rules: simpleRules });
    }
  }
  return ruleSet;
};

const mapAndRuleSet = (rulesToMap) => {
  const ruleSet = [];
  const simpleRules = [];
  if (rulesToMap && rulesToMap.length > 0) {
    rulesToMap.map((ruleToMap) => {
      if (Array.isArray(ruleToMap.rules ? ruleToMap.rules : ruleToMap)) {
        if (ruleToMap.groupId) {
          ruleSet.push({
            operator: AND,
            groupId: ruleToMap.groupId,
            rules: [...ruleToMap.rules],
          });
        } else {
          ruleSet.push({
            operator: AND,
            rules: [...(ruleToMap.rules ? ruleToMap.rules : ruleToMap)],
          });
        }
      } else {
        if (ruleToMap.groupId) {
          simpleRules.push({ groupId: ruleToMap.groupId, ...ruleToMap.rules });
        } else {
          simpleRules.push(ruleToMap);
        }
      }
    });
    if (simpleRules.length > 0) {
      ruleSet.push({ operator: AND, rules: simpleRules });
    }
  }
  return ruleSet;
};

const getParenthesisRuleSet = (rules) => {
  const { orRules, andRules } = splitRulesByOperator(rules);
  return andRules.length > 0
    ? {
        operator: AND,
        rules: [...andRules, ...mapOrRuleSet(orRules)],
      }
    : mapOrRuleSet(orRules)[0];
};

const getOrRuleSet = (rules) => {
  const splittedRules = splitRulesByOperator(rules);
  return mapOrRuleSet(splittedRules.orRules);
};

const getAndRuleSet = (rules) => {
  const splittedRules = splitRulesByOperator(rules);
  return mapAndRuleSet(splittedRules.andRules);
};

const mapParenthesisAndRuleset = (rules, rulesetOperator) => {
  const splittedRules = splitRulesByParenthesisOperator(rules, rulesetOperator);
  return mapAndRuleSet(splittedRules.andRules);
};

const mapParenthesisOrRuleset = (rules, rulesetOperator) => {
  const splittedRules = splitRulesByParenthesisOperator(rules, rulesetOperator);
  return mapOrRuleSet(splittedRules.orRules);
};

const getEqualToRule = (key, value) =>
  getRule(key, EQUAL_TO, { singleValue: value });
const getEqualRule = (key, value) =>
  getRule(key, EQUAL, { singleValue: value });
const getEqualsSignRule = (key, value) =>
  getRule(key, EQUALS_SIGN, { singleValue: value });
const getAnyOfRule = (key, values) => [getRuleForAnyOf(key, values)];
const getRuleForAnyOf = (key, values) =>
  getRule(key, ANY_OF, { multiValue: removeDuplicates(values) });
const getRuleForNoneOf = (key, values) =>
  getRule(key, NONE_OF, { multiValue: removeDuplicates(values) });
const getGreaterThanOrEqualRule = (key, value) =>
  getRule(key, GREATER_THAN_OR_EQUAL_SIGN, { singleValue: value });

module.exports = {
  getConditions,
  getBenefits,
  getEqualToRule,
  getEqualRule,
  getEqualsSignRule,
  getGreaterThanOrEqualRule,
  getRule,
  getParenthesisRuleSet,
  getOrRuleSet,
  getAndRuleSet,
  getAnyOfRule,
  getRuleForAnyOf,
  getRuleForNoneOf,
  mapParenthesisOrRuleset,
  mapParenthesisAndRuleset,
};
