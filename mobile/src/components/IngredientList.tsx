import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AllergenTag } from '../types/recipes';

type IngredientListProps = {
  ingredients: string[];
  ingredientWarningTags: Record<string, AllergenTag[]>;
  onRemoveIngredient: (ingredient: string) => void;
};

export function IngredientList({
  ingredients,
  ingredientWarningTags,
  onRemoveIngredient,
}: IngredientListProps) {
  if (ingredients.length === 0) {
    return <Text style={styles.emptyText}>No ingredients added yet.</Text>;
  }

  return (
    <View style={styles.list}>
      {ingredients.map((ingredient) => {
        const warningTags = ingredientWarningTags[ingredient] || [];

        return (
          <View key={ingredient} style={styles.item}>
            <View style={styles.ingredientTextArea}>
              <Text style={styles.itemText}>{ingredient}</Text>
              {warningTags.length > 0 ? (
                <View style={styles.warningBadge}>
                  <Text style={styles.warningIcon}>!</Text>
                  <Text style={styles.warningText}>
                    {warningTags.map(formatWarningTag).join(', ')}
                  </Text>
                </View>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onRemoveIngredient(ingredient)}
              style={({ pressed }) => [
                styles.removeButton,
                pressed ? styles.removeButtonPressed : null,
              ]}
            >
              <Text style={styles.removeButtonText}>Remove</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

function formatWarningTag(tag: AllergenTag): string {
  return tag.replace(/_/g, ' ');
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 15,
    lineHeight: 21,
  },
  item: {
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 50,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  ingredientTextArea: {
    flex: 1,
    gap: 6,
    paddingRight: 10,
  },
  itemText: {
    color: '#1f2933',
    fontSize: 16,
  },
  warningBadge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  warningIcon: {
    color: '#92400e',
    fontSize: 13,
    fontWeight: '700',
  },
  warningText: {
    color: '#92400e',
    fontSize: 13,
    fontWeight: '700',
  },
  removeButton: {
    borderColor: '#dc2626',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  removeButtonPressed: {
    backgroundColor: '#fee2e2',
  },
  removeButtonText: {
    color: '#b91c1c',
    fontSize: 14,
    fontWeight: '700',
  },
});
