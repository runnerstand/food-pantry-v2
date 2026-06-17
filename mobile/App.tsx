import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { API_BASE_URL } from './src/config/api';

type HealthResponse = {
  status: string;
};

type CheckStatus = 'idle' | 'loading' | 'success' | 'error';

export default function App() {
  const [checkStatus, setCheckStatus] = useState<CheckStatus>('idle');
  const [statusMessage, setStatusMessage] = useState(
    'Tap the button to check the backend connection.',
  );

  async function checkBackend() {
    setCheckStatus('loading');
    setStatusMessage('Checking backend...');

    try {
      const response = await fetch(`${API_BASE_URL}/health`);

      if (!response.ok) {
        throw new Error(`Backend returned HTTP ${response.status}.`);
      }

      const data = (await response.json()) as HealthResponse;
      setCheckStatus('success');
      setStatusMessage(`Backend connected. Status: ${data.status}`);
    } catch (error) {
      setCheckStatus('error');
      setStatusMessage(
        error instanceof Error
          ? `Could not connect to the backend. ${error.message}`
          : 'Could not connect to the backend. Check that the API is running.',
      );
    }
  }

  const isLoading = checkStatus === 'loading';

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Smart Pantry</Text>
        <Text style={styles.description}>
          Track pantry ingredients and connect them to simple recipe ideas.
        </Text>

        <Pressable
          accessibilityRole="button"
          disabled={isLoading}
          onPress={checkBackend}
          style={({ pressed }) => [
            styles.button,
            pressed && !isLoading ? styles.buttonPressed : null,
            isLoading ? styles.buttonDisabled : null,
          ]}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Checking...' : 'Check Backend'}
          </Text>
        </Pressable>

        <View style={styles.statusRow}>
          {isLoading ? <ActivityIndicator color="#2563eb" /> : null}
          <Text style={[styles.statusMessage, styles[checkStatus]]}>
            {statusMessage}
          </Text>
        </View>
      </View>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  title: {
    color: '#0f172a',
    fontSize: 34,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    color: '#475569',
    fontSize: 17,
    lineHeight: 24,
    marginBottom: 28,
    textAlign: 'center',
  },
  button: {
    minWidth: 180,
    alignItems: 'center',
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  buttonPressed: {
    backgroundColor: '#1d4ed8',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  statusRow: {
    minHeight: 56,
    alignItems: 'center',
    gap: 10,
    justifyContent: 'center',
    marginTop: 22,
  },
  statusMessage: {
    color: '#334155',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  idle: {
    color: '#334155',
  },
  loading: {
    color: '#2563eb',
  },
  success: {
    color: '#15803d',
  },
  error: {
    color: '#b91c1c',
  },
});
