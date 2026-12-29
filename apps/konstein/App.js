import { useSQLiteContext } from 'expo-sqlite';
import { useRouter } from 'expo-router';
import { Baby, Bike, Map as MapIcon, Plus, Sun, TrainFront, Umbrella } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SymbolLegend from './components/Legend';
import RockItemCard from './components/RockItemCard';
import { getClimbingConcept, getCrags, getTopRoutes } from './database/queries';

const filters = [
  { key: 'child_friendly', label: 'Kinderfreundlich', Icon: Baby },
  { key: 'sunny', label: 'Sonnig', Icon: Sun },
  { key: 'rain', label: 'Regenschutz', Icon: Umbrella },
  { key: 'train', label: 'Mit Bahn erreichbar', Icon: TrainFront },
  { key: 'bike', label: 'Mit Bahn und Fahrrad erreichbar', Icon: Bike },
];

export default function App({ view = 'rocks' }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [crags, setCrags] = useState([]);
  const [activeFilters, setActiveFilters] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [areaInfo, setAreaInfo] = useState('');
  const [topRoutes, setTopRoutes] = useState([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (view === 'rocks') {
          const result = await getCrags(db);
          if (active) setCrags(result);
        } else if (view === 'concept') {
          const result = await getClimbingConcept(db);
          if (active) setAreaInfo(result);
        } else if (view === 'top') {
          const result = await getTopRoutes(db);
          if (active) setTopRoutes(result);
        }
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [db, view]);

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
  const filteredCrags = crags.filter((crag) => filters.every(({ key }) => !activeFilters[key] || crag[key] === 1));
  const titles = { map: 'Übersichtskarte', top: 'Top 100', concept: 'Kletterkonzeption Konstein', legend: 'Zeichenerklärung' };

  return <SafeAreaView style={styles.screen} edges={['top']}>
    {view === 'rocks' ? <>
      <View style={styles.header}>
        <Text style={styles.title}>Konstein</Text>
        <View style={styles.filters} accessibilityLabel="Felsen filtern">
          {filters.map(({ key, label, Icon }) => {
            const selected = !!activeFilters[key];
            return <Pressable key={key} style={[styles.filterButton, selected && styles.filterSelected]} accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: selected }} onPress={() => setActiveFilters((current) => ({ ...current, [key]: !current[key] }))}>
              {key === 'bike' && <><TrainFront size={18} color="#000" /><Plus size={12} color="#000" /></>}
              <Icon size={18} color="#000" />
            </Pressable>;
          })}
        </View>
        <Text style={styles.subtitle}>{filteredCrags.length} Felsen</Text>
      </View>
      <View style={styles.content}>
        {loading ? <ActivityIndicator style={styles.loading} color="#000" /> : error ? <Text style={styles.message}>Daten konnten nicht geladen werden: {error}</Text> : <FlatList
          data={filteredCrags} keyExtractor={(item) => String(item.id)} contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.message}>Keine Felsen für diese Filter gefunden.</Text>}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => <RockItemCard crag={item} onPress={() => router.push({ pathname: '/rock/[id]', params: { id: String(item.id) } })} />}
        />}
      </View>
    </> : <View style={styles.content}>
      <View style={styles.modalHeader}><Text style={styles.modalTitle}>{titles[view]}</Text></View>
      {loading ? <ActivityIndicator style={styles.loading} color="#000" /> : error ? <Text style={styles.message}>Daten konnten nicht geladen werden: {error}</Text> : view === 'concept' ? <ScrollView contentContainerStyle={styles.modalContent}><Text style={styles.conceptText}>{conceptText || 'Keine Informationen verfügbar.'}</Text></ScrollView>
        : view === 'top' ? <FlatList data={topRoutes} keyExtractor={(item) => String(item.id)} contentContainerStyle={styles.modalContent}
          renderItem={({ item, index }) => <View style={styles.topRow}><Text style={styles.rank}>{index + 1}</Text><View style={styles.topDetails}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.detail}>{item.rock_name}{item.first_ascent ? ` · ${item.first_ascent}` : ''}</Text></View><Text style={styles.grade}>{item.grade || '–'}</Text></View>} />
        : view === 'legend' ? <SymbolLegend contentContainerStyle={styles.modalContent} />
        : <View style={styles.modalContent}><Text style={styles.conceptText}>Öffne die Karte von Konstein in deinem Browser. Dafür ist eine Internetverbindung erforderlich.</Text><Pressable style={styles.mapLink} accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/?mlat=48.86&mlon=11.09#map=12/48.86/11.09').catch((e) => setError(e.message))}><MapIcon size={18} color="#000" /><Text style={styles.mapLinkText}>Karte öffnen</Text></Pressable></View>}
    </View>}
  </SafeAreaView>;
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
