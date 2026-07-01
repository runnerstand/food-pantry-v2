import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getIngredientSubstitutions } from '../services/recipesApi';
import type {
  DietaryRestriction,
  IngredientSubstitution,
  MeasurementSystem,
  SelectedSubstitution,
} from '../types/recipes';

type SubstitutionStatus = 'idle' | 'loading' | 'success' | 'error';

type IngredientSubstitutionPanelProps = {
  ingredients: string[];
  measurementSystem: MeasurementSystem;
  restrictions: DietaryRestriction[];
  selectedSubstitutions: SelectedSubstitution[];
  onSelectSubstitution: (substitution: SelectedSubstitution) => void;
};

export function IngredientSubstitutionPanel({
  ingredients,
  measurementSystem,
  restrictions,
  selectedSubstitutions,
  onSelectSubstitution,
}: IngredientSubstitutionPanelProps) {
  const [status, setStatus] = useState<SubstitutionStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [substitutionsByIngredient, setSubstitutionsByIngredient] = useState<
    Record<string, IngredientSubstitution[]>
  >({});

  const isLoading = status === 'loading';
  const visibleSubstitutions = ingredients
    .map((ingredient) => ({
      ingredient,
      substitutions: substitutionsByIngredient[ingredient] ?? [],
    }))
    .filter((group) => group.substitutions.length > 0);

  async function loadSubstitutions() {
    setStatus('loading');
    setErrorMessage('');

    try {
      const substitutionResults = await Promise.all(
        ingredients.map(async (ingredient) => ({
          ingredient,
          substitutions: await getIngredientSubstitutions(
            ingredient,
            restrictions,
            measurementSystem,
          ),
        })),
      );

      setSubstitutionsByIngredient(
        substitutionResults.reduce<Record<string, IngredientSubstitution[]>>(
          (currentSubstitutions, result) => ({
            ...currentSubstitutions,
            [result.ingredient]: result.substitutions,
          }),
          {},
        ),
      );
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not load ingredient alternatives.',
      );
    }
  }

  function isSelected(substitution: IngredientSubstitution): boolean {
    return selectedSubstitutions.some(
      (selectedSubstitution) =>
        selectedSubstitution.original_ingredient ===
          substitution.original_ingredient &&
        selectedSubstitution.alternative_ingredient ===
          substitution.alternative_ingredient,
    );
  }

  return (
    <View style={styles.panel}>
      <Pressable
        accessibilityRole="button"
        disabled={isLoading}
        onPress={() => void loadSubstitutions()}
        style={({ pressed }) => [
          styles.secondaryButton,
          pressed && !isLoading ? styles.secondaryButtonPressed : null,
          isLoading ? styles.secondaryButtonDisabled : null,
        ]}
      >
        {isLoading ? (
          <ActivityIndicator color="#2f6f4e" />
        ) : (
          <Text style={styles.secondaryButtonText}>Suggest Alternatives</Text>
        )}
      </Pressable>

      {status === 'error' && errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {status === 'success' && visibleSubstitutions.length === 0 ? (
        <Text style={styles.bodyText}>No suitable alternatives found.</Text>
      ) : null}

      {visibleSubstitutions.map((group) => (
        <View key={group.ingredient} style={styles.group}>
          <Text style={styles.groupTitle}>Alternatives for {group.ingredient}</Text>
          {group.substitutions.map((substitution) => {
            const selected = isSelected(substitution);

            return (
              <Pressable
                accessibilityRole="button"
                key={`${substitution.original_ingredient}-${substitution.alternative_ingredient}`}
                onPress={() =>
                  onSelectSubstitution({
                    original_ingredient: substitution.original_ingredient,
                    alternative_ingredient: substitution.alternative_ingredient,
                  })
                }
                style={({ pressed }) => [
                  styles.substitutionCard,
                  selected ? styles.substitutionCardSelected : null,
                  pressed && !selected ? styles.substitutionCardPressed : null,
                ]}
              >
                <Text
                  style={[
                    styles.substitutionTitle,
                    selected ? styles.substitutionTitleSelected : null,
                  ]}
                >
                  {substitution.alternative_ingredient}
                  {selected ? ' selected' : ''}
                </Text>
                {substitution.note ? (
                  <Text style={styles.bodyText}>{substitution.note}</Text>
                ) : null}
                {substitution.alternative_measurement ? (
                  <Text style={styles.metaText}>
                    Amount: {substitution.alternative_measurement.text}
                  </Text>
                ) : null}
                <Text style={styles.metaText}>
                  Warning tags:{' '}
                  {substitution.warning_tags.length > 0
                    ? substitution.warning_tags.join(', ')
                    : 'none'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 10,
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    color: '#2f6f4e',
    fontSize: 15,
    fontWeight: '700',
  },
  substitutionCard: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
    padding: 12,
  },
  substitutionCardPressed: {
    backgroundColor: '#eef6f0',
  },
  substitutionCardSelected: {
    backgroundColor: '#e3efe7',
    borderColor: '#2f6f4e',
  },
  substitutionTitle: {
    color: '#1f2933',
    fontSize: 15,
    fontWeight: '700',
  },
  substitutionTitleSelected: {
    color: '#2f6f4e',
  },
  bodyText: {
    color: '#42515a',
    fontSize: 14,
    lineHeight: 20,
  },
  metaText: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 14,
    lineHeight: 20,
  },
  secondaryButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: '#2f6f4e',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  secondaryButtonPressed: {
    backgroundColor: '#e3efe7',
  },
  secondaryButtonDisabled: {
    backgroundColor: '#f3f4f6',
    borderColor: '#9ca3af',
  },
  secondaryButtonText: {
    color: '#2f6f4e',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
});
