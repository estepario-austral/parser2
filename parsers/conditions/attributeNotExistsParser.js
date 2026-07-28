const { getAnyOfRule } = require("../helpers/rulesParser");
const {
  headers: { ATTRIBUTE_NOT_EXISTS },
  keys: {
    CATALOG_CATEGORY_ID,
    CATALOG_VARIANT_ID,
    CATALOG_STYLE_ID,
    CATALOG_PRODUCT_TYPE,
  },
  operators: { IN, EQUALS_SIGN },
} = require("../../constants");
const {
  isCategoryVariable,
  isSKUVariable,
  isStyleIdVariable,
  isProductTypeVariable,
} = require("../helpers/variableHelper");
const {
  isEnabled,
  ENABLE_PARENTHESES_LOGIC,
} = require("../../utilities/togglesHandler");
const newMapperCategory = require("../../constants/newmappercategory.json");
const { TYPE_MAPPING_PRODUCT } = require("../../config/toggles");
const type_mapping_product = TYPE_MAPPING_PRODUCT;

// Exclusion mapeo con flag
const getExclusionsByVariableAndOperator = ({
  details,
  comparator,
  variable,
}) => {
  const filteredDetails = details.filter(
    (detail) =>
      comparator(detail.CONDVARIAB) &&
      (detail.CONDOPER === EQUALS_SIGN || detail.CONDOPER === IN)
  );
  const exclusionVariables = [];
  filteredDetails.reduce(
    (result, details) =>
      details.CONDOPER === IN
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

const getParenthesisExclusions = (details) => {
  const getDetails = (details, comparator, variable) => {
    const conditions = [];
    const filterDetails = details.filter(
      (detail) =>
        (detail.CONDOPER === IN || detail.CONDOPER === EQUALS_SIGN) &&
        comparator(detail.CONDVARIAB)
    );

    filterDetails.forEach((detail) => {
      if (detail.CONDOPER === IN) {
        conditions.push(...detail.conditions);
      } else if (detail.CONDOPER === EQUALS_SIGN) {
        conditions.push(detail.CONDVALOR);
      }
    });

    return filterDetails.length > 0
      ? filterDetails[0].CONDOPER === IN
        ? getExclusionsByVariableAndOperator({
            details: [{ ...filterDetails[0], conditions }],
            comparator,
            variable,
          })
        : filterDetails[0].CONDOPER === EQUALS_SIGN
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
    ...getDetails(details, isStyleIdVariable, CATALOG_STYLE_ID),
    ...getDetails(details, isProductTypeVariable, CATALOG_PRODUCT_TYPE),
  ];
};

const getExclusionRules = (conditions) =>
  Promise.resolve(
    conditions
      .reduce((result, { header, details }) => {
        return header.ACCCODE === ATTRIBUTE_NOT_EXISTS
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
                  comparator: isStyleIdVariable,
                  variable: CATALOG_STYLE_ID,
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
  getExclusionRules,
};
