import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AllergenTag, RecipeMatchResult } from '../types/recipes';

type RecipeResultsListProps = {
  onOpenRecipe: (result: RecipeMatchResult) => void;
  results: RecipeMatchResult[];
};

export function RecipeResultsList({
  onOpenRecipe,
  results,
}: RecipeResultsListProps) {
  return (
    <View style={styles.list}>
      <Text style={styles.heading}>Recipe Matches</Text>
      {results.map((result, index) => (
        <Pressable
          accessibilityRole="button"
          key={result.recipe.id}
          onPress={() => onOpenRecipe(result)}
          style={({ pressed }) => [
            styles.card,
            pressed ? styles.cardPressed : null,
          ]}
        >
          <View style={styles.titleRow}>
            <Text style={styles.rank}>{index + 1}</Text>
            <Text style={styles.title}>{result.recipe.title}</Text>
          </View>
          <View style={styles.metaGrid}>
            <Text style={styles.metaText}>{result.match_percentage}% match</Text>
            <Text style={styles.metaText}>
              {result.recipe.cooking_time_minutes} min
            </Text>
            <Text style={styles.metaText}>
              {result.missing_ingredients.length} missing
            </Text>
          </View>
          {result.warning_tags.length > 0 ? (
            <View style={styles.warningRow}>
              {result.warning_tags.map((tag) => (
                <Text key={tag} style={styles.warningBadge}>
                  {formatWarningTag(tag)}
                </Text>
              ))}
            </View>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

function formatWarningTag(tag: AllergenTag): string {
  return tag.replace(/_/g, ' ');
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  heading: {
    color: '#1f2933',
    fontSize: 22,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  cardPressed: {
    backgroundColor: '#eef6f0',
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  rank: {
    backgroundColor: '#2f6f4e',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 24,
    minWidth: 24,
    overflow: 'hidden',
    textAlign: 'center',
  },
  title: {
    color: '#1f2933',
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaText: {
    backgroundColor: '#f8fafc',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    color: '#42515a',
    fontSize: 14,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  warningRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  warningBadge: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderRadius: 8,
    borderWidth: 1,
    color: '#92400e',
    fontSize: 13,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
