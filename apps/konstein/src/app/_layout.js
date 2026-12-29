import { useState } from 'react';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const databaseAsset = { assetId: require('../../assets/konstein.db') };

export default function RootLayout() {
  const [error, setError] = useState('');
  if (error) return <SafeAreaProvider><SafeAreaView><Text>Datenbank konnte nicht geöffnet werden: {error}</Text></SafeAreaView></SafeAreaProvider>;
  return <SafeAreaProvider>
    <SQLiteProvider databaseName="konstein.db" assetSource={databaseAsset} onError={(e) => setError(e.message)}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </SQLiteProvider>
  </SafeAreaProvider>;
}
