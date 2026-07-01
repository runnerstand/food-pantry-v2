import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMemo, useState } from 'react';

import type { SavedRecipe } from '../types/recipes';

type SortOrder = 'newest' | 'oldest';

type SavedRecipesScreenProps = {
  errorMessage: string;
  isLoading: boolean;
  isRefreshing: boolean;
  onBack: () => void;
  onOpenRecipe: (recipe: SavedRecipe) => void;
  onRefresh: () => void;
  onRetry: () => void;
  recipes: SavedRecipe[];
};

export function SavedRecipesScreen({
  errorMessage,
  isLoading,
  isRefreshing,
  onBack,
  onOpenRecipe,
  onRefresh,
  onRetry,
  recipes,
}: SavedRecipesScreenProps) {
  const [searchText, setSearchText] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const normalizedSearch = searchText.trim().toLowerCase();
  const visibleRecipes = useMemo(() => {
    const filteredRecipes = normalizedSearch
      ? recipes.filter((recipe) =>
          recipe.title.toLowerCase().includes(normalizedSearch),
        )
      : recipes;

    return [...filteredRecipes].sort((firstRecipe, secondRecipe) => {
      const firstTime = getSavedTime(firstRecipe.created_at);
      const secondTime = getSavedTime(secondRecipe.created_at);

      if (firstTime === null && secondTime === null) {
        return 0;
      }

      if (firstTime === null) {
        return 1;
      }

      if (secondTime === null) {
        return -1;
      }

      return sortOrder === 'newest'
        ? secondTime - firstTime
        : firstTime - secondTime;
    });
  }, [normalizedSearch, recipes, sortOrder]);
  const hasSearch = normalizedSearch.length > 0;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
      }
    >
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
        <Text style={styles.title}>Saved Recipes</Text>
      </View>

      {isLoading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator color="#2f6f4e" />
          <Text style={styles.stateText}>Loading saved recipes...</Text>
        </View>
      ) : null}

      {!isLoading && errorMessage ? (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onRetry}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={styles.primaryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {!isLoading && !errorMessage && recipes.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>No saved recipes yet</Text>
          <Text style={styles.stateText}>
            Save a generated recipe and it will appear here.
          </Text>
        </View>
      ) : null}

      {!isLoading && !errorMessage && recipes.length > 0 ? (
        <>
          <View style={styles.controls}>
            <TextInput
              autoCapitalize="none"
              onChangeText={setSearchText}
              placeholder="Search saved recipes"
              style={styles.searchInput}
              value={searchText}
            />
            <View style={styles.sortRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSortOrder('newest')}
                style={({ pressed }) => [
                  styles.sortButton,
                  sortOrder === 'newest' ? styles.sortButtonActive : null,
                  pressed ? styles.sortButtonPressed : null,
                ]}
              >
                <Text
                  style={[
                    styles.sortButtonText,
                    sortOrder === 'newest'
                      ? styles.sortButtonTextActive
                      : null,
                  ]}
                >
                  Newest
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSortOrder('oldest')}
                style={({ pressed }) => [
                  styles.sortButton,
                  sortOrder === 'oldest' ? styles.sortButtonActive : null,
                  pressed ? styles.sortButtonPressed : null,
                ]}
              >
                <Text
                  style={[
                    styles.sortButtonText,
                    sortOrder === 'oldest'
                      ? styles.sortButtonTextActive
                      : null,
                  ]}
                >
                  Oldest
                </Text>
              </Pressable>
            </View>
            <Text style={styles.visibleCount}>
              Showing {visibleRecipes.length} of {recipes.length} saved recipes
            </Text>
          </View>

          {visibleRecipes.length === 0 && hasSearch ? (
            <View style={styles.stateBox}>
              <Text style={styles.stateTitle}>No matching recipes</Text>
              <Text style={styles.stateText}>
                Try a different recipe title or clear the search field.
              </Text>
            </View>
          ) : null}

          <View style={styles.list}>
            {visibleRecipes.map((recipe) => (
              <Pressable
                accessibilityRole="button"
                key={recipe.id}
                onPress={() => onOpenRecipe(recipe)}
                style={({ pressed }) => [
                  styles.card,
                  pressed ? styles.cardPressed : null,
                ]}
              >
                <Text style={styles.cardTitle}>{recipe.title}</Text>
                <Text style={styles.cardMeta}>
                  {recipe.cooking_time_minutes} minutes
                </Text>
                <Text style={styles.cardMeta}>
                  {recipe.ingredients.length} ingredients
                </Text>
                {recipe.created_at ? (
                  <Text style={styles.cardDate}>
                    Saved {formatSavedDate(recipe.created_at)}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

function getSavedTime(value: string | undefined): number | null {
  if (!value) {
    return null;
  }

  const savedDate = new Date(value);

  return Number.isNaN(savedDate.getTime()) ? null : savedDate.getTime();
}

function formatSavedDate(value: string): string {
  const savedDate = new Date(value);

  if (Number.isNaN(savedDate.getTime())) {
    return value;
  }

  return savedDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    gap: 12,
  },
  title: {
    color: '#1f2933',
    fontSize: 30,
    fontWeight: '700',
  },
  list: {
    gap: 12,
  },
  controls: {
    gap: 10,
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1f2933',
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    alignItems: 'center',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  sortButtonActive: {
    backgroundColor: '#2f6f4e',
    borderColor: '#2f6f4e',
  },
  sortButtonPressed: {
    backgroundColor: '#e3efe7',
  },
  sortButtonText: {
    color: '#42515a',
    fontSize: 15,
    fontWeight: '700',
  },
  sortButtonTextActive: {
    color: '#ffffff',
  },
  visibleCount: {
    color: '#52616b',
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    padding: 16,
  },
  cardPressed: {
    backgroundColor: '#eef6f0',
  },
  cardTitle: {
    color: '#1f2933',
    fontSize: 20,
    fontWeight: '700',
  },
  cardMeta: {
    color: '#42515a',
    fontSize: 15,
    lineHeight: 21,
  },
  cardDate: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 20,
  },
  stateBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  stateTitle: {
    color: '#1f2933',
    fontSize: 20,
    fontWeight: '700',
  },
  stateText: {
    color: '#52616b',
    fontSize: 15,
    lineHeight: 21,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 15,
    lineHeight: 21,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#2f6f4e',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryButtonPressed: {
    backgroundColor: '#25583e',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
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
