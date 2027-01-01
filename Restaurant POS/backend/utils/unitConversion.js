
const UNIT_GROUPS = {
    weight: {
        mg: 0.000001,
        g: 0.001,
        kg: 1,
        quintal: 100,
        tonne: 1000
    },

    volume: {
        ml: 0.001,
        litre: 1
    },

    quantity: {
        piece: 1,
        dozen: 12
    }
};

export const normalizeUnit = (unit) =>
    String(unit || "").trim().toLowerCase();

export const getStandardConversionFactor = (
    stockUnit,
    recipeUnit
) => {
    const stock = normalizeUnit(stockUnit);
    const recipe = normalizeUnit(recipeUnit);

    if (!stock || !recipe) return null;

    if (stock === recipe) return 1;

    for (const group of Object.values(UNIT_GROUPS)) {
        const stockValue = group[stock];
        const recipeValue = group[recipe];

        if (
            Number.isFinite(stockValue) &&
            Number.isFinite(recipeValue)
        ) {
            return stockValue / recipeValue;
        }
    }

    return null;
};

// Returns the number of recipe units in one stock unit.
export const getIngredientConversionFactor = (
    inventory,
    recipeUnit
) => {
    const stockUnit = normalizeUnit(inventory?.unit);
    const selectedUnit = normalizeUnit(recipeUnit);

    if (!stockUnit || !selectedUnit) return null;

    const standardFactor = getStandardConversionFactor(
        stockUnit,
        selectedUnit
    );

    if (standardFactor !== null) {
        return standardFactor;
    }

    // Custom conversions, such as packet -> slices.
    const conversion = inventory?.conversion || {};

    if (!conversion.enabled) return null;

    const matchingUnit = (conversion.units || []).find(
        (item) => normalizeUnit(item.unit) === selectedUnit
    );

    if (matchingUnit) {
        const quantity = Number(matchingUnit.quantity);

        return Number.isFinite(quantity) && quantity > 0
            ? quantity
            : null;
    }

    // Legacy single conversion support.
    if (normalizeUnit(conversion.recipeUnit) === selectedUnit) {
        const quantity = Number(conversion.quantity);

        return Number.isFinite(quantity) && quantity > 0
            ? quantity
            : null;
    }

    return null;
};

// Returns all standard units related to a stock unit.
export const getStandardRecipeUnits = (stockUnit) => {
    const stock = normalizeUnit(stockUnit);

    if (!stock) return [];

    for (const group of Object.values(UNIT_GROUPS)) {
        if (Object.prototype.hasOwnProperty.call(group, stock)) {
            return Object.keys(group);
        }
    }

    return [stock];
};

// Returns stock unit plus all available recipe units.
export const getAvailableRecipeUnits = (inventory) => {
    const stockUnit = normalizeUnit(inventory?.unit);

    if (!stockUnit) return [];

    const standardUnits = getStandardRecipeUnits(stockUnit);

    const conversion = inventory?.conversion || {};

    const customUnits = conversion.enabled
        ? [
            ...(conversion.units || []).map((item) =>
                normalizeUnit(item.unit)
            ),
            normalizeUnit(conversion.recipeUnit)
        ].filter(Boolean)
        : [];

    return [
        ...new Set([
            stockUnit,
            ...standardUnits,
            ...customUnits
        ])
    ];
};

export default {
    normalizeUnit,
    getStandardConversionFactor,
    getIngredientConversionFactor,
    getStandardRecipeUnits,
    getAvailableRecipeUnits
};
