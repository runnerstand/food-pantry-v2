import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { IngredientSubstitutionPanel } from './IngredientSubstitutionPanel';
import type {
  AllergenTag,
  DietaryRestriction,
  IngredientMeasurement,
  MeasurementSystem,
  RecipeMatchResult,
  SelectedSubstitution,
} from '../types/recipes';

type RecipeResultProps = {
  dietaryRestrictions?: DietaryRestriction[];
  errorMessage?: string;
  measurementSystem?: MeasurementSystem;
  onSaveRecipe?: () => void;
  onSelectSubstitution?: (substitution: SelectedSubstitution) => void;
  result: RecipeMatchResult;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  selectedSubstitutions?: SelectedSubstitution[];
};

export function RecipeResult({
  dietaryRestrictions = [],
  errorMessage = '',
  measurementSystem = 'metric',
  onSaveRecipe,
  onSelectSubstitution,
  result,
  saveStatus = 'idle',
  selectedSubstitutions = [],
}: RecipeResultProps) {
  const isSaving = saveStatus === 'saving';
  const isSaved = saveStatus === 'saved';
  const canSave = Boolean(onSaveRecipe) && !isSaving && !isSaved;
  const previewIngredients = buildIngredientDisplayItems(
    result.recipe.ingredients,
    result.recipe.ingredient_measurements,
    selectedSubstitutions,
  );

  return (
    <View style={styles.resultBox}>
      {result.generated_by_ai === true ? (
        <Text style={styles.aiBadge}>AI-generated prototype</Text>
      ) : null}
      {result.generated_by_ai === false ? (
        <Text style={styles.fallbackBadge}>Normal recipe used as fallback</Text>
      ) : null}
      {result.notice ? (
        <Text style={styles.noticeText}>{result.notice}</Text>
      ) : null}
      <Text style={styles.resultTitle}>{result.recipe.title}</Text>
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Match</Text>
          <Text style={styles.summaryValue}>{result.match_percentage}%</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Cooking Time</Text>
          <Text style={styles.summaryValue}>
            {result.recipe.cooking_time_minutes} min
          </Text>
        </View>
      </View>

      {onSaveRecipe ? (
        <View style={styles.saveArea}>
          <Pressable
            accessibilityRole="button"
            disabled={!canSave}
            onPress={onSaveRecipe}
            style={({ pressed }) => [
              styles.saveButton,
              pressed && canSave ? styles.saveButtonPressed : null,
              !canSave ? styles.saveButtonDisabled : null,
            ]}
          >
            {isSaving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.saveButtonText}>
                {isSaved ? 'Recipe Saved' : 'Save Recipe'}
              </Text>
            )}
          </Pressable>
          {isSaved ? (
            <Text style={styles.successMessage}>Saved to your recipes.</Text>
          ) : null}
          {saveStatus === 'error' && errorMessage ? (
            <Text style={styles.errorMessage}>{errorMessage}</Text>
          ) : null}
        </View>
      ) : null}

      <RecipeSection
        emptyText="No recipe ingredients"
        items={previewIngredients}
        title={`Recipe ingredients (${formatMeasurementSystem(measurementSystem)})`}
        tone="neutral"
      />
      {onSelectSubstitution ? (
        <IngredientSubstitutionPanel
          ingredients={result.recipe.ingredients}
          measurementSystem={measurementSystem}
          onSelectSubstitution={onSelectSubstitution}
          restrictions={dietaryRestrictions}
          selectedSubstitutions={selectedSubstitutions}
        />
      ) : null}

      <RecipeSection
        emptyText="No matched ingredients"
        items={result.matched_ingredients}
        title="Matched ingredients"
        tone="matched"
      />
      <RecipeSection
        emptyText="No missing ingredients"
        items={result.missing_ingredients}
        title="Missing ingredients"
        tone="missing"
      />

      <AllergyInformation warningTags={result.warning_tags} />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Instructions</Text>
        {result.recipe.instructions.map((instruction, index) => (
          <View key={`${instruction}-${index}`} style={styles.instructionRow}>
            <Text style={styles.instructionNumber}>{index + 1}</Text>
            <Text style={styles.instructionText}>{instruction}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

type AllergyInformationProps = {
  warningTags: AllergenTag[];
};

function AllergyInformation({ warningTags }: AllergyInformationProps) {
  return (
    <View style={styles.allergySection}>
      <View style={styles.allergyTitleRow}>
        <Text style={styles.warningIcon}>!</Text>
        <Text style={styles.allergyTitle}>Allergy Information</Text>
      </View>
      {warningTags.length > 0 ? (
        warningTags.map((tag) => (
          <Text key={tag} style={styles.warningLine}>
            Contains {formatWarningTag(tag)}
          </Text>
        ))
      ) : (
        <Text style={styles.bodyText}>
          No general allergen tags found for this recipe.
        </Text>
      )}
      <Text style={styles.allergyNote}>
        Allergy information is a general warning. Always verify ingredient
        labels before eating.
      </Text>
    </View>
  );
}

type RecipeSectionProps = {
  emptyText: string;
  items: string[];
  title: string;
  tone: 'matched' | 'missing' | 'neutral';
};

function RecipeSection({ emptyText, items, title, tone }: RecipeSectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.length > 0 ? (
        <View style={styles.ingredientGrid}>
          {items.map((item) => (
            <Text
              key={item}
              style={[
                styles.ingredientPill,
                getIngredientToneStyle(tone),
              ]}
            >
              {item}
            </Text>
          ))}
        </View>
      ) : (
        <Text style={styles.bodyText}>{emptyText}</Text>
      )}
    </View>
  );
}

function getIngredientToneStyle(tone: 'matched' | 'missing' | 'neutral') {
  if (tone === 'matched') {
    return styles.matchedIngredient;
  }

  if (tone === 'missing') {
    return styles.missingIngredient;
  }

  return styles.neutralIngredient;
}

function buildIngredientDisplayItems(
  ingredients: string[],
  measurements: IngredientMeasurement[] | undefined,
  selectedSubstitutions: SelectedSubstitution[],
): string[] {
  return ingredients.map((ingredient, index) => {
    const substitution = selectedSubstitutions.find(
      (selectedSubstitution) =>
        selectedSubstitution.original_ingredient === ingredient,
    );

    if (substitution) {
      return substitution.alternative_ingredient;
    }

    return measurements?.[index]?.text ?? ingredient;
  });
}

function formatMeasurementSystem(system: MeasurementSystem): string {
  return system === 'us' ? 'US' : 'Metric';
}

function formatWarningTag(tag: AllergenTag): string {
  return tag.replace(/_/g, ' ');
}

const styles = StyleSheet.create({
  resultBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 14,
    padding: 16,
  },
  resultTitle: {
    color: '#1f2933',
    fontSize: 24,
    fontWeight: '700',
  },
  noMatchTitle: {
    color: '#7c2d12',
    fontSize: 22,
    fontWeight: '700',
  },
  aiBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e0f2fe',
    borderColor: '#38bdf8',
    borderRadius: 8,
    borderWidth: 1,
    color: '#075985',
    fontSize: 13,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  fallbackBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
    borderRadius: 8,
    borderWidth: 1,
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  noticeText: {
    backgroundColor: '#e0f2fe',
    borderColor: '#7dd3fc',
    borderRadius: 8,
    borderWidth: 1,
    color: '#075985',
    fontSize: 14,
    lineHeight: 20,
    padding: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryItem: {
    backgroundColor: '#eef6f0',
    borderColor: '#b9d6c4',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 4,
    padding: 12,
  },
  summaryLabel: {
    color: '#52616b',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: '#1f2933',
    fontSize: 22,
    fontWeight: '700',
  },
  saveArea: {
    gap: 8,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#1f2933',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  saveButtonPressed: {
    backgroundColor: '#111827',
  },
  saveButtonDisabled: {
    backgroundColor: '#8c979f',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  successMessage: {
    color: '#166534',
    fontSize: 14,
    lineHeight: 20,
  },
  errorMessage: {
    color: '#b91c1c',
    fontSize: 14,
    lineHeight: 20,
  },
  allergySection: {
    backgroundColor: '#fffbeb',
    borderColor: '#f59e0b',
    borderRadius: 8,
    borderWidth: 1,
    gap: 7,
    padding: 12,
  },
  allergyTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  allergyTitle: {
    color: '#92400e',
    fontSize: 16,
    fontWeight: '700',
  },
  warningIcon: {
    backgroundColor: '#f59e0b',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 16,
    minWidth: 16,
    overflow: 'hidden',
    textAlign: 'center',
  },
  warningLine: {
    color: '#7c2d12',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  allergyNote: {
    color: '#78350f',
    fontSize: 13,
    lineHeight: 19,
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    color: '#2f6f4e',
    fontSize: 16,
    fontWeight: '700',
  },
  bodyText: {
    color: '#42515a',
    fontSize: 15,
    lineHeight: 22,
  },
  ingredientGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ingredientPill: {
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 14,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  matchedIngredient: {
    backgroundColor: '#dcfce7',
    borderColor: '#86efac',
    color: '#166534',
  },
  missingIngredient: {
    backgroundColor: '#fff7ed',
    borderColor: '#fdba74',
    color: '#9a3412',
  },
  neutralIngredient: {
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
    color: '#334155',
  },
  instructionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  instructionNumber: {
    backgroundColor: '#2f6f4e',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 22,
    minWidth: 22,
    overflow: 'hidden',
    textAlign: 'center',
  },
  instructionText: {
    color: '#42515a',
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
});
