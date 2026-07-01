import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { IngredientForm } from './src/components/IngredientForm';
import { IngredientList } from './src/components/IngredientList';
import {
  CommunityCreateScreen,
  CommunityFeedScreen,
} from './src/components/CommunityScreen';
import { RecipeResult } from './src/components/RecipeResult';
import { RecipeResultsList } from './src/components/RecipeResultsList';
import { SavedRecipeDetailScreen } from './src/components/SavedRecipeDetailScreen';
import { SavedRecipesScreen } from './src/components/SavedRecipesScreen';
import {
  deleteSavedRecipe,
  generateRecipeWithAi,
  getIngredientCategories,
  getIngredientSuggestions,
  getSavedRecipes,
  matchRecipe,
  saveRecipe,
} from './src/services/recipesApi';
import {
  clearDietaryRestrictions,
  loadUserPreferences,
  saveUserPreferences,
} from './src/services/preferencesStorage';
import type {
  AllergenTag,
  CommunityPost,
  DietaryRestriction,
  GeneratedRecipeResponse,
  MeasurementSystem,
  RecipeMatchResult,
  RecipeMatchResponse,
  SavedRecipe,
  SelectedSubstitution,
} from './src/types/recipes';

type RequestStatus = 'idle' | 'loading' | 'error';
type GenerationMode = 'match' | 'ai';
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';
type SavedRecipesStatus = 'idle' | 'loading' | 'refreshing' | 'error';
type SuggestionStatus = 'idle' | 'loading' | 'empty' | 'error' | 'success';
type MainTab = 'home' | 'create' | 'recipes' | 'profile';
type AppScreen =
  | 'home'
  | 'create'
  | 'profile'
  | 'recipeSearch'
  | 'recipeMatchDetail'
  | 'savedRecipes'
  | 'savedRecipeDetail';

const DIETARY_RESTRICTION_OPTIONS: DietaryRestriction[] = [
  'dairy',
  'egg',
  'soy',
  'nuts',
  'gluten',
  'seafood',
  'shellfish',
  'sesame',
  'legumes',
];

export default function App() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>('home');
  const [ingredientText, setIngredientText] = useState('');
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [recipeResult, setRecipeResult] = useState<RecipeMatchResponse | null>(
    null,
  );
  const [selectedRecipeMatch, setSelectedRecipeMatch] =
    useState<RecipeMatchResult | null>(null);
  const [requestStatus, setRequestStatus] = useState<RequestStatus>('idle');
  const [generationMode, setGenerationMode] =
    useState<GenerationMode>('match');
  const [errorMessage, setErrorMessage] = useState('');
  const [inputMessage, setInputMessage] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveErrorMessage, setSaveErrorMessage] = useState('');
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [selectedSavedRecipe, setSelectedSavedRecipe] =
    useState<SavedRecipe | null>(null);
  const [savedRecipesStatus, setSavedRecipesStatus] =
    useState<SavedRecipesStatus>('idle');
  const [savedRecipesErrorMessage, setSavedRecipesErrorMessage] = useState('');
  const [deletingRecipeId, setDeletingRecipeId] = useState<number | null>(null);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState('');
  const [ingredientSuggestions, setIngredientSuggestions] = useState<string[]>(
    [],
  );
  const [suggestionStatus, setSuggestionStatus] =
    useState<SuggestionStatus>('idle');
  const [suggestionErrorMessage, setSuggestionErrorMessage] = useState('');
  const [ingredientWarningTags, setIngredientWarningTags] = useState<
    Record<string, AllergenTag[]>
  >({});
  const [maxCookingTimeText, setMaxCookingTimeText] = useState('');
  const [maxMissingIngredientsText, setMaxMissingIngredientsText] = useState('');
  const [communityRefreshKey, setCommunityRefreshKey] = useState(0);
  const [communitySuccessMessage, setCommunitySuccessMessage] = useState('');
  const [editingCommunityPost, setEditingCommunityPost] =
    useState<CommunityPost | null>(null);
  const [dietaryRestrictions, setDietaryRestrictions] = useState<
    DietaryRestriction[]
  >([]);
  const [measurementSystem, setMeasurementSystem] =
    useState<MeasurementSystem>('metric');
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [preferenceMessage, setPreferenceMessage] = useState('');
  const [selectedSubstitutions, setSelectedSubstitutions] = useState<
    SelectedSubstitution[]
  >([]);

  const isLoading = requestStatus === 'loading';
  const canGenerate = ingredients.length > 0 && !isLoading;

  useEffect(() => {
    let shouldUseResponse = true;

    getIngredientCategories()
      .then((categories) => {
        if (!shouldUseResponse) {
          return;
        }

        const tagsByIngredient = categories.reduce<Record<string, AllergenTag[]>>(
          (currentTags, category) => ({
            ...currentTags,
            [category.name]: category.tags,
          }),
          {},
        );

        setIngredientWarningTags(tagsByIngredient);
      })
      .catch(() => {
        if (shouldUseResponse) {
          setIngredientWarningTags({});
        }
      });

    return () => {
      shouldUseResponse = false;
    };
  }, []);

  useEffect(() => {
    let shouldUseResponse = true;

    loadUserPreferences()
      .then((preferences) => {
        if (!shouldUseResponse) {
          return;
        }

        setDietaryRestrictions(preferences.restrictions);
        setMeasurementSystem(preferences.measurementSystem);
      })
      .finally(() => {
        if (shouldUseResponse) {
          setPreferencesLoaded(true);
        }
      });

    return () => {
      shouldUseResponse = false;
    };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) {
      return;
    }

    void saveUserPreferences({
      restrictions: dietaryRestrictions,
      measurementSystem,
    });
  }, [dietaryRestrictions, measurementSystem, preferencesLoaded]);

  useEffect(() => {
    const query = ingredientText.trim();

    if (query.length < 2) {
      setIngredientSuggestions([]);
      setSuggestionStatus('idle');
      setSuggestionErrorMessage('');
      return;
    }

    let shouldUseResponse = true;
    const timeoutId = setTimeout(() => {
      setSuggestionStatus('loading');
      setSuggestionErrorMessage('');

      getIngredientSuggestions(query)
        .then((suggestions) => {
          if (!shouldUseResponse) {
            return;
          }

          const addedIngredients = new Set(ingredients);
          const visibleSuggestions = suggestions.filter(
            (suggestion) => !addedIngredients.has(suggestion),
          );

          setIngredientSuggestions(visibleSuggestions);
          setSuggestionStatus(
            visibleSuggestions.length > 0 ? 'success' : 'empty',
          );
        })
        .catch((error) => {
          if (!shouldUseResponse) {
            return;
          }

          setIngredientSuggestions([]);
          setSuggestionStatus('error');
          setSuggestionErrorMessage(
            error instanceof Error
              ? error.message
              : 'Could not load suggestions.',
          );
        });
    }, 300);

    return () => {
      shouldUseResponse = false;
      clearTimeout(timeoutId);
    };
  }, [ingredientText, ingredients]);

  function resetSaveState() {
    setSaveStatus('idle');
    setSaveErrorMessage('');
  }

  function addIngredientValue(value: string) {
    const normalizedIngredient = value.trim().toLowerCase();

    if (!normalizedIngredient) {
      setInputMessage('Enter an ingredient before adding it.');
      return;
    }

    if (ingredients.includes(normalizedIngredient)) {
      setInputMessage('That ingredient is already in your pantry.');
      return;
    }

    setIngredients([...ingredients, normalizedIngredient]);
    setIngredientText('');
    setInputMessage('');
    setRecipeResult(null);
    setSelectedRecipeMatch(null);
    setSelectedSubstitutions([]);
    setErrorMessage('');
    resetSaveState();
  }

  function addIngredient() {
    addIngredientValue(ingredientText);
  }

  function selectSuggestion(ingredient: string) {
    addIngredientValue(ingredient);
    setIngredientSuggestions([]);
    setSuggestionStatus('idle');
    setSuggestionErrorMessage('');
  }

  function removeIngredient(ingredientToRemove: string) {
    setIngredients(
      ingredients.filter((ingredient) => ingredient !== ingredientToRemove),
    );
    setRecipeResult(null);
    setSelectedRecipeMatch(null);
    setSelectedSubstitutions([]);
    setErrorMessage('');
    resetSaveState();
  }

  function buildRecipeFilters() {
    return {
      max_cooking_time_minutes: parseOptionalPositiveInteger(maxCookingTimeText),
      max_missing_ingredients: parseOptionalPositiveInteger(
        maxMissingIngredientsText,
      ),
      excluded_warning_tags: dietaryRestrictions,
      selected_substitutions: selectedSubstitutions,
      measurement_system: measurementSystem,
    };
  }

  function selectSubstitution(substitution: SelectedSubstitution) {
    setSelectedSubstitutions((currentSubstitutions) => [
      ...currentSubstitutions.filter(
        (currentSubstitution) =>
          currentSubstitution.original_ingredient !==
          substitution.original_ingredient,
      ),
      substitution,
    ]);
    resetSaveState();
  }

  function toggleDietaryRestriction(restriction: DietaryRestriction) {
    setDietaryRestrictions((currentRestrictions) =>
      currentRestrictions.includes(restriction)
        ? currentRestrictions.filter(
            (currentRestriction) => currentRestriction !== restriction,
          )
        : [...currentRestrictions, restriction],
    );
    setPreferenceMessage('Preferences saved.');
    setRecipeResult(null);
    setSelectedRecipeMatch(null);
    setSelectedSubstitutions([]);
    resetSaveState();
  }

  function clearPreferences() {
    setDietaryRestrictions([]);
    setPreferenceMessage('Preferences cleared.');
    setRecipeResult(null);
    setSelectedRecipeMatch(null);
    setSelectedSubstitutions([]);
    resetSaveState();
    void clearDietaryRestrictions();
  }

  function chooseMeasurementSystem(system: MeasurementSystem) {
    setMeasurementSystem(system);
    setPreferenceMessage('Preferences saved.');
    setRecipeResult(null);
    setSelectedRecipeMatch(null);
    setSelectedSubstitutions([]);
    resetSaveState();
  }

  async function generateRecipe() {
    setRequestStatus('loading');
    setGenerationMode('match');
    setErrorMessage('');
    resetSaveState();

    try {
      const data = await matchRecipe(ingredients, buildRecipeFilters());

      setRecipeResult(data);
      setSelectedRecipeMatch(null);
      setRequestStatus('idle');
    } catch (error) {
      setRecipeResult(null);
      setSelectedRecipeMatch(null);
      setRequestStatus('error');
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not generate a recipe. Check that the API is running.',
      );
    }
  }

  async function generateAiRecipe() {
    setRequestStatus('loading');
    setGenerationMode('ai');
    setErrorMessage('');
    resetSaveState();

    try {
      const data = await generateRecipeWithAi(ingredients, buildRecipeFilters());

      setSelectedRecipeMatch(buildGeneratedRecipeMatch(data));
      setRecipeResult(null);
      setRequestStatus('idle');
      setActiveScreen('recipeMatchDetail');
    } catch (error) {
      setSelectedRecipeMatch(null);
      setRequestStatus('error');
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not generate an AI recipe. Check that the API is running.',
      );
    }
  }

  async function saveCurrentRecipe() {
    if (
      !selectedRecipeMatch ||
      saveStatus === 'saving' ||
      saveStatus === 'saved'
    ) {
      return;
    }

    setSaveStatus('saving');
    setSaveErrorMessage('');

    try {
      const savedRecipe = await saveRecipe({
        title: selectedRecipeMatch.recipe.title,
        ingredients: applySelectedSubstitutions(
          selectedRecipeMatch.recipe.ingredients,
          selectedSubstitutions,
        ),
        ingredient_measurements: selectedRecipeMatch.recipe.ingredient_measurements,
        missing_ingredients: selectedRecipeMatch.missing_ingredients,
        instructions: selectedRecipeMatch.recipe.instructions,
        cooking_time_minutes: selectedRecipeMatch.recipe.cooking_time_minutes,
      });

      setSavedRecipes((currentRecipes) => [
        savedRecipe,
        ...currentRecipes.filter((recipe) => recipe.id !== savedRecipe.id),
      ]);
      setSaveStatus('saved');
    } catch (error) {
      setSaveStatus('error');
      setSaveErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not save this recipe. Check that the API is running.',
      );
    }
  }

  async function loadSavedRecipes(mode: 'loading' | 'refreshing' = 'loading') {
    setSavedRecipesStatus(mode);
    setSavedRecipesErrorMessage('');

    try {
      const recipes = await getSavedRecipes();

      setSavedRecipes(recipes);
      setSavedRecipesStatus('idle');
    } catch (error) {
      setSavedRecipesStatus('error');
      setSavedRecipesErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not load saved recipes. Check that the API is running.',
      );
    }
  }

  function openSavedRecipes() {
    setActiveScreen('savedRecipes');
    setSelectedSavedRecipe(null);
    setDeleteErrorMessage('');
    void loadSavedRecipes();
  }

  function openHome() {
    setActiveScreen('home');
  }

  function openCreate() {
    setEditingCommunityPost(null);
    setCommunitySuccessMessage('');
    setActiveScreen('create');
  }

  function openRecipes() {
    setActiveScreen('recipeSearch');
  }

  function openProfile() {
    setActiveScreen('profile');
  }

  function editCommunityPost(post: CommunityPost) {
    setEditingCommunityPost(post);
    setCommunitySuccessMessage('');
    setActiveScreen('create');
  }

  function finishCommunitySave(message: string) {
    setEditingCommunityPost(null);
    setCommunitySuccessMessage(message);
    setCommunityRefreshKey((currentKey) => currentKey + 1);
    setActiveScreen('home');
  }

  function cancelCommunityEdit() {
    setEditingCommunityPost(null);
    setActiveScreen('home');
  }

  function openRecipeMatch(result: RecipeMatchResult) {
    setSelectedRecipeMatch(result);
    setSelectedSubstitutions([]);
    resetSaveState();
    setActiveScreen('recipeMatchDetail');
  }

  function goBackToRecipeSearch() {
    setActiveScreen('recipeSearch');
    setSelectedRecipeMatch(null);
    resetSaveState();
  }

  function openSavedRecipe(recipe: SavedRecipe) {
    setSelectedSavedRecipe(recipe);
    setDeleteErrorMessage('');
    setActiveScreen('savedRecipeDetail');
  }

  function goBackToSearch() {
    setActiveScreen('recipeSearch');
    setDeleteErrorMessage('');
  }

  function goBackToSavedRecipes() {
    setActiveScreen('savedRecipes');
    setSelectedSavedRecipe(null);
    setDeleteErrorMessage('');
  }

  async function removeSavedRecipe(recipe: SavedRecipe) {
    if (deletingRecipeId !== null) {
      return;
    }

    setDeletingRecipeId(recipe.id);
    setDeleteErrorMessage('');

    try {
      await deleteSavedRecipe(recipe.id);

      setSavedRecipes((currentRecipes) =>
        currentRecipes.filter((currentRecipe) => currentRecipe.id !== recipe.id),
      );
      setSelectedSavedRecipe(null);
      setActiveScreen('savedRecipes');
    } catch (error) {
      setDeleteErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not delete this recipe. Check that the API is running.',
      );
    } finally {
      setDeletingRecipeId(null);
    }
  }

  const activeTab = getActiveTab(activeScreen);

  if (activeScreen === 'home') {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.screenBody}>
          <CommunityFeedScreen
            onEditPost={editCommunityPost}
            refreshKey={communityRefreshKey}
            successMessage={communitySuccessMessage}
          />
        </View>
        <BottomNavigation
          activeTab={activeTab}
          onCreate={openCreate}
          onHome={openHome}
          onProfile={openProfile}
          onRecipes={openRecipes}
        />
        <StatusBar style="auto" />
      </SafeAreaView>
    );
  }

  if (activeScreen === 'create') {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.screenBody}>
          <CommunityCreateScreen
            editingPost={editingCommunityPost}
            onCancelEdit={cancelCommunityEdit}
            onSaved={finishCommunitySave}
          />
        </View>
        <BottomNavigation
          activeTab={activeTab}
          onCreate={openCreate}
          onHome={openHome}
          onProfile={openProfile}
          onRecipes={openRecipes}
        />
        <StatusBar style="auto" />
      </SafeAreaView>
    );
  }

  if (activeScreen === 'profile') {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.screenBody}>
          <PreferencesScreen
            measurementSystem={measurementSystem}
            message={preferenceMessage}
            onChooseMeasurementSystem={chooseMeasurementSystem}
            onClear={clearPreferences}
            onToggleRestriction={toggleDietaryRestriction}
            restrictions={dietaryRestrictions}
          />
        </View>
        <BottomNavigation
          activeTab={activeTab}
          onCreate={openCreate}
          onHome={openHome}
          onProfile={openProfile}
          onRecipes={openRecipes}
        />
        <StatusBar style="auto" />
      </SafeAreaView>
    );
  }

  if (activeScreen === 'recipeMatchDetail' && selectedRecipeMatch) {
    return (
      <SafeAreaView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.contentWithTabs}>
          <Pressable
            accessibilityRole="button"
            onPress={goBackToRecipeSearch}
            style={({ pressed }) => [
              styles.savedRecipesButton,
              pressed ? styles.savedRecipesButtonPressed : null,
            ]}
          >
            <Text style={styles.savedRecipesButtonText}>Back to Matches</Text>
          </Pressable>
          <RecipeResult
            dietaryRestrictions={dietaryRestrictions}
            errorMessage={saveErrorMessage}
            measurementSystem={measurementSystem}
            onSaveRecipe={saveCurrentRecipe}
            onSelectSubstitution={selectSubstitution}
            result={selectedRecipeMatch}
            saveStatus={saveStatus}
            selectedSubstitutions={selectedSubstitutions}
          />
        </ScrollView>
        <BottomNavigation
          activeTab={activeTab}
          onCreate={openCreate}
          onHome={openHome}
          onProfile={openProfile}
          onRecipes={openRecipes}
        />
        <StatusBar style="auto" />
      </SafeAreaView>
    );
  }

  if (activeScreen === 'savedRecipes') {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.screenBody}>
          <SavedRecipesScreen
            errorMessage={savedRecipesErrorMessage}
            isLoading={savedRecipesStatus === 'loading'}
            isRefreshing={savedRecipesStatus === 'refreshing'}
            onBack={goBackToSearch}
            onOpenRecipe={openSavedRecipe}
            onRefresh={() => void loadSavedRecipes('refreshing')}
            onRetry={() => void loadSavedRecipes()}
            recipes={savedRecipes}
          />
        </View>
        <BottomNavigation
          activeTab={activeTab}
          onCreate={openCreate}
          onHome={openHome}
          onProfile={openProfile}
          onRecipes={openRecipes}
        />
        <StatusBar style="auto" />
      </SafeAreaView>
    );
  }

  if (activeScreen === 'savedRecipeDetail' && selectedSavedRecipe) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.screenBody}>
          <SavedRecipeDetailScreen
            deleteErrorMessage={deleteErrorMessage}
            deletingRecipeId={deletingRecipeId}
            dietaryRestrictions={dietaryRestrictions}
            measurementSystem={measurementSystem}
            onBack={goBackToSavedRecipes}
            onDeleteRecipe={(recipe) => void removeSavedRecipe(recipe)}
            recipe={selectedSavedRecipe}
          />
        </View>
        <BottomNavigation
          activeTab={activeTab}
          onCreate={openCreate}
          onHome={openHome}
          onProfile={openProfile}
          onRecipes={openRecipes}
        />
        <StatusBar style="auto" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.contentWithTabs}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Smart Pantry</Text>
            <Text style={styles.description}>
              Add ingredients you have, then generate a simple recipe match.
            </Text>
            {dietaryRestrictions.length > 0 ? (
              <Text style={styles.preferenceSummary}>
                Filtering out: {dietaryRestrictions.join(', ')}
              </Text>
            ) : null}
            <Text style={styles.preferenceSummary}>
              Measurement: {formatMeasurementSystem(measurementSystem)}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={openSavedRecipes}
            style={({ pressed }) => [
              styles.savedRecipesButton,
              pressed ? styles.savedRecipesButtonPressed : null,
            ]}
          >
            <Text style={styles.savedRecipesButtonText}>Saved Recipes</Text>
          </Pressable>
        </View>

        <IngredientForm
          ingredientText={ingredientText}
          inputMessage={inputMessage}
          onAddIngredient={addIngredient}
          onChangeIngredientText={setIngredientText}
          onSelectSuggestion={selectSuggestion}
          suggestionErrorMessage={suggestionErrorMessage}
          suggestionStatus={suggestionStatus}
          suggestions={ingredientSuggestions}
        />

        <IngredientList
          ingredients={ingredients}
          ingredientWarningTags={ingredientWarningTags}
          onRemoveIngredient={removeIngredient}
        />

        <View style={styles.filterSection}>
          <Text style={styles.filterTitle}>Filters</Text>
          <View style={styles.filterRow}>
            <View style={styles.filterField}>
              <Text style={styles.filterLabel}>Max cooking time</Text>
              <TextInput
                keyboardType="number-pad"
                onChangeText={setMaxCookingTimeText}
                placeholder="Any"
                style={styles.filterInput}
                value={maxCookingTimeText}
              />
            </View>
            <View style={styles.filterField}>
              <Text style={styles.filterLabel}>Max missing</Text>
              <TextInput
                keyboardType="number-pad"
                onChangeText={setMaxMissingIngredientsText}
                placeholder="Any"
                style={styles.filterInput}
                value={maxMissingIngredientsText}
              />
            </View>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            disabled={!canGenerate}
            onPress={generateRecipe}
            style={({ pressed }) => [
              styles.generateButton,
              styles.actionButton,
              pressed && canGenerate ? styles.generateButtonPressed : null,
              !canGenerate ? styles.generateButtonDisabled : null,
            ]}
          >
            {isLoading && generationMode === 'match' ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.generateButtonText}>Match Recipes</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={!canGenerate}
            onPress={generateAiRecipe}
            style={({ pressed }) => [
              styles.aiButton,
              styles.actionButton,
              pressed && canGenerate ? styles.aiButtonPressed : null,
              !canGenerate ? styles.generateButtonDisabled : null,
            ]}
          >
            {isLoading && generationMode === 'ai' ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.generateButtonText}>Generate with AI</Text>
            )}
          </Pressable>
        </View>

        {isLoading ? (
          <Text style={styles.loadingMessage}>
            {generationMode === 'ai'
              ? 'Asking local Ollama to draft a recipe. This can take a little longer.'
              : 'Finding the best recipe matches...'}
          </Text>
        ) : null}

        {requestStatus === 'error' ? (
          <Text style={styles.errorMessage}>{errorMessage}</Text>
        ) : null}

        {recipeResult?.message ? (
          <Text style={styles.infoMessage}>{recipeResult.message}</Text>
        ) : null}

        {recipeResult && recipeResult.results.length === 0 ? (
          <View style={styles.emptyResultBox}>
            <Text style={styles.emptyResultTitle}>
              {dietaryRestrictions.length > 0
                ? 'No suitable recipes found'
                : 'No recipe matches found'}
            </Text>
            <Text style={styles.emptyResultText}>
              {recipeResult.message ||
                'Try adding more pantry ingredients or loosening the filters.'}
            </Text>
          </View>
        ) : null}

        {recipeResult && recipeResult.results.length > 0 ? (
          <RecipeResultsList
            onOpenRecipe={openRecipeMatch}
            results={recipeResult.results}
          />
        ) : null}
      </ScrollView>
      <BottomNavigation
        activeTab={activeTab}
        onCreate={openCreate}
        onHome={openHome}
        onProfile={openProfile}
        onRecipes={openRecipes}
      />
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f7f8f3',
  },
  screenBody: {
    flex: 1,
  },
  content: {
    gap: 18,
    padding: 20,
    paddingBottom: 40,
  },
  contentWithTabs: {
    gap: 18,
    padding: 20,
    paddingBottom: 104,
  },
  header: {
    gap: 14,
  },
  headerText: {
    gap: 8,
  },
  title: {
    color: '#1f2933',
    fontSize: 32,
    fontWeight: '700',
    marginTop: 12,
  },
  description: {
    color: '#52616b',
    fontSize: 16,
    lineHeight: 22,
  },
  savedRecipesButton: {
    alignSelf: 'flex-start',
    borderColor: '#2f6f4e',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  savedRecipesButtonPressed: {
    backgroundColor: '#e3efe7',
  },
  savedRecipesButtonText: {
    color: '#2f6f4e',
    fontSize: 15,
    fontWeight: '700',
  },
  filterSection: {
    gap: 10,
  },
  filterTitle: {
    color: '#1f2933',
    fontSize: 16,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterField: {
    flex: 1,
    gap: 6,
  },
  filterLabel: {
    color: '#52616b',
    fontSize: 14,
    lineHeight: 20,
  },
  filterInput: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1f2933',
    fontSize: 16,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
  },
  generateButton: {
    alignItems: 'center',
    backgroundColor: '#2f6f4e',
    borderRadius: 8,
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  generateButtonPressed: {
    backgroundColor: '#25583e',
  },
  generateButtonDisabled: {
    backgroundColor: '#9aa6a0',
  },
  generateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  aiButton: {
    alignItems: 'center',
    backgroundColor: '#1f2933',
    borderRadius: 8,
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  aiButtonPressed: {
    backgroundColor: '#111827',
  },
  loadingMessage: {
    color: '#52616b',
    fontSize: 14,
    lineHeight: 20,
  },
  preferenceSummary: {
    color: '#2f6f4e',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  infoMessage: {
    backgroundColor: '#e0f2fe',
    borderColor: '#7dd3fc',
    borderRadius: 8,
    borderWidth: 1,
    color: '#075985',
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
  },
  errorMessage: {
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
    borderRadius: 8,
    borderWidth: 1,
    color: '#991b1b',
    fontSize: 15,
    lineHeight: 21,
    padding: 12,
  },
  emptyResultBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  emptyResultTitle: {
    color: '#1f2933',
    fontSize: 20,
    fontWeight: '700',
  },
  emptyResultText: {
    color: '#52616b',
    fontSize: 15,
    lineHeight: 21,
  },
  profileContent: {
    gap: 14,
    padding: 20,
  },
  preferenceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  preferenceButton: {
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  preferenceButtonActive: {
    backgroundColor: '#2f6f4e',
    borderColor: '#2f6f4e',
  },
  preferenceButtonPressed: {
    backgroundColor: '#e3efe7',
  },
  preferenceButtonText: {
    color: '#42515a',
    fontSize: 15,
    fontWeight: '700',
  },
  preferenceButtonTextActive: {
    color: '#ffffff',
  },
  disclaimerBox: {
    backgroundColor: '#fffbeb',
    borderColor: '#f59e0b',
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
  },
  disclaimerText: {
    color: '#78350f',
    fontSize: 14,
    lineHeight: 20,
  },
  bottomNavigation: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 10,
  },
  bottomNavigationButton: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  bottomNavigationButtonActive: {
    backgroundColor: '#e3efe7',
  },
  bottomNavigationButtonPressed: {
    backgroundColor: '#eef6f0',
  },
  bottomNavigationText: {
    color: '#52616b',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  bottomNavigationTextActive: {
    color: '#2f6f4e',
  },
});

type BottomNavigationProps = {
  activeTab: MainTab;
  onCreate: () => void;
  onHome: () => void;
  onProfile: () => void;
  onRecipes: () => void;
};

function BottomNavigation({
  activeTab,
  onCreate,
  onHome,
  onProfile,
  onRecipes,
}: BottomNavigationProps) {
  const items = [
    { key: 'home', label: 'Home', onPress: onHome },
    { key: 'create', label: 'Create', onPress: onCreate },
    { key: 'recipes', label: 'Recipes', onPress: onRecipes },
    { key: 'profile', label: 'Profile', onPress: onProfile },
  ] as const;

  return (
    <View style={styles.bottomNavigation}>
      {items.map((item) => {
        const isActive = activeTab === item.key;

        return (
          <Pressable
            accessibilityRole="button"
            key={item.key}
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.bottomNavigationButton,
              isActive ? styles.bottomNavigationButtonActive : null,
              pressed ? styles.bottomNavigationButtonPressed : null,
            ]}
          >
            <Text
              style={[
                styles.bottomNavigationText,
                isActive ? styles.bottomNavigationTextActive : null,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type PreferencesScreenProps = {
  measurementSystem: MeasurementSystem;
  message: string;
  onChooseMeasurementSystem: (system: MeasurementSystem) => void;
  onClear: () => void;
  onToggleRestriction: (restriction: DietaryRestriction) => void;
  restrictions: DietaryRestriction[];
};

function PreferencesScreen({
  measurementSystem,
  message,
  onChooseMeasurementSystem,
  onClear,
  onToggleRestriction,
  restrictions,
}: PreferencesScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.contentWithTabs}>
      <View style={styles.profileContent}>
        <Text style={styles.title}>Local User</Text>
        <Text style={styles.description}>Dietary Preferences</Text>

        <View style={styles.preferenceGrid}>
          {(['metric', 'us'] as const).map((system) => {
            const isSelected = measurementSystem === system;

            return (
              <Pressable
                accessibilityRole="button"
                key={system}
                onPress={() => onChooseMeasurementSystem(system)}
                style={({ pressed }) => [
                  styles.preferenceButton,
                  isSelected ? styles.preferenceButtonActive : null,
                  pressed && !isSelected ? styles.preferenceButtonPressed : null,
                ]}
              >
                <Text
                  style={[
                    styles.preferenceButtonText,
                    isSelected ? styles.preferenceButtonTextActive : null,
                  ]}
                >
                  {formatMeasurementSystem(system)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.preferenceGrid}>
          {DIETARY_RESTRICTION_OPTIONS.map((restriction) => {
            const isSelected = restrictions.includes(restriction);

            return (
              <Pressable
                accessibilityRole="button"
                key={restriction}
                onPress={() => onToggleRestriction(restriction)}
                style={({ pressed }) => [
                  styles.preferenceButton,
                  isSelected ? styles.preferenceButtonActive : null,
                  pressed && !isSelected ? styles.preferenceButtonPressed : null,
                ]}
              >
                <Text
                  style={[
                    styles.preferenceButtonText,
                    isSelected ? styles.preferenceButtonTextActive : null,
                  ]}
                >
                  {restriction}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onClear}
          style={({ pressed }) => [
            styles.savedRecipesButton,
            pressed ? styles.savedRecipesButtonPressed : null,
          ]}
        >
          <Text style={styles.savedRecipesButtonText}>Clear Preferences</Text>
        </Pressable>

        {message ? <Text style={styles.preferenceSummary}>{message}</Text> : null}

        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerText}>
            These filters are general guidance and do not guarantee allergy
            safety. Always verify ingredients and labels before eating.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

function getActiveTab(activeScreen: AppScreen): MainTab {
  if (
    activeScreen === 'recipeSearch' ||
    activeScreen === 'recipeMatchDetail' ||
    activeScreen === 'savedRecipes' ||
    activeScreen === 'savedRecipeDetail'
  ) {
    return 'recipes';
  }

  return activeScreen;
}

function parseOptionalPositiveInteger(value: string): number | undefined {
  const normalizedValue = value.trim();

  if (!normalizedValue) {
    return undefined;
  }

  const parsedValue = Number.parseInt(normalizedValue, 10);

  return Number.isFinite(parsedValue) && parsedValue >= 0
    ? parsedValue
    : undefined;
}

function buildGeneratedRecipeMatch(
  generatedRecipe: GeneratedRecipeResponse,
): RecipeMatchResult {
  const missingIngredients = new Set(generatedRecipe.missing_ingredients);
  const matchedIngredients = generatedRecipe.ingredients.filter(
    (ingredient) => !missingIngredients.has(ingredient),
  );
  const matchPercentage =
    generatedRecipe.ingredients.length > 0
      ? Math.round(
          (matchedIngredients.length / generatedRecipe.ingredients.length) *
            100,
        )
      : 0;

  return {
    notice: generatedRecipe.retrieval_fallback_reason,
    generated_by_ai: generatedRecipe.generated_by_ai,
    matched_ingredients: matchedIngredients,
    match_percentage: matchPercentage,
    missing_ingredients: generatedRecipe.missing_ingredients,
    recipe: {
      cooking_time_minutes: generatedRecipe.cooking_time_minutes,
      id: 0,
      ingredients: generatedRecipe.ingredients,
      ingredient_measurements: generatedRecipe.ingredient_measurements,
      instructions: generatedRecipe.instructions,
      title: generatedRecipe.title,
    },
    warning_tags: generatedRecipe.warning_tags,
  };
}

function formatMeasurementSystem(system: MeasurementSystem): string {
  return system === 'us' ? 'US' : 'Metric';
}

function applySelectedSubstitutions(
  ingredients: string[],
  substitutions: SelectedSubstitution[],
): string[] {
  return ingredients.map((ingredient) => {
    const substitution = substitutions.find(
      (selectedSubstitution) =>
        selectedSubstitution.original_ingredient === ingredient,
    );

    return substitution?.alternative_ingredient ?? ingredient;
  });
}
