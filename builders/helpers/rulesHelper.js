const getCleanRules = (rules) =>
  [...new Set(rules.map((rule) => JSON.stringify(rule)))].map((rule) =>
    JSON.parse(rule)
  );

const getCleanRuleForList = (exclusionRules) => {
  const duplicateKeys = exclusionRules
    .map((exclusionRule) => exclusionRule.key)
    .filter((item, index, keys) => keys.indexOf(item) !== index);

  if (duplicateKeys.length > 0) {
    duplicateKeys.forEach((key) => {
      let value = [];
      let mergeRule;
      exclusionRules.forEach((rule, index) => {
        if (key === rule.key) {
          value = [...value, ...rule.value.multiValue];
          mergeRule = {
            ...rule,
            value: { multiValue: [...new Set(value)] },
          };
          delete exclusionRules[index];
        }
      });
      exclusionRules.push(mergeRule);
    });
    return exclusionRules.filter((rule) => rule !== null);
  }
  return exclusionRules;
};

module.exports = { getCleanRules, getCleanRuleForList };
