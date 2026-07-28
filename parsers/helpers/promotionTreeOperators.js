const {
  variables: { QUANTITY },
  operators: { IN, EQUALS_SIGN },
} = require("../../constants");
const {
  isSKUVariable,
  isHierarchyVariable,
  isCategoryVariable,
  isStyleIdVariable,
  isBrandVariable,
  isProductTypeVariable,
} = require("./variableHelper");
const { getAnyOfRule } = require("../helpers/rulesParser");
const newMapperCategory = require("../../constants/newmappercategory.json");
const { TYPE_MAPPING_PRODUCT } = require("../../config/toggles");
const type_mapping_product = TYPE_MAPPING_PRODUCT;

const existsAnySkuInConditions = (conditions) =>
  conditions.find(({ details }) =>
    details.find((detail) => isSKUVariable(detail.CONDVARIAB))
  ) != null;

const isProductHierarchyElement = (detail) =>
  isHierarchyVariable(detail.CONDVARIAB);

const isProductCategoryElement = (detail) =>
  isCategoryVariable(detail.CONDVARIAB);

const isProductElement = (detail) => isSKUVariable(detail.CONDVARIAB);

const isStyleIdElement = (detail) => isStyleIdVariable(detail.CONDVARIAB);

const isBrandElement = (detail) => isBrandVariable(detail.CONDVARIAB);

const isProductTypeElement = (detail) =>
  isProductTypeVariable(detail.CONDVARIAB);

const existsProductHierarchyInConditions = (conditions) =>
  conditions.find(({ details }) => details.find(isProductHierarchyElement)) !=
  null;

const getFixedValue = (value) => (value == null || value === 0 ? 1 : value);

const calculateQuantityDifference = (benefitDetails, conditions) => {
  const quantityBenefit = benefitDetails
    .filter(({ CONDVARIAB }) => CONDVARIAB === QUANTITY)
    .reduce((result, { CONDVALOR }) => (result += parseInt(CONDVALOR)), 0);

  const quantityConditions = conditions
    .map(({ details }) =>
      details
        .filter(({ CONDVARIAB }) => CONDVARIAB === QUANTITY)
        .reduce((result, { CONDVALOR }) => (result += parseInt(CONDVALOR)), 0)
    )
    .reduce((sum, result) => (sum += result), 0);

  return getFixedValue(quantityConditions) - getFixedValue(quantityBenefit);
};

// Mapeo con flag global, ahora incluye notin
const getElementsInConditions = (conditions, detailMatcherFunction) => [
  ...new Set(
    conditions
      .map(({ details }) =>
        details.reduce(
          (hierarchies, detail) =>
            detailMatcherFunction(detail)
              ? detail.CONDOPER === IN || detail.CONDOPER === "notin"
                ? [
                    ...hierarchies,
                    ...detail.conditions.flatMap(({ PLISCODE }) => {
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
                  ]
                : (() => {
                    const mapped = newMapperCategory[detail.CONDVALOR];
                    if (type_mapping_product === 1) {
                      return mapped
                        ? [...hierarchies, detail.CONDVALOR, mapped]
                        : [...hierarchies, detail.CONDVALOR];
                    } else if (type_mapping_product === 2) {
                      return [...hierarchies, detail.CONDVALOR];
                    } else if (type_mapping_product === 3) {
                      return mapped
                        ? [...hierarchies, mapped]
                        : [...hierarchies, detail.CONDVALOR];
                    }
                    return [...hierarchies, detail.CONDVALOR];
                  })()
              : [...hierarchies],
          []
        )
      )
      .reduce((result, hierarchies) =>
        hierarchies.length > 0 ? [...result, ...hierarchies] : [...result]
      )
  ),
];

const getProductHierarchiesInConditions = (conditions) =>
  getElementsInConditions(conditions, isProductHierarchyElement);

const existsMultipleItemSubtraction = (conditions, productHierarchyBenefit) => {
  const subtraction = [
    ...conditions
      .map(({ details }) =>
        details.reduce(
          (hierarchies, detail) =>
            isProductHierarchyElement(detail)
              ? [...hierarchies, detail]
              : [...hierarchies],
          []
        )
      )
      .reduce((result, hierarchies) =>
        hierarchies.length > 0 ? [...result, ...hierarchies] : [...result]
      ),
  ];
  const intersectionIndex = subtraction.findIndex(
    (element) =>
      element.CONDOPER === EQUALS_SIGN &&
      element.CONDVALOR === productHierarchyBenefit
  );
  if (intersectionIndex > -1) {
    subtraction.splice(intersectionIndex, 1);
  }
  return subtraction.some(
    (element) =>
      !isSKUVariable(element.CONDVARIAB) ||
      element.CONDOPER !== EQUALS_SIGN ||
      element.CONDVALOR !== productHierarchyBenefit
  );
};

const getProductCategoriesInConditions = (conditions) =>
  getElementsInConditions(conditions, isProductCategoryElement);

const getElementsInConditionsByOper = (
  conditions,
  detailMatcherFunction,
  multiValueOperator
) => [
  ...new Set(
    conditions
      .map(({ details }) =>
        details.reduce(function (elements, detail) {
          const d = {};
          d.CONDVALOR = detail.CONDVALOR;
          d.CONDOPER = detail.CONDOPER;
          return detailMatcherFunction(detail)
            ? detail.CONDOPER === multiValueOperator ||
              detail.CONDOPER === "notin"
              ? [
                  ...elements,
                  {
                    CONDOPER: detail.CONDOPER,
                    CONDVALOR: detail.conditions.flatMap(({ PLISCODE }) => {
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
                  },
                ]
              : (() => {
                  const mapped = newMapperCategory[detail.CONDVALOR];
                  if (type_mapping_product === 1) {
                    return mapped
                      ? [
                          ...elements,
                          {
                            CONDOPER: detail.CONDOPER,
                            CONDVALOR: [detail.CONDVALOR, mapped],
                          },
                        ]
                      : [...elements, d];
                  } else if (type_mapping_product === 2) {
                    return [...elements, d];
                  } else if (type_mapping_product === 3) {
                    return mapped
                      ? [
                          ...elements,
                          { CONDOPER: detail.CONDOPER, CONDVALOR: [mapped] },
                        ]
                      : [...elements, d];
                  }
                  return [...elements, d];
                })()
            : [...elements];
        }, [])
      )
      .reduce((result, elements) =>
        elements.length > 0 ? [...result, ...elements] : [...result]
      )
  ),
];

const getStyleIdsInConditionsByOper = (conditions, multiValueOperator) =>
  getElementsInConditionsByOper(
    conditions,
    isStyleIdElement,
    multiValueOperator
  );

const getBrandsInConditionsByOper = (conditions, multiValueOperator) =>
  getElementsInConditionsByOper(conditions, isBrandElement, multiValueOperator);

const getProductCategoriesInConditionsByOper = (
  conditions,
  multiValueOperator
) =>
  getElementsInConditionsByOper(
    conditions,
    isProductCategoryElement,
    multiValueOperator
  );

const getSkusInConditionsByOper = (conditions, multiValueOperator) =>
  getElementsInConditionsByOper(
    conditions,
    isProductElement,
    multiValueOperator
  );

const getProductTypeInConditionsByOper = (conditions, multiValueOperator) =>
  getElementsInConditionsByOper(
    conditions,
    isProductTypeElement,
    multiValueOperator
  );

const getSkusInConditions = (conditions) =>
  getElementsInConditions(conditions, isProductElement);

const getBrandsInConditions = (conditions) =>
  getElementsInConditions(conditions, isBrandElement);

const getStyleIdInConditions = (conditions) =>
  getElementsInConditions(conditions, isStyleIdElement);

const getStyleIdInBenefits = (benefits) =>
  getElementsInBenefits(benefits, isStyleIdElement);

const getElementsInBenefits = ({ details }, detailMatcherFunction) => [
  ...new Set(
    details.reduce(
      (skus, detail) =>
        detailMatcherFunction(detail)
          ? detail.CONDOPER === IN || detail.CONDOPER === "notin"
            ? [
                ...skus,
                ...detail.conditions.flatMap(({ PLISCODE }) => {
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
              ]
            : (() => {
                const mapped = newMapperCategory[detail.CONDVALOR];
                if (type_mapping_product === 1) {
                  return mapped
                    ? [...skus, detail.CONDVALOR, mapped]
                    : [...skus, detail.CONDVALOR];
                } else if (type_mapping_product === 2) {
                  return [...skus, detail.CONDVALOR];
                } else if (type_mapping_product === 3) {
                  return mapped
                    ? [...skus, mapped]
                    : [...skus, detail.CONDVALOR];
                }
                return [...skus, detail.CONDVALOR];
              })()
          : [...skus],
      []
    )
  ),
];
const getSkusInBenefits = (benefits) =>
  getElementsInBenefits(benefits, isProductElement);

const getBrandsInBenefits = (benefits) =>
  getElementsInBenefits(benefits, isBrandElement);

const getProductCategoriesInBenefits = (benefits) =>
  getElementsInBenefits(benefits, isProductCategoryElement);

const getRegistryDetailFixedQuantity = (details, registry) => {
  const registryDetail = details.find(
    (detail) => detail.REGCORR === registry && detail.CONDVARIAB === QUANTITY
  );
  return registryDetail ? parseInt(registryDetail.CONDVALOR) : 0;
};

const getBenefitQuantityForRegistry = ({ details }, registry) =>
  getRegistryDetailFixedQuantity(details, registry);

const getConditionQuantityForRegistry = (conditions, registry) =>
  conditions.reduce(
    (result, { details }) =>
      (result += getRegistryDetailFixedQuantity(details, registry)),
    0
  );

const skusAreEquals = (benefitSkus, conditionSkus) =>
  benefitSkus.length === conditionSkus.length &&
  benefitSkus.every((value) => conditionSkus.includes(value));

const getProductHierarchiesForRegistry = (detail) => {
  return isProductHierarchyElement(detail)
    ? detail.CONDOPER === IN || detail.CONDOPER === "notin"
      ? detail.conditions.flatMap(({ PLISCODE }) => {
          const mapped = newMapperCategory[PLISCODE];
          if (type_mapping_product === 1) {
            return mapped ? [PLISCODE, mapped] : [PLISCODE];
          } else if (type_mapping_product === 2) {
            return [PLISCODE];
          } else if (type_mapping_product === 3) {
            return mapped ? [mapped] : [PLISCODE];
          }
          return [PLISCODE];
        })
      : detail.CONDOPER === EQUALS_SIGN
      ? (() => {
          const mapped = newMapperCategory[detail.CONDVALOR];
          if (type_mapping_product === 1) {
            return mapped ? [detail.CONDVALOR, mapped] : [detail.CONDVALOR];
          } else if (type_mapping_product === 2) {
            return [detail.CONDVALOR];
          } else if (type_mapping_product === 3) {
            return mapped ? [mapped] : [detail.CONDVALOR];
          }
          return [detail.CONDVALOR];
        })()
      : []
    : [];
};

const getRepeatedRegistryForHierarchy = (benefits, conditions) => {
  const skuInBenefitsWithRegistry = benefits.details
    .map((detail) => ({
      registry: detail.REGCORR,
      skus: getProductHierarchiesForRegistry(detail),
    }))
    .filter(({ skus }) => skus.length > 0);
  const skuInConditionsWithRegistry = conditions
    .reduce(
      (result, { details }) => [
        ...result,
        ...details.map((detail) => ({
          registry: detail.REGCORR,
          skus: getProductHierarchiesForRegistry(detail),
        })),
      ],
      []
    )
    .filter(({ skus }) => skus.length > 0);
  return skuInBenefitsWithRegistry.reduce((result, skusWithRegistry) => {
    const skusInSameRegistry = skuInConditionsWithRegistry.find(
      (conditionsSku) =>
        skusAreEquals(skusWithRegistry.skus, conditionsSku.skus)
    );
    return skusInSameRegistry
      ? [
          ...result,
          {
            benefitRegistry: skusWithRegistry.registry,
            conditionRegistry: skusInSameRegistry.registry,
          },
        ]
      : [...result];
  }, []);
};

const getQuantityDifferenceForAllRepeatedHierarchies = (
  benefits,
  conditions
) => {
  const registriesForRepeatedSKUs = getRepeatedRegistryForHierarchy(
    benefits,
    conditions
  );
  return registriesForRepeatedSKUs.map(
    ({ benefitRegistry, conditionRegistry }) => {
      return {
        quantity:
          getFixedValue(
            getConditionQuantityForRegistry(conditions, conditionRegistry)
          ) -
          getFixedValue(
            getBenefitQuantityForRegistry(benefits, benefitRegistry)
          ),
        benefitRegistry,
        conditionRegistry,
      };
    }
  );
};

const existsAnyValueFromList = (benefits, filteredDetail) => {
  const benefitCategory = benefits.details.find(
    (detail) =>
      detail.CONDVARIAB === filteredDetail.CONDVARIAB &&
      detail.CONDVALOR === filteredDetail.CONDVALOR &&
      detail.conditions.length ===
        filteredDetail.conditions.filter(
          (condition) => condition.CONDCORR == detail.CONDCORR
        ).length
  );

  const benefitSkus = benefitCategory
    ? benefitCategory.conditions.map((condition) => condition.PLISCODE)
    : null;
  return (
    benefitCategory &&
    filteredDetail.conditions
      .filter((condition) => condition.CONDCORR == benefitCategory.CONDCORR)
      .every((condition) => benefitSkus.includes(condition.PLISCODE))
  );
};

const getRuleListForEmbeddedConditionsAndVariable = (
  benefits,
  filteredDetails,
  variable
) => {
  const detailList = filteredDetails.reduce(
    (result, detailObj) => [
      ...result,
      ...detailObj.conditions.flatMap(({ PLISCODE }) => {
        // Aplica mapeo solo si el detalle es categoría
        if (isCategoryVariable(detailObj.CONDVARIAB)) {
          const mapped = newMapperCategory[PLISCODE];
          if (type_mapping_product === 1) {
            return mapped ? [PLISCODE, mapped] : [PLISCODE];
          } else if (type_mapping_product === 2) {
            return [PLISCODE];
          } else if (type_mapping_product === 3) {
            return mapped ? [mapped] : [PLISCODE];
          }
          return [PLISCODE];
        }
        // Para otras variables, solo el valor original
        return [PLISCODE];
      }),
    ],
    []
  );
  const ruleSetList = getAnyOfRule(variable, detailList);

  return !existsAnyValueFromList(benefits, filteredDetails[0])
    ? ruleSetList
    : [];
};

const countProductHierarchiesInConditions = (conditions) =>
  conditions.reduce(
    (skuQuantity, condition) =>
      skuQuantity + condition.details.filter(isProductHierarchyElement).length,
    0
  );

module.exports = {
  existsAnySkuInConditions,
  existsProductHierarchyInConditions,
  calculateQuantityDifference,
  getProductHierarchiesInConditions,
  getProductCategoriesInConditions,
  getProductCategoriesInConditionsByOper,
  getStyleIdsInConditionsByOper,
  getBrandsInConditionsByOper,
  getProductCategoriesInBenefits,
  getSkusInConditions,
  getSkusInConditionsByOper,
  getSkusInBenefits,
  getQuantityDifferenceForAllRepeatedHierarchies,
  getFixedValue,
  existsMultipleItemSubtraction,
  isProductHierarchyElement,
  isProductCategoryElement,
  getRuleListForEmbeddedConditionsAndVariable,
  countProductHierarchiesInConditions,
  getProductTypeInConditionsByOper,
  getBrandsInBenefits,
  getBrandsInConditions,
  getStyleIdInBenefits,
  getStyleIdInConditions,
};
