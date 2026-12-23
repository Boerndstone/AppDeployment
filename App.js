import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { ActivityIndicator, FlatList, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';

// The bundled database is copied into writable app storage on first launch.
// Subsequent launches use that local copy, even without an internet connection.
const databaseAsset = { assetId: require('./assets/konstein.db') };

function CragList() {
  const db = useSQLiteContext();
  const [crags, setCrags] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedCrag, setSelectedCrag] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadCrags() {
      try {
        // Read the local database, not the network. A route count is included per crag.
        const result = await db.getAllAsync(`
          SELECT rock.id, rock.name, rock.height, rock.orientation, rock.banned,
                 COUNT(routes.id) AS route_count
          FROM rock LEFT JOIN routes ON routes.rock_id = rock.id
          GROUP BY rock.id ORDER BY rock.nr, rock.name
        `);
        if (active) setCrags(result);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCrags();
    return () => { active = false; };
  }, [db]);

  useEffect(() => {
    if (!selectedCrag) return;
    let active = true;
    // Bind the ID as a parameter rather than inserting it into SQL text.
    db.getAllAsync(
      'SELECT id, name, grade, first_ascent, nr FROM routes WHERE rock_id = ? ORDER BY nr, name',
      [selectedCrag.id]
    ).then((result) => {
      if (active) setRoutes(result);
    }).catch((e) => {
      if (active) setError(e.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [db, selectedCrag]);

  const items = (selectedCrag ? routes : crags).filter((item) =>
    item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  );
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        {selectedCrag && <Pressable onPress={() => { setSelectedCrag(null); setSearch(''); setLoading(false); setError(''); }}><Text style={styles.back}>‹ Alle Felsen</Text></Pressable>}
        <Text style={styles.eyebrow}>OFFLINE KLETTERFÜHRER</Text>
        <Text style={styles.title}>{selectedCrag ? selectedCrag.name : 'Konstein'}</Text>
        <Text style={styles.subtitle}>{selectedCrag ? `${selectedCrag.route_count} Routen` : `${crags.length} Felsen · lokal auf deinem Gerät`}</Text>
        {selectedCrag?.banned ? <Text style={styles.warning}>Sperrung hinterlegt. Bitte aktuelle Informationen vor Ort prüfen.</Text> : null}
        <TextInput style={styles.search} value={search} onChangeText={setSearch} placeholder={selectedCrag ? 'Route suchen' : 'Fels suchen'} accessibilityLabel={selectedCrag ? 'Route suchen' : 'Fels suchen'} />
      </View>
      {loading ? <ActivityIndicator style={styles.loading} /> : error ? <Text style={styles.message}>Daten konnten nicht geladen werden: {error}</Text> : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.message}>Keine Ergebnisse gefunden.</Text>}
          renderItem={({ item }) => selectedCrag ? (
            <View style={styles.card}>
              <View style={styles.row}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.grade}>{item.grade || '–'}</Text></View>
              {item.first_ascent ? <Text style={styles.detail}>Erstbegehung: {item.first_ascent}</Text> : null}
            </View>
          ) : (
            <Pressable style={styles.card} onPress={() => { setSearch(''); setRoutes([]); setError(''); setLoading(true); setSelectedCrag(item); }} accessibilityRole="button">
              <View style={styles.row}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.chevron}>›</Text></View>
              <Text style={styles.detail}>{[`${item.route_count} Routen`, item.height ? `${item.height} m` : null, item.orientation].filter(Boolean).join(' · ')}</Text>
              {item.banned ? <Text style={styles.warning}>Sperrung hinterlegt</Text> : null}
            </Pressable>
          )}
        />
      )}
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

export default function App() {
  const [error, setError] = useState('');
  if (error) return <SafeAreaView style={styles.screen}><Text style={styles.message}>Datenbank konnte nicht geöffnet werden: {error}</Text></SafeAreaView>;
  return (
    <SQLiteProvider databaseName="konstein.db" assetSource={databaseAsset} onError={(e) => setError(e.message)}>
      <CragList />
    </SQLiteProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f5f0' },
  header: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 12 },
  eyebrow: { color: '#607a66', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: '#1d3326', fontSize: 36, fontWeight: '700', marginTop: 5 },
  subtitle: { color: '#647269', marginTop: 4, marginBottom: 20 },
  search: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  list: { paddingHorizontal: 22, paddingBottom: 30 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginTop: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cardTitle: { flex: 1, color: '#20362a', fontSize: 17, fontWeight: '600' },
  detail: { color: '#66766b', fontSize: 13, marginTop: 7 },
  grade: { color: '#315b40', fontWeight: '700' },
  chevron: { color: '#799082', fontSize: 25 },
  back: { color: '#315b40', fontWeight: '600', marginBottom: 20 },
  warning: { color: '#a04431', marginTop: 8, marginBottom: 8 },
  loading: { marginTop: 40 },
  message: { color: '#647269', margin: 22 },
});
