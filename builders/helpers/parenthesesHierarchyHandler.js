const {
  headers: { FOR_EVERY_ITEM_HEADER },
  logicalValues: { OR_VALUE },
  operators: { EQUALS_SIGN, EQUAL_TO, ANY_OF, OR, AND },
  keys: {
    CATALOG_CATEGORY_ID,
    CATALOG_VARIANT_ID,
    CATALOG_BRAND_ID,
    CATALOG_PRODUCT_TYPE,
    CATALOG_STYLE_ID,
    CATALOG_SEASON_NAME,
  },
} = require("../../constants");
const {
  isCategoryVariable,
  isSKUVariable,
  isBrandVariable,
  isProductTypeVariable,
  isStyleIdVariable,
  isSeasonVariable,
} = require("../../parsers/helpers/variableHelper");
const { getEqualToRule } = require("../../parsers/helpers/rulesParser");
const newMapperCategory = require("../../constants/newmappercategory.json");
const { TYPE_MAPPING_PRODUCT } = require("../../config/toggles");
const type_mapping_product = TYPE_MAPPING_PRODUCT;

const {
  isEnabled,
  ENABLE_PARENTHESES_LOGIC,
} = require("../../utilities/togglesHandler");

const { needsParenthesesLogic } = require("../../utilities/parenthesesHandler");

const getRuleListForDetailsAndVariable = (details, ruleVariable) =>
  details.flatMap((detailElement) => {
    const mapped = newMapperCategory[detailElement.CONDVALOR];
    if (type_mapping_product === 1) {
      return mapped
        ? [
            getEqualToRule(ruleVariable, detailElement.CONDVALOR),
            getEqualToRule(ruleVariable, mapped),
          ]
        : [getEqualToRule(ruleVariable, detailElement.CONDVALOR)];
    } else if (type_mapping_product === 2) {
      return [getEqualToRule(ruleVariable, detailElement.CONDVALOR)];
    } else if (type_mapping_product === 3) {
      return mapped
        ? [getEqualToRule(ruleVariable, mapped)]
        : [getEqualToRule(ruleVariable, detailElement.CONDVALOR)];
    }
    return [getEqualToRule(ruleVariable, detailElement.CONDVALOR)];
  });

const cleanHierarchyArray = (hierarchyArray, filteredConditions) => {
  const cleanHierarchyArray = [];
  let innerHierarchyArray = JSON.parse(JSON.stringify(hierarchyArray));
  filteredConditions.forEach(({ details }) => {
    details.forEach((detail) => {
      if (detail.CONDOPER === EQUALS_SIGN && detail.conditions.length == 0) {
        detail.conditions.push({ PLISCODE: detail.CONDVALOR });
      }
      const detailOperator =
        detail.CONDOPER === EQUALS_SIGN ? EQUAL_TO : ANY_OF;
      detail.conditions.forEach((conditionItem) => {
        const hierarchyElement = innerHierarchyArray.find((hierarchyRule) => {
          return hierarchyRule.value == conditionItem.PLISCODE;
        });
        innerHierarchyArray = innerHierarchyArray.filter(
          (hierarchyRule) =>
            hierarchyRule.value != conditionItem.PLISCODE ||
            hierarchyElement.group != hierarchyRule.group
        );
        if (hierarchyElement !== undefined) {
          hierarchyElement.operator = detailOperator;
          hierarchyElement.isSingleValue =
            detailOperator === EQUAL_TO ? true : false;
          cleanHierarchyArray.push(hierarchyElement);
        }
      });
    });
  });
  return cleanHierarchyArray;
};

const getSingleRule = (details, comparator, variable) => {
  const filteredDetails = details.filter(
    (detail) => comparator(detail.CONDVARIAB) && detail.CONDOPER === EQUALS_SIGN
  );
  return filteredDetails.length > 0
    ? getRuleListForDetailsAndVariable(filteredDetails, variable)
    : [];
};

const checkConditionValue = (value, condition) => {
  if (value.multiValue != null) {
    return value.multiValue.includes(condition.PLISCODE);
  } else {
    return value.singleValue == condition.PLISCODE;
  }
};

const rearrangeRulesInStructure = (hierarchyArray, structure) => {
  const maxHierarchyLevel = Math.max(
    ...hierarchyArray.map((hierarchyObject) => hierarchyObject.hierarchy)
  );
  let actualGroupLevel = Math.min(
    ...hierarchyArray.map((hierarchyObject) => hierarchyObject.group)
  );
  let actualHierarchyLevel =
    hierarchyArray.length == 0 ? 0 : hierarchyArray[0].hierarchy;
  const counterArray = [0]; //Initial counter for base structure array
  for (let i = 0; i < maxHierarchyLevel; i++) {
    counterArray.push(0);
  }
  hierarchyArray.forEach((hierarchyObject) => {
    let structureReference = structure;
    if (actualGroupLevel != hierarchyObject.group) {
      if (actualHierarchyLevel < hierarchyObject.hierarchy) {
        counterArray[actualHierarchyLevel]++;
      } else {
        counterArray[hierarchyObject.hierarchy]++;
      }
      for (let f = actualHierarchyLevel + 1; f < counterArray.length; f++) {
        counterArray[f] = 0;
      }

      actualGroupLevel = hierarchyObject.group;
      actualHierarchyLevel = hierarchyObject.hierarchy;
    }

    for (let i = 0; i <= hierarchyObject.hierarchy; i++) {
      if (i == hierarchyObject.hierarchy) {
        structureReference = structureReference[counterArray[i]];
      } else {
        structureReference = structureReference[counterArray[i]].rules;
      }
    }

    const valueRule = {
      key: hierarchyObject.jsonKey,
      operator: hierarchyObject.operator,
      value: {
        multiValue: new Array(hierarchyObject.value),
      },
    };

    if (
      hierarchyObject.isSingleValue === true ||
      hierarchyObject.operator === EQUAL_TO
    ) {
      valueRule.value = {
        singleValue: hierarchyObject.value,
      };
    }

    if (structureReference.operator == null) {
      let value = {
        multiValue: new Array(hierarchyObject.value),
      };
      if (
        hierarchyObject.isSingleValue === true ||
        hierarchyObject.operator === EQUAL_TO
      ) {
        value = {
          singleValue: hierarchyObject.value,
        };
      }

      structureReference.key = hierarchyObject.jsonKey;
      structureReference.operator = hierarchyObject.operator;
      structureReference.value = value;
      delete structureReference.rules;
    } else if (structureReference.rules != null) {
      structureReference.rules.push(valueRule);
    } else if (
      structureReference.value != null &&
      structureReference.value.multiValue != null
    ) {
      structureReference.value.multiValue.push(hierarchyObject.value);
    }
  });

  return structure;
};

const createOperatorStructure = (conditions) => {
  const operatorsStack = [];
  const operatorsReferenceStack = [];
  const filteredConditions = conditions.filter(
    (condition) => condition.header.ACCCODE == FOR_EVERY_ITEM_HEADER
  );
  for (let i = 0; i < filteredConditions.length; i++) {
    let detailsCopy = filteredConditions[i].details.filter(
      (eachDetail) =>
        isCategoryVariable(eachDetail.CONDVARIAB) ||
        isSKUVariable(eachDetail.CONDVARIAB) ||
        isBrandVariable(eachDetail.CONDVARIAB) ||
        isStyleIdVariable(eachDetail.CONDVARIAB) ||
        isSeasonVariable(eachDetail.CONDVARIAB)
    );
    for (let j = 0; j < detailsCopy.length; j++) {
      const detail = detailsCopy[j];
      const openedParentheses = Number(detail.CONDPAREINI) || 0;
      const closedParentheses = Number(detail.CONDPAREFIN) || 0;
      const isFirstIteration = operatorsStack.length == 0;

      if (isFirstIteration) {
        for (let h = openedParentheses; h > 0; h--) {
          const parenthesesGroup = {
            rules: [],
          };
          operatorsStack.length == 0
            ? operatorsStack.push(parenthesesGroup)
            : operatorsReferenceStack[
                operatorsReferenceStack.length - 1
              ].rules.push(parenthesesGroup);
          operatorsReferenceStack.push(parenthesesGroup);
        }
      }

      if (
        operatorsReferenceStack[operatorsReferenceStack.length - 1].operator ==
          null &&
        detail.CONDLOGIC != null
      ) {
        operatorsReferenceStack[operatorsReferenceStack.length - 1].operator =
          detail.CONDLOGIC == OR_VALUE ? OR : AND;
      }

      if (!isFirstIteration) {
        for (let h = openedParentheses; h > 0; h--) {
          const parenthesesGroup = {
            rules: [],
          };
          operatorsStack.length == 0
            ? operatorsStack.push(parenthesesGroup)
            : operatorsReferenceStack[
                operatorsReferenceStack.length - 1
              ].rules.push(parenthesesGroup);
          operatorsReferenceStack.push(parenthesesGroup);
        }
      }

      for (let h = closedParentheses; h > 0; h--) {
        if (operatorsReferenceStack.length > 0) {
          if (
            operatorsReferenceStack[operatorsReferenceStack.length - 1].rules !=
              null &&
            operatorsReferenceStack[operatorsReferenceStack.length - 1].rules
              .length > 0 &&
            operatorsReferenceStack[operatorsReferenceStack.length - 1]
              .operator == null
          ) {
            operatorsReferenceStack[
              operatorsReferenceStack.length - 1
            ].operator = OR;
          }
          operatorsReferenceStack.pop();
        }
      }
    }
  }
  return operatorsStack;
};

const generateParenthesesHierarchy = (ruleset, conditions) => {
  let parenthesesCounter = 0;
  let hierarchyArray = [];
  let rulesetIterable = JSON.parse(JSON.stringify(ruleset));
  let groupCounter = 1;
  const filteredConditions = conditions.filter(
    (condition) => condition.header.ACCCODE == FOR_EVERY_ITEM_HEADER
  );
  filteredConditions.forEach(({ details }) => {
    details.forEach((detail) => {
      if (detail.CONDOPER === EQUALS_SIGN && detail.conditions.length == 0) {
        detail.conditions.push({ PLISCODE: detail.CONDVALOR });
      }
      const openedParentheses = Number(detail.CONDPAREINI) || 0;
      const closedParentheses = Number(detail.CONDPAREFIN) || 0;
      if (openedParentheses > 1) {
        parenthesesCounter += openedParentheses - 1;
      }
      detail.conditions.forEach((conditionItem) =>
        rulesetIterable.find((rulesetObject) => {
          let isSingleValue = false;
          const foundCode =
            rulesetObject.operator != "OR" && rulesetObject.operator != "AND"
              ? checkConditionValue(rulesetObject.value, conditionItem)
                ? rulesetObject
                : undefined
              : rulesetObject.rules.find(({ value }) => {
                  if (value.multiValue != null) {
                    isSingleValue = false;
                    return value.multiValue.includes(conditionItem.PLISCODE);
                  } else {
                    isSingleValue = true;
                    return value.singleValue == conditionItem.PLISCODE;
                  }
                });
          foundCode !== undefined
            ? hierarchyArray.push({
                jsonKey: foundCode.key,
                value: conditionItem.PLISCODE,
                operator: foundCode.operator,
                hierarchy: parenthesesCounter,
                group: groupCounter,
                isSingleValue: isSingleValue,
              })
            : foundCode;
        })
      );
      if (closedParentheses > 0) {
        groupCounter += 1;
      }
      if (closedParentheses > 1) {
        parenthesesCounter -= closedParentheses - 1;
      }
    });
  });
  return hierarchyArray.length > 0
    ? rearrangeRulesInStructure(
        cleanHierarchyArray(hierarchyArray, filteredConditions),
        createOperatorStructure(conditions)
      )
    : ruleset;
};

const checkParenthesesHierarchy = async (ruleset, conditions) => {
  if (
    isEnabled(ENABLE_PARENTHESES_LOGIC) &&
    needsParenthesesLogic(conditions)
  ) {
    const details = conditions
      .filter((condition) => condition.header.ACCCODE == FOR_EVERY_ITEM_HEADER)
      .reduce(
        (prevCondition, condition) => {
          return [...prevCondition.details, ...condition.details];
        },
        { details: [] }
      );

    const filteredRuleset = [
      ...ruleset.rules.filter(
        (item) =>
          item.operator != null &&
          (item.operator == "OR" || item.operator == "AND")
      ),
      ...getSingleRule(details, isCategoryVariable, CATALOG_CATEGORY_ID),
      ...getSingleRule(details, isSKUVariable, CATALOG_VARIANT_ID),
      ...getSingleRule(details, isBrandVariable, CATALOG_BRAND_ID),
      ...getSingleRule(details, isProductTypeVariable, CATALOG_PRODUCT_TYPE),
      ...getSingleRule(details, isStyleIdVariable, CATALOG_STYLE_ID),
      ...getSingleRule(details, isSeasonVariable, CATALOG_SEASON_NAME),
    ];

    const complementaryRuleset = ruleset.rules.filter((item) => {
      let foundRule = false;
      filteredRuleset.forEach((existingItem) => {
        const existingRule =
          typeof item.value == "object" && item.operator == null
            ? item.value.singleValue == existingItem.value.singleValue &&
              item.value.multiValue == existingItem.value.multiValue &&
              item.key == existingItem.key
            : JSON.stringify(item.value) ==
                JSON.stringify(existingItem.value) &&
              item.key == existingItem.key;

        existingRule === true ? (foundRule = existingRule) : foundRule;
      });
      return !foundRule;
    });

    if (filteredRuleset.length > 0) {
      ruleset.rules = [
        ...generateParenthesesHierarchy(filteredRuleset, conditions),
        ...complementaryRuleset,
      ];
    }
  }
  return Promise.resolve(ruleset);
};

module.exports = {
  checkParenthesesHierarchy,
};
