import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RockDetail from '../../../RockDetail';
import { getCrags } from '../../../database/queries';

export default function RockScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const db = useSQLiteContext();
  const [result, setResult] = useState(null);
  const rockId = typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : null;

  useEffect(() => {
    let active = true;
    if (!rockId) return () => { active = false; };
    getCrags(db).then((crags) => {
      if (!active) return;
      const crag = crags.find((item) => item.id === rockId);
      setResult({ rockId, crag, error: crag ? '' : 'Fels nicht gefunden' });
    }).catch((e) => { if (active) setResult({ rockId, error: e.message }); });
    return () => { active = false; };
  }, [db, rockId]);

  const crag = result?.rockId === rockId ? result.crag : null;
  const error = !rockId ? 'Fels nicht gefunden' : result?.rockId === rockId ? result.error : '';

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
    {error ? <><Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Zurück zu allen Felsen"><Text>‹ Alle Felsen</Text></Pressable><Text>Daten konnten nicht geladen werden: {error}</Text></> : crag ? <RockDetail key={crag.id} rockId={crag.id} distribution={crag.distribution} onBack={goBack} /> : <ActivityIndicator color="#000" />}
  </SafeAreaView>;
}
