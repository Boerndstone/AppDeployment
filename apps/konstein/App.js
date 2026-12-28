import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Baby, Bike, Info, ListOrdered, Map as MapIcon, Mountain, NotepadText, Plus, Sun, TrainFront, Umbrella } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import SymbolLegend from './components/Legend';
import RockItemCard from './components/RockItemCard';
import { getClimbingConcept, getCrags, getTopRoutes } from './database/queries';
import RockDetail from './RockDetail';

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

const gradeColors = { 3: '#059669', 4: '#16a34a', 5: '#65a30d', 6: '#d97706', 7: '#ea580c', 8: '#c2410c', 9: '#dc2626', 10: '#e11d48', 11: '#4338ca', project: '#334155' };

function CragList() {
  const db = useSQLiteContext();
  const [crags, setCrags] = useState([]);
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
        const result = await getCrags(db);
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

  async function openInfoView(view) {
    setInfoView(view);
    setInfoError('');
    try {
      if (view === 'concept') {
        setAreaInfo(await getClimbingConcept(db));
      } else if (view === 'top') {
        const result = await getTopRoutes(db);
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
  const items = filteredCrags;
  return (
    <SafeAreaView style={styles.screen}>
      {infoView === null && selectedCrag ? (
        <RockDetail key={selectedCrag.id} rockId={selectedCrag.id} distribution={selectedCrag.distribution} onBack={() => { setSelectedCrag(null); setLoading(false); setError(''); }} />
      ) : infoView === null ? (
        <>
      <View style={styles.header}>
        {selectedCrag && <Pressable onPress={() => { setSelectedCrag(null); setLoading(false); setError(''); }}><Text style={styles.back}>‹ Alle Felsen</Text></Pressable>}
        <Text style={styles.title}>{selectedCrag ? selectedCrag.name : 'Konstein'}</Text>
        {!selectedCrag && (
          <View style={styles.filters} accessibilityLabel="Felsen filtern">
            {filters.map(({ key, label, Icon }) => {
              const selected = !!activeFilters[key];
              const color = '#000000';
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
      {loading ? <ActivityIndicator style={styles.loading} color="#000000" /> : error ? <Text style={styles.message}>Daten konnten nicht geladen werden: {error}</Text> : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.message}>{selectedCrag ? 'Keine Routen gefunden.' : 'Keine Felsen für diese Filter gefunden.'}</Text>}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => (
            <RockItemCard crag={item} onPress={() => setSelectedCrag(item)} />
          )}
        />
      )}
      </View>
        </>
      ) : (
        <View style={styles.content}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{infoView === 'concept' ? 'Kletterkonzeption Konstein' : infoView === 'top' ? 'Top 100' : infoView === 'legend' ? 'Zeichenerklärung' : 'Übersichtskarte'}</Text>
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
          ) : infoView === 'legend' ? (
            <SymbolLegend contentContainerStyle={styles.modalContent} />
          ) : (
            <View style={styles.modalContent}>
              <Text style={styles.conceptText}>Öffne die Karte von Konstein in deinem Browser. Dafür ist eine Internetverbindung erforderlich.</Text>
              <Pressable style={styles.mapLink} accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/?mlat=48.86&mlon=11.09#map=12/48.86/11.09').catch((e) => setInfoError(e.message))}>
                <MapIcon size={18} color="#000000" /><Text style={styles.mapLinkText}>Karte öffnen</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
      {!(infoView === null && selectedCrag) && <View style={styles.bottomBar} accessibilityLabel="Bereiche">
        {[
          { key: null, label: 'Felsen', Icon: Mountain },
          { key: 'map', label: 'Karte', Icon: MapIcon },
          { key: 'top', label: 'Top 100', Icon: ListOrdered },
          { key: 'concept', label: 'Konzeption', Icon: Info },
          { key: 'legend', label: 'Zeichenerklärung', Icon: NotepadText },
        ].map(({ key, label, Icon }) => {
          const selected = infoView === key;
          return (
            <Pressable key={label} testID={`main-tab-${key || 'rocks'}`} style={styles.bottomItem} accessibilityRole="tab"
              accessibilityLabel={key === 'concept' ? 'Kletterkonzeption' : label}
              accessibilityState={{ selected }}
              onPress={() => key === null ? setInfoView(null) : openInfoView(key)}>
              <Icon size={21} color="#000000" strokeWidth={selected ? 2.5 : 2} />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.bottomLabel, selected && styles.bottomLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>}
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
  bottomLabel: { color: '#000000', fontSize: 11 },
  bottomLabelSelected: { color: '#000000', fontWeight: '700' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', padding: 22, borderBottomWidth: 1, borderColor: '#e1e5e1' },
  modalTitle: { fontSize: 23, fontWeight: '700', color: '#000000' },
  modalContent: { padding: 22 },  
  conceptText: { fontSize: 16, lineHeight: 25, color: '#000000' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e8ede8' },
  rank: { width: 28, color: '#000000' },
  topDetails: { flex: 1 },
  mapLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 20, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#e1ebe4', borderRadius: 9 },
  mapLinkText: { color: '#000000', fontWeight: '600' },
  header: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 12 },
  title: { color: '#000000', fontSize: 36, fontWeight: '700', marginTop: 5 },
  subtitle: { color: '#000000', marginTop: 4, marginBottom: 20 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 16 },
  filterButton: { height: 44, minWidth: 44, paddingHorizontal: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#e1e5e1', borderRadius: 9 },
  filterSelected: { backgroundColor: '#d6e8da', borderColor: '#315b40' },
  list: { paddingHorizontal: 22, paddingBottom: 30 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginTop: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cardTitle: { flex: 1, color: '#000000', fontSize: 17, fontWeight: '600' },
  detail: { color: '#000000', fontSize: 13, marginTop: 7 },
  grade: { color: '#000000', fontWeight: '700' },
  chevron: { color: '#000000', fontSize: 25 },
  back: { color: '#000000', fontWeight: '600', marginBottom: 20 },
  
  loading: { marginTop: 40 },
  message: { color: '#000000', margin: 22 },
});
