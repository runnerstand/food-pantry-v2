import * as FileSystem from 'expo-file-system/legacy';

import type { DietaryRestriction, MeasurementSystem } from '../types/recipes';

const PREFERENCES_FILE_URI = `${FileSystem.documentDirectory ?? ''}smart-pantry-preferences.json`;
const VALID_RESTRICTIONS = new Set<DietaryRestriction>([
  'dairy',
  'egg',
  'soy',
  'nuts',
  'gluten',
  'seafood',
  'shellfish',
  'sesame',
  'legumes',
]);
const DEFAULT_MEASUREMENT_SYSTEM: MeasurementSystem = 'metric';

export type StoredPreferences = {
  restrictions: DietaryRestriction[];
  measurementSystem: MeasurementSystem;
};

export async function loadUserPreferences(): Promise<StoredPreferences> {
  if (!FileSystem.documentDirectory) {
    return defaultPreferences();
  }

  const fileInfo = await FileSystem.getInfoAsync(PREFERENCES_FILE_URI);

  if (!fileInfo.exists) {
    return defaultPreferences();
  }

  try {
    const storedValue = await FileSystem.readAsStringAsync(PREFERENCES_FILE_URI);
    const parsedValue = JSON.parse(storedValue);

    if (Array.isArray(parsedValue)) {
      return {
        restrictions: parseRestrictions(parsedValue),
        measurementSystem: DEFAULT_MEASUREMENT_SYSTEM,
      };
    }

    return {
      restrictions: parseRestrictions(parsedValue.restrictions),
      measurementSystem:
        parsedValue.measurementSystem === 'us' ? 'us' : DEFAULT_MEASUREMENT_SYSTEM,
    };
  } catch {
    return defaultPreferences();
  }
}

export async function saveUserPreferences(
  preferences: StoredPreferences,
): Promise<void> {
  if (!FileSystem.documentDirectory) {
    return;
  }

  await FileSystem.writeAsStringAsync(
    PREFERENCES_FILE_URI,
    JSON.stringify(preferences),
  );
}

export async function clearDietaryRestrictions(): Promise<void> {
  if (!FileSystem.documentDirectory) {
    return;
  }

  const fileInfo = await FileSystem.getInfoAsync(PREFERENCES_FILE_URI);

  if (fileInfo.exists) {
    await FileSystem.deleteAsync(PREFERENCES_FILE_URI);
  }
}

function defaultPreferences(): StoredPreferences {
  return {
    restrictions: [],
    measurementSystem: DEFAULT_MEASUREMENT_SYSTEM,
  };
}

function parseRestrictions(value: unknown): DietaryRestriction[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (restriction): restriction is DietaryRestriction =>
      typeof restriction === 'string' &&
      VALID_RESTRICTIONS.has(restriction as DietaryRestriction),
  );
}
