const { v5: uuidv5 } = require("uuid");
const { format } = require("../utilities/stringUtil");
const { arraysEqualUnordered } = require("../utilities/arrayEqualUnordered");
const { getUUID } = require("../utilities/attributesHandler");
const {
  offers: {
    MULTI_BENEFIT_DISCOUNT_OFFER_VALUE,
    BXGY_DISCOUNT_OFFER_VALUE,
    ITEM_DISCOUNT_OFFER_VALUE,
  },
  keys: { OFFER_TYPE_KEY },
} = require("../constants/index");
const { AND } = require("../constants/operators");
const { getEqualToRule } = require("./helpers/rulesParser");
const {
  exceptionMessages: {
    invalidPromotion: { multiBenefitsBxgyOfferType },
  },
} = require("../constants/resources.json");

const getOfferType = () =>
  getEqualToRule(OFFER_TYPE_KEY, MULTI_BENEFIT_DISCOUNT_OFFER_VALUE);

function getActionGroupStructure(id) {
  return {
    rules: [],
    offers: {
      rules: [],
    },
    groupId: uuidv5(id, uuidv5.URL),
    operator: AND,
  };
}

function prepareActionGroups(promotionList, panguiUserCode) {
  const groups = promotionList.map(({ actions: { offers, ruleset } }, i) => {
    // Aceptar BXGY discount o Item discount (para BXGY con 100% de descuento convertido a fixed price $0)
    const isBXGYofferType = offers.rules.find(
      ({ value: { singleValue } }) =>
        singleValue === BXGY_DISCOUNT_OFFER_VALUE ||
        singleValue === ITEM_DISCOUNT_OFFER_VALUE
    );
    if (!isBXGYofferType)
      throw new Error(format(multiBenefitsBxgyOfferType, panguiUserCode));
    const actionRuleSetRules = getActionGroupStructure(
      `${panguiUserCode}-group-${i}`
    );
    actionRuleSetRules.offers.rules = [
      ...offers.rules.filter(({ key }) => key !== getUUID(OFFER_TYPE_KEY)),
    ];
    actionRuleSetRules.rules = [...(ruleset.rules || [])];
    actionRuleSetRules.operator = ruleset.operator;
    return actionRuleSetRules;
  });
  return groups;
}

function getMultiBenefitConditionRule(conditionArr) {
  let condition = conditionArr[0].ruleset.rules;

  for (let i = 1; i < conditionArr.length; i++) {
    let newConditions = [];

    condition.forEach((conditionRuleA) => {
      conditionArr[i].ruleset.rules.forEach((conditionRuleB) => {
        if (
          conditionRuleA.key === conditionRuleB.key &&
          conditionRuleA.operator === conditionRuleB.operator &&
          conditionRuleA.value.singleValue ===
            conditionRuleB.value.singleValue &&
          arraysEqualUnordered(
            conditionRuleA.value.multiValue || [],
            conditionRuleB.value.multiValue || []
          )
        ) {
          newConditions.push(conditionRuleA);
        }
      });
    });

    condition = newConditions;
  }

  return condition;
}

function getMultiBenefitActionAndConditionRule(promotionList, rootOperator) {
  const { panguiUserCode } = promotionList[0];
  const mbAction = {
    actions: {
      ruleset: {
        rules: [...prepareActionGroups(promotionList, panguiUserCode)],
        groupId: uuidv5(panguiUserCode, uuidv5.URL),
        operator: rootOperator,
      },
      offers: {
        rules: [getOfferType()],
        operator: AND,
      },
      exclusions: {},
    },
  };
  const conditionArr = promotionList.map(({ conditions }) => conditions);

  const multiBenefitPromotion = {
    ...promotionList[0],
    actions: mbAction.actions,
    conditions: {
      ...promotionList[0].conditions,
      ruleset: {
        ...promotionList[0].conditions.ruleset,
        rules: getMultiBenefitConditionRule(conditionArr),
      },
    },
    multiBenefitPromotion: true,
  };
  return multiBenefitPromotion;
}

module.exports = {
  getMultiBenefitActionAndConditionRule,
};
