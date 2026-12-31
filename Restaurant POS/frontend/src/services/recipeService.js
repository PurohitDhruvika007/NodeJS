import api from "./api";

const getRecipes = async (filters = {}) => {
    const response = await api.get("/recipes", {
        params: filters
    });

    return response.data;
};

const getRecipeById = async (recipeId) => {
    const response = await api.get(`/recipes/${recipeId}`);

    return response.data;
};

const createRecipe = async (recipeData) => {
    const response = await api.post("/recipes", recipeData);

    return response.data;
};

const updateRecipe = async (recipeId, recipeData) => {
    const response = await api.put(
        `/recipes/${recipeId}`,
        recipeData
    );

    return response.data;
};

const deleteRecipe = async (recipeId) => {
    const response = await api.delete(`/recipes/${recipeId}`);

    return response.data;
};

const recipeService = {
    getRecipes,
    getRecipeById,
    createRecipe,
    updateRecipe,
    deleteRecipe
};

export default recipeService;