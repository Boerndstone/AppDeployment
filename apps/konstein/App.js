import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { ActivityIndicator, FlatList, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Baby, Bike, Info, ListOrdered, Map, Mountain, Plus, Sun, TrainFront, Umbrella } from 'lucide-react-native';

// The bundled database is copied into writable app storage on first launch.
// Subsequent launches use that local copy, even without an internet connection.
const databaseAsset = { assetId: require('./assets/konstein.db') };
const filters = [
  { key: 'child_friendly', label: 'Kinderfreundlich', Icon: Baby },
  { key: 'sunny', label: 'Sonnig', Icon: Sun },
  { key: 'rain', label: 'Regenschutz', Icon: Umbrella },
  { key: 'train', label: 'Mit Bahn erreichbar', Icon: TrainFront },
  { key: 'bike', label: 'Mit Bahn und Fahrrad erreichbar', Icon: Bike },
];

function CragList() {
  const db = useSQLiteContext();
  const [crags, setCrags] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedCrag, setSelectedCrag] = useState(null);
  const [activeFilters, setActiveFilters] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [infoView, setInfoView] = useState(null);
  const [areaInfo, setAreaInfo] = useState('');
  const [topRoutes, setTopRoutes] = useState([]);
  const [infoError, setInfoError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadCrags() {
      try {
        // Read the local database, not the network. A route count is included per crag.
        const result = await db.getAllAsync(`
          SELECT rock.id, rock.name, rock.height, rock.orientation, rock.banned,
                 rock.child_friendly, rock.sunny, rock.rain, rock.train, rock.bike,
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

  async function openInfoView(view) {
    setInfoView(view);
    setInfoError('');
    try {
      if (view === 'concept') {
        const area = await db.getFirstAsync('SELECT kletterkonzeption FROM area WHERE id = ?', [1]);
        setAreaInfo(area?.kletterkonzeption || 'Keine Informationen verfügbar.');
      } else if (view === 'top') {
        const result = await db.getAllAsync(`
          SELECT routes.id, routes.name, routes.grade, routes.first_ascent, rock.name AS rock_name
          FROM routes JOIN rock ON rock.id = routes.rock_id
          WHERE routes.grade_no IS NOT NULL AND routes.grade_no > 0
          ORDER BY routes.grade_no DESC, routes.name COLLATE NOCASE ASC LIMIT 100
        `);
        setTopRoutes(result);
      }
    } catch (e) {
      setInfoError(e.message);
    }
  }

  // The export stores the climbing concept as HTML; keep its paragraphs readable offline.
  const conceptText = areaInfo
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/(div|p|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const filteredCrags = crags.filter((crag) =>
    filters.every(({ key }) => !activeFilters[key] || crag[key] === 1)
  );
  const items = selectedCrag ? routes : filteredCrags;
  return (
    <SafeAreaView style={styles.screen}>
      {infoView === null ? (
        <>
      <View style={styles.header}>
        {selectedCrag && <Pressable onPress={() => { setSelectedCrag(null); setLoading(false); setError(''); }}><Text style={styles.back}>‹ Alle Felsen</Text></Pressable>}
        <Text style={styles.title}>{selectedCrag ? selectedCrag.name : 'Konstein'}</Text>
        {!selectedCrag && (
          <View style={styles.filters} accessibilityLabel="Felsen filtern">
            {filters.map(({ key, label, Icon }) => {
              const selected = !!activeFilters[key];
              const color = selected ? '#ffffff' : '#1d3326';
              return (
                <Pressable key={key} style={[styles.filterButton, selected && styles.filterSelected]}
                  accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: selected }}
                  onPress={() => setActiveFilters((current) => ({ ...current, [key]: !current[key] }))}>
                  {key === 'bike' && <><TrainFront size={18} color={color} /><Plus size={12} color={color} /></>}
                  <Icon size={18} color={color} />
                </Pressable>
              );
            })}
          </View>
        )}
        <Text style={styles.subtitle}>{selectedCrag ? `${selectedCrag.route_count} Routen` : `${filteredCrags.length} Felsen`}</Text>
        {selectedCrag?.banned ? <Text style={styles.warning}>Sperrung hinterlegt. Bitte aktuelle Informationen vor Ort prüfen.</Text> : null}
      </View>
      <View style={styles.content}>
      {loading ? <ActivityIndicator style={styles.loading} /> : error ? <Text style={styles.message}>Daten konnten nicht geladen werden: {error}</Text> : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.message}>{selectedCrag ? 'Keine Routen gefunden.' : 'Keine Felsen für diese Filter gefunden.'}</Text>}
          renderItem={({ item }) => selectedCrag ? (
            <View style={styles.card}>
              <View style={styles.row}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.grade}>{item.grade || '–'}</Text></View>
              {item.first_ascent ? <Text style={styles.detail}>Erstbegehung: {item.first_ascent}</Text> : null}
            </View>
          ) : (
            <Pressable style={styles.card} onPress={() => { setRoutes([]); setError(''); setLoading(true); setSelectedCrag(item); }} accessibilityRole="button">
              <View style={styles.row}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.chevron}>›</Text></View>
              <Text style={styles.detail}>{[`${item.route_count} Routen`, item.height ? `${item.height} m` : null, item.orientation].filter(Boolean).join(' · ')}</Text>
              {item.banned ? <Text style={styles.warning}>Sperrung hinterlegt</Text> : null}
            </Pressable>
          )}
        />
      )}
      </View>
        </>
      ) : (
        <View style={styles.content}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{infoView === 'concept' ? 'Kletterkonzeption' : infoView === 'top' ? 'Top 100' : 'Übersichtskarte'}</Text>
          </View>
          {infoError ? <Text style={styles.message}>Daten konnten nicht geladen werden: {infoError}</Text> : infoView === 'concept' ? (
            <ScrollView contentContainerStyle={styles.modalContent}><Text style={styles.conceptText}>{conceptText || 'Lade Informationen …'}</Text></ScrollView>
          ) : infoView === 'top' ? (
            <FlatList data={topRoutes} keyExtractor={(item) => String(item.id)} contentContainerStyle={styles.modalContent}
              renderItem={({ item, index }) => (
                <View style={styles.topRow}>
                  <Text style={styles.rank}>{index + 1}</Text>
                  <View style={styles.topDetails}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.detail}>{item.rock_name}{item.first_ascent ? ` · ${item.first_ascent}` : ''}</Text></View>
                  <Text style={styles.grade}>{item.grade || '–'}</Text>
                </View>
              )} />
          ) : (
            <View style={styles.modalContent}>
              <Text style={styles.conceptText}>Öffne die Karte von Konstein in deinem Browser. Dafür ist eine Internetverbindung erforderlich.</Text>
              <Pressable style={styles.mapLink} accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/?mlat=48.86&mlon=11.09#map=12/48.86/11.09').catch((e) => setInfoError(e.message))}>
                <Map size={18} color="#ffffff" /><Text style={styles.mapLinkText}>Karte öffnen</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
      <View style={styles.bottomBar} accessibilityLabel="Bereiche">
        {[
          { key: null, label: 'Felsen', Icon: Mountain },
          { key: 'map', label: 'Karte', Icon: Map },
          { key: 'top', label: 'Top 100', Icon: ListOrdered },
          { key: 'concept', label: 'Konzeption', Icon: Info },
        ].map(({ key, label, Icon }) => {
          const selected = infoView === key;
          return (
            <Pressable key={label} style={styles.bottomItem} accessibilityRole="tab"
              accessibilityLabel={key === 'concept' ? 'Kletterkonzeption' : label}
              accessibilityState={{ selected }}
              onPress={() => key === null ? setInfoView(null) : openInfoView(key)}>
              <Icon size={21} color={selected ? '#315b40' : '#718078'} strokeWidth={selected ? 2.5 : 2} />
              <Text style={[styles.bottomLabel, selected && styles.bottomLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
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
  screen: { flex: 1, backgroundColor: '#ffffff' },
  content: { flex: 1 },
  bottomBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#e1e5e1', backgroundColor: '#ffffff', paddingHorizontal: 6, paddingTop: 6, paddingBottom: 4 },
  bottomItem: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  bottomLabel: { color: '#718078', fontSize: 11 },
  bottomLabelSelected: { color: '#315b40', fontWeight: '700' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 22, borderBottomWidth: 1, borderColor: '#e1e5e1' },
  modalTitle: { fontSize: 23, fontWeight: '700', color: '#1d3326' },
  modalContent: { padding: 22 },
  conceptText: { fontSize: 16, lineHeight: 25, color: '#26392e' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e8ede8' },
  rank: { width: 28, color: '#647269' },
  topDetails: { flex: 1 },
  mapLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 20, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#315b40', borderRadius: 9 },
  mapLinkText: { color: '#fff', fontWeight: '600' },
  header: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 12 },
  title: { color: '#1d3326', fontSize: 36, fontWeight: '700', marginTop: 5 },
  subtitle: { color: '#647269', marginTop: 4, marginBottom: 20 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 16 },
  filterButton: { height: 44, minWidth: 44, paddingHorizontal: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#e1e5e1', borderRadius: 9 },
  filterSelected: { backgroundColor: '#315b40', borderColor: '#315b40' },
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
