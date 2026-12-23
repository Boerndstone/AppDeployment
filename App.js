import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { ActivityIndicator, FlatList, Linking, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Info, ListOrdered, Map, X } from 'lucide-react-native';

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
  const [menuOpen, setMenuOpen] = useState(false);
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
    setMenuOpen(false);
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

  const items = (selectedCrag ? routes : crags).filter((item) =>
    item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  );
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        {selectedCrag && <Pressable onPress={() => { setSelectedCrag(null); setSearch(''); setLoading(false); setError(''); }}><Text style={styles.back}>‹ Alle Felsen</Text></Pressable>}
        <View style={styles.areaInformation}>
          <Text style={styles.title}>{selectedCrag ? selectedCrag.name : 'Konstein'}</Text>
          {!selectedCrag && (
            <Pressable
              style={styles.infoButton}
              onPress={() => setMenuOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityLabel="Weitere Informationen"
              accessibilityState={{ expanded: menuOpen }}
              hitSlop={8}
            >
              <Info size={20} color="#1d3326" />
            </Pressable>
          )}
        </View>
        {!selectedCrag && menuOpen && (
          <View style={styles.infoMenu}>
            <Pressable style={styles.menuItem} accessibilityRole="button" onPress={() => openInfoView('concept')}>
              <Info size={18} color="#1d3326" /><Text style={styles.menuText}>Kletterkonzeption</Text>
            </Pressable>
            <Pressable style={styles.menuItem} accessibilityRole="button" onPress={() => openInfoView('top')}>
              <ListOrdered size={18} color="#1d3326" /><Text style={styles.menuText}>Top 100</Text>
            </Pressable>
            <Pressable style={styles.menuItem} accessibilityRole="button" onPress={() => openInfoView('map')}>
              <Map size={18} color="#1d3326" /><Text style={styles.menuText}>Übersichtskarte</Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.subtitle}>{selectedCrag ? `${selectedCrag.route_count} Routen` : `${crags.length} Felsen`}</Text>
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
            <Pressable style={styles.card} onPress={() => { setSearch(''); setRoutes([]); setError(''); setLoading(true); setMenuOpen(false); setSelectedCrag(item); }} accessibilityRole="button">
              <View style={styles.row}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.chevron}>›</Text></View>
              <Text style={styles.detail}>{[`${item.route_count} Routen`, item.height ? `${item.height} m` : null, item.orientation].filter(Boolean).join(' · ')}</Text>
              {item.banned ? <Text style={styles.warning}>Sperrung hinterlegt</Text> : null}
            </Pressable>
          )}
        />
      )}
      <Modal visible={infoView !== null} animationType="slide" onRequestClose={() => setInfoView(null)}>
        <SafeAreaView style={styles.screen}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{infoView === 'concept' ? 'Kletterkonzeption' : infoView === 'top' ? 'Top 100' : 'Übersichtskarte'}</Text>
            <Pressable onPress={() => setInfoView(null)} accessibilityRole="button" accessibilityLabel="Schließen" hitSlop={8} style={styles.infoButton}>
              <X size={22} color="#1d3326" />
            </Pressable>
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
        </SafeAreaView>
      </Modal>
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
  infoButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e1e5e1', borderRadius: 9 },
  infoMenu: { alignSelf: 'flex-end', minWidth: 210, marginTop: 6, marginBottom: 8, paddingVertical: 5, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#e1e5e1', elevation: 3, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 14 },
  menuText: { color: '#1d3326', fontSize: 15 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 22, borderBottomWidth: 1, borderColor: '#e1e5e1' },
  modalTitle: { fontSize: 23, fontWeight: '700', color: '#1d3326' },
  modalContent: { padding: 22 },
  conceptText: { fontSize: 16, lineHeight: 25, color: '#26392e' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e8ede8' },
  rank: { width: 28, color: '#647269' },
  topDetails: { flex: 1 },
  mapLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 20, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#315b40', borderRadius: 9 },
  mapLinkText: { color: '#fff', fontWeight: '600' },
  areaInformation: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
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
