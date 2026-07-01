import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { IngredientSubstitutionPanel } from './IngredientSubstitutionPanel';
import type {
  DietaryRestriction,
  IngredientMeasurement,
  MeasurementSystem,
  SavedRecipe,
  SelectedSubstitution,
} from '../types/recipes';

type SavedRecipeDetailScreenProps = {
  deleteErrorMessage?: string;
  deletingRecipeId?: number | null;
  dietaryRestrictions?: DietaryRestriction[];
  measurementSystem?: MeasurementSystem;
  onBack: () => void;
  onDeleteRecipe?: (recipe: SavedRecipe) => void;
  recipe: SavedRecipe;
};

export function SavedRecipeDetailScreen({
  deleteErrorMessage,
  deletingRecipeId,
  dietaryRestrictions = [],
  measurementSystem = 'metric',
  onBack,
  onDeleteRecipe,
  recipe,
}: SavedRecipeDetailScreenProps) {
  const [selectedSubstitutions, setSelectedSubstitutions] = useState<
    SelectedSubstitution[]
  >([]);
  const isDeleting = deletingRecipeId === recipe.id;
  const previewIngredients = buildIngredientDisplayItems(
    recipe.ingredients,
    recipe.ingredient_measurements,
    selectedSubstitutions,
  );

  function confirmDelete() {
    if (!onDeleteRecipe) {
      return;
    }

    Alert.alert(
      'Delete saved recipe?',
      `Remove ${recipe.title} from saved recipes?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          onPress: () => onDeleteRecipe(recipe),
          style: 'destructive',
        },
      ],
    );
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
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed ? styles.secondaryButtonPressed : null,
          ]}
        >
          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>
        <Text style={styles.title}>{recipe.title}</Text>
        <Text style={styles.bodyText}>
          Cooking time: {recipe.cooking_time_minutes} minutes
        </Text>
      </View>

      <RecipeSection
        items={previewIngredients}
        title={`Ingredients (${formatMeasurementSystem(measurementSystem)})`}
      />
      <View style={styles.section}>
        <IngredientSubstitutionPanel
          ingredients={recipe.ingredients}
          measurementSystem={measurementSystem}
          onSelectSubstitution={selectSubstitution}
          restrictions={dietaryRestrictions}
          selectedSubstitutions={selectedSubstitutions}
        />
      </View>
      <RecipeSection
        items={recipe.missing_ingredients}
        title="Missing ingredients"
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Instructions</Text>
        {recipe.instructions.map((instruction, index) => (
          <Text key={`${instruction}-${index}`} style={styles.bodyText}>
            {index + 1}. {instruction}
          </Text>
        ))}
      </View>

      {onDeleteRecipe ? (
        <View style={styles.deleteArea}>
          <Pressable
            accessibilityRole="button"
            disabled={isDeleting}
            onPress={confirmDelete}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && !isDeleting ? styles.deleteButtonPressed : null,
              isDeleting ? styles.deleteButtonDisabled : null,
            ]}
          >
            <Text style={styles.deleteButtonText}>
              {isDeleting ? 'Deleting...' : 'Delete Recipe'}
            </Text>
          </Pressable>
          {deleteErrorMessage ? (
            <Text style={styles.errorText}>{deleteErrorMessage}</Text>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

type RecipeSectionProps = {
  items: string[];
  title: string;
};

function RecipeSection({ items, title }: RecipeSectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.bodyText}>
        {items.length > 0 ? items.join(', ') : 'None'}
      </Text>
    </View>
  );
}

function buildIngredientDisplayItems(
  ingredients: string[],
  measurements: IngredientMeasurement[] | undefined,
  substitutions: SelectedSubstitution[],
): string[] {
  return ingredients.map((ingredient, index) => {
    const substitution = substitutions.find(
      (selectedSubstitution) =>
        selectedSubstitution.original_ingredient === ingredient,
    );

    return substitution?.alternative_ingredient ?? measurements?.[index]?.text ?? ingredient;
  });
}

function formatMeasurementSystem(system: MeasurementSystem): string {
  return system === 'us' ? 'US' : 'Metric';
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    gap: 10,
  },
  title: {
    color: '#1f2933',
    fontSize: 30,
    fontWeight: '700',
  },
  section: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  sectionTitle: {
    color: '#2f6f4e',
    fontSize: 17,
    fontWeight: '700',
  },
  bodyText: {
    color: '#42515a',
    fontSize: 15,
    lineHeight: 22,
  },
  deleteArea: {
    gap: 8,
  },
  deleteButton: {
    alignItems: 'center',
    borderColor: '#dc2626',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  deleteButtonPressed: {
    backgroundColor: '#fee2e2',
  },
  deleteButtonDisabled: {
    backgroundColor: '#f3f4f6',
    borderColor: '#9ca3af',
  },
  deleteButtonText: {
    color: '#b91c1c',
    fontSize: 15,
    fontWeight: '700',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 14,
    lineHeight: 20,
  },
  secondaryButton: {
    alignSelf: 'flex-start',
    borderColor: '#2f6f4e',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  secondaryButtonPressed: {
    backgroundColor: '#e3efe7',
  },
  secondaryButtonText: {
    color: '#2f6f4e',
    fontSize: 15,
    fontWeight: '700',
  },
});
