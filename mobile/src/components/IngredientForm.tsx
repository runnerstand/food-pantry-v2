import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type IngredientFormProps = {
  ingredientText: string;
  inputMessage: string;
  onAddIngredient: () => void;
  onSelectSuggestion: (ingredient: string) => void;
  onChangeIngredientText: (text: string) => void;
  suggestionErrorMessage: string;
  suggestionStatus: 'idle' | 'loading' | 'empty' | 'error' | 'success';
  suggestions: string[];
};

export function IngredientForm({
  ingredientText,
  inputMessage,
  onAddIngredient,
  onChangeIngredientText,
  onSelectSuggestion,
  suggestionErrorMessage,
  suggestionStatus,
  suggestions,
}: IngredientFormProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.label}>Ingredient</Text>
      <View style={styles.row}>
        <TextInput
          autoCapitalize="none"
          onChangeText={onChangeIngredientText}
          onSubmitEditing={onAddIngredient}
          placeholder="egg"
          returnKeyType="done"
          style={styles.input}
          value={ingredientText}
        />
        <Pressable
          accessibilityRole="button"
          onPress={onAddIngredient}
          style={({ pressed }) => [
            styles.addButton,
            pressed ? styles.addButtonPressed : null,
          ]}
        >
          <Text style={styles.addButtonText}>Add</Text>
        </Pressable>
      </View>
      {inputMessage ? <Text style={styles.message}>{inputMessage}</Text> : null}
      <SuggestionPanel
        errorMessage={suggestionErrorMessage}
        onSelectSuggestion={onSelectSuggestion}
        status={suggestionStatus}
        suggestions={suggestions}
      />
    </View>
  );
}

type SuggestionPanelProps = {
  errorMessage: string;
  onSelectSuggestion: (ingredient: string) => void;
  status: 'idle' | 'loading' | 'empty' | 'error' | 'success';
  suggestions: string[];
};

function SuggestionPanel({
  errorMessage,
  onSelectSuggestion,
  status,
  suggestions,
}: SuggestionPanelProps) {
  if (status === 'idle') {
    return null;
  }

  if (status === 'loading') {
    return <Text style={styles.suggestionMeta}>Loading suggestions...</Text>;
  }

  if (status === 'error') {
    return (
      <Text style={styles.suggestionError}>
        {errorMessage || 'Could not load suggestions.'}
      </Text>
    );
  }

  if (status === 'empty') {
    return <Text style={styles.suggestionMeta}>No suggestions found.</Text>;
  }

  return (
    <View style={styles.suggestionList}>
      {suggestions.map((suggestion) => (
        <Pressable
          accessibilityRole="button"
          key={suggestion}
          onPress={() => onSelectSuggestion(suggestion)}
          style={({ pressed }) => [
            styles.suggestionItem,
            pressed ? styles.suggestionItemPressed : null,
          ]}
        >
          <Text style={styles.suggestionText}>{suggestion}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  label: {
    color: '#1f2933',
    fontSize: 16,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1f2933',
    flex: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: '#1f2933',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 78,
    paddingHorizontal: 16,
  },
  addButtonPressed: {
    backgroundColor: '#111827',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  message: {
    color: '#b45309',
    fontSize: 14,
    lineHeight: 20,
  },
  suggestionList: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  suggestionItem: {
    borderBottomColor: '#edf2ee',
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionItemPressed: {
    backgroundColor: '#eef6f0',
  },
  suggestionText: {
    color: '#1f2933',
    fontSize: 15,
  },
  suggestionMeta: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 20,
  },
  suggestionError: {
    color: '#b91c1c',
    fontSize: 14,
    lineHeight: 20,
  },
});
