import { API_BASE_URL } from '../config/api';
import type {
  GeneratedRecipeResponse,
  IngredientSuggestionsResponse,
  IngredientCategory,
  IngredientSubstitution,
  MeasurementSystem,
  RecipeMatchFilters,
  RecipeMatchResponse,
  SavedRecipe,
  SavedRecipeCreate,
} from '../types/recipes';

type ApiErrorResponse = {
  detail?: string;
};

const FASTAPI_CONNECTION_MESSAGE =
  `Could not reach FastAPI at ${API_BASE_URL}. Make sure the backend is running and your device can access that address.`;

async function readJson<T>(response: Response): Promise<T> {
  let data: T | ApiErrorResponse;
  let responseText = '';

  try {
    responseText = await response.text();
    data = JSON.parse(responseText) as T | ApiErrorResponse;
  } catch {
    throw new Error(
      `FastAPI returned HTTP ${response.status} with a response the app could not read.`,
    );
  }

  if (!response.ok) {
    const errorData = data as ApiErrorResponse;

    throw new Error(
      errorData.detail
        ? errorData.detail
        : `Backend returned HTTP ${response.status}.`,
    );
  }

  return data as T;
}

export async function requestJson<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, options);

    return await readJson<T>(response);
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error &&
        /failed to fetch|network request failed|load failed/i.test(
          error.message,
        ))
    ) {
      throw new Error(FASTAPI_CONNECTION_MESSAGE);
    }

    throw error;
  }
}

export async function matchRecipe(
  ingredients: string[],
  filters: RecipeMatchFilters = {},
): Promise<RecipeMatchResponse> {
  return requestJson<RecipeMatchResponse>('/recipes/match', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ingredients, ...filters }),
  });
}

export async function generateRecipeWithAi(
  ingredients: string[],
  filters: RecipeMatchFilters = {},
): Promise<GeneratedRecipeResponse> {
  return requestJson<GeneratedRecipeResponse>('/recipes/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ingredients, ...filters }),
  });
}

export async function getIngredientSuggestions(
  query: string,
): Promise<IngredientSuggestionsResponse> {
  const encodedQuery = encodeURIComponent(query);
  return requestJson<IngredientSuggestionsResponse>(
    `/ingredients/suggestions?q=${encodedQuery}`,
  );
}

export async function getIngredientCategories(): Promise<IngredientCategory[]> {
  return requestJson<IngredientCategory[]>('/ingredients/categories');
}

export async function getIngredientSubstitutions(
  ingredientName: string,
  excludedWarningTags: string[] = [],
  measurementSystem: MeasurementSystem = 'metric',
): Promise<IngredientSubstitution[]> {
  const params = new URLSearchParams();
  params.append('measurement_system', measurementSystem);

  excludedWarningTags.forEach((tag) => {
    params.append('excluded_warning_tags', tag);
  });

  const queryString = params.toString();

  return requestJson<IngredientSubstitution[]>(
    `/ingredients/${encodeURIComponent(ingredientName)}/substitutions${
      queryString ? `?${queryString}` : ''
    }`,
  );
}

export async function saveRecipe(
  recipe: SavedRecipeCreate,
): Promise<SavedRecipe> {
  return requestJson<SavedRecipe>('/recipes/saved', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(recipe),
  });
}

export async function getSavedRecipes(): Promise<SavedRecipe[]> {
  return requestJson<SavedRecipe[]>('/recipes/saved');
}

export async function deleteSavedRecipe(recipeId: number): Promise<void> {
  await requestJson<{ message: string }>(`/recipes/saved/${recipeId}`, {
    method: 'DELETE',
  });
}
