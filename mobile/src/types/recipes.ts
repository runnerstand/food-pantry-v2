export type Recipe = {
  id: number;
  title: string;
  ingredients: string[];
  ingredient_measurements?: IngredientMeasurement[];
  instructions: string[];
  cooking_time_minutes: number;
};

export type AllergenTag =
  | 'nuts'
  | 'peanuts'
  | 'legumes'
  | 'soy'
  | 'dairy'
  | 'eggs'
  | 'gluten'
  | 'seafood'
  | 'shellfish'
  | 'sesame';

export type DietaryRestriction =
  | 'dairy'
  | 'egg'
  | 'soy'
  | 'nuts'
  | 'gluten'
  | 'seafood'
  | 'shellfish'
  | 'sesame'
  | 'legumes';

export type MeasurementSystem = 'metric' | 'us';

export type IngredientMeasurement = {
  original_text: string;
  text: string;
  original_quantity?: number | null;
  original_unit?: string | null;
  converted_quantity?: number | null;
  converted_unit?: string | null;
};

export type IngredientCategory = {
  name: string;
  category: string;
  tags: AllergenTag[];
};

export type SavedRecipe = Omit<Recipe, 'id'> & {
  id: number;
  missing_ingredients: string[];
  created_at?: string;
};

export type SavedRecipeCreate = Omit<SavedRecipe, 'id' | 'created_at'>;

export type CommunityPost = {
  id: number;
  creator_id: string;
  creator_name: string;
  title: string;
  ingredients_json: string[];
  caption: string;
  created_at: string;
  updated_at: string;
};

export type CommunityPostCreate = {
  title: string;
  ingredients: string[];
  caption: string;
};

export type CommunityPostUpdate = CommunityPostCreate;

export type CommunityComment = {
  id: number;
  post_id: number;
  creator_id: string;
  creator_name: string;
  comment_text: string;
  created_at: string;
  updated_at: string;
};

export type CommunityCommentCreate = {
  comment_text: string;
};

export type CommunityCommentUpdate = CommunityCommentCreate;

export type IngredientSubstitution = {
  original_ingredient: string;
  alternative_ingredient: string;
  alternative_measurement?: IngredientMeasurement | null;
  note: string;
  warning_tags: AllergenTag[];
  dietary_tags: string[];
};

export type SelectedSubstitution = {
  original_ingredient: string;
  alternative_ingredient: string;
};

export type RecipeMatchResult = {
  notice?: string;
  recipe: Recipe;
  generated_by_ai?: boolean;
  matched_ingredients: string[];
  missing_ingredients: string[];
  match_percentage: number;
  warning_tags: AllergenTag[];
};

export type RecipeMatchResponse = {
  recipe: Recipe | null;
  matched_ingredients: string[];
  missing_ingredients: string[];
  match_percentage: number;
  message?: string;
  results: RecipeMatchResult[];
  warning_tags: AllergenTag[];
};

export type RecipeMatchFilters = {
  max_cooking_time_minutes?: number;
  max_missing_ingredients?: number;
  excluded_warning_tags?: DietaryRestriction[];
  selected_substitutions?: SelectedSubstitution[];
  measurement_system?: MeasurementSystem;
};

export type GeneratedRecipeResponse = {
  title: string;
  ingredients: string[];
  ingredient_measurements?: IngredientMeasurement[];
  missing_ingredients: string[];
  instructions: string[];
  cooking_time_minutes: number;
  warning_tags: AllergenTag[];
  generated_by_ai: boolean;
  retrieval_fallback_reason?: string;
};

export type IngredientSuggestionsResponse = string[];
