import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import RockDetail from './RockDetail';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowUp10, Baby, Bike, Hammer, HandFist, HardHat, Info, ListOrdered, Map as MapIcon, Mountain, NotepadText, Plus, Skull, Star, Sun, TrainFront, Trash, TriangleAlert, Umbrella } from 'lucide-react-native';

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

// Metro requires static image references; keys match rock.preview_image in SQLite.
const rockImages = {
  'konstein-aichaer-wand': require('./assets/konstein-aichaer-wand.webp'),
  'konstein-asterix-und-obelix': require('./assets/konstein-asterix-und-obelix.webp'),
  'konstein-backenzahn': require('./assets/konstein-backenzahn.webp'),
  'konstein-bergspinnenturm': require('./assets/konstein-bergspinnenturm.webp'),
  'konstein-braut-und-braeutigam': require('./assets/konstein-braut-und-braeutigam.webp'),
  'konstein-burgstein': require('./assets/konstein-burgstein.webp'),
  'konstein-dohlenfels-rueckseite': require('./assets/konstein-dohlenfels-rueckseite.webp'),
  'konstein-dohlenfels': require('./assets/konstein-dohlenfels.webp'),
  'konstein-dohlenturm': require('./assets/konstein-dohlenturm.webp'),
  'konstein-dohlenwandl': require('./assets/konstein-dohlenwandl.webp'),
  'konstein-dollnsteiner-turm': require('./assets/konstein-dollnsteiner-turm.webp'),
  'konstein-dollnsteiner-wand': require('./assets/konstein-dollnsteiner-wand.webp'),
  'konstein-dornroeschenturm': require('./assets/konstein-dornroeschenturm.webp'),
  'konstein-felsengarten': require('./assets/konstein-felsengarten.webp'),
  'konstein-fensterlwand': require('./assets/konstein-fensterlwand.webp'),
  'konstein-foersterfels': require('./assets/konstein-foersterfels.webp'),
  'konstein-hexenkessel': require('./assets/konstein-hexenkessel.webp'),
  'konstein-hintere-konsteiner-wand': require('./assets/konstein-hintere-konsteiner-wand.webp'),
  'konstein-konsteiner-wand': require('./assets/konstein-konsteiner-wand.webp'),
  'konstein-leinwandl': require('./assets/konstein-leinwandl.webp'),
  'konstein-lochwand': require('./assets/konstein-lochwand.webp'),
  'konstein-lucky-luke': require('./assets/konstein-lucky-luke.webp'),
  'konstein-madonna': require('./assets/konstein-madonna.webp'),
  'konstein-maerchenturm': require('./assets/konstein-maerchenturm.webp'),
  'konstein-merltuerme': require('./assets/konstein-merltuerme.webp'),
  'konstein-muenchner-wand': require('./assets/konstein-muenchner-wand.webp'),
  'konstein-oberlaender-wand': require('./assets/konstein-oberlaender-wand.webp'),
  'konstein-oberlandwand': require('./assets/konstein-oberlandwand.webp'),
  'konstein-oerlaender-turm': require('./assets/konstein-oerlaender-turm.webp'),
  'konstein-pinwandl': require('./assets/konstein-pinwandl.webp'),
  'konstein-vergessene-wand': require('./assets/konstein-vergessene-wand.webp'),
  'konstein-weisse-wand': require('./assets/konstein-weisse-wand.webp'),
  'konstein-zahn': require('./assets/konstein-zahn.webp'),
};
const gradeColors = { 3: '#059669', 4: '#16a34a', 5: '#65a30d', 6: '#d97706', 7: '#ea580c', 8: '#c2410c', 9: '#dc2626', 10: '#e11d48', 11: '#4338ca', project: '#334155' };

function GradeDistribution({ crag }) {
  const segments = crag.distribution || [];
  const description = segments.map(({ bucket, count }) => `${bucket === 'project' ? 'Projekte' : `Grad ${bucket}`}: ${count}`).join('; ');
  return (
    <View style={styles.distribution} accessible accessibilityLabel={`${crag.route_count} Routen. ${description}`}>
      <Text style={styles.routeCount}>{crag.route_count}</Text>
      <View style={styles.gradeChart}>
        <View style={styles.gradeCounts}>
          {segments.map(({ bucket, count }) => <Text key={bucket} style={styles.gradeCount}>{count}</Text>)}
        </View>
        <View style={styles.gradeBars}>
          {segments.map(({ bucket }) => <View key={bucket} style={[styles.gradeSegment, { backgroundColor: gradeColors[bucket] }]}><Text style={styles.gradeText}>{bucket === 'project' ? 'Proj.' : bucket}</Text></View>)}
        </View>
      </View>
    </View>
  );
}

const legendItems = [
  { label: 'Schöne Tour', Icon: Star, stars: 1 },
  { label: 'Sehr schöne Tour', Icon: Star, stars: 2 },
  { label: 'Traumtour', Icon: Star, stars: 3 },
  { label: 'Sch...tour', Icon: Trash },
  { label: 'Schlecht abgesichert!', Icon: TriangleAlert },
  { label: 'Gefährlich abgesichert!', Icon: Skull },
  { label: 'Felsqualität nicht ideal. Vorsicht Steine!', Icon: HardHat },
  { label: 'Mehrseillängen-Tour', Icon: ArrowUp10 },
  { label: 'Risskletterei', Icon: HandFist },
  { label: 'Künstliche Griffe', Icon: Hammer },
];

function SymbolLegend() {
  return <ScrollView contentContainerStyle={styles.modalContent}>
    {legendItems.map(({ label, Icon, stars = 1 }) => <View key={label} style={styles.legendRow} accessible accessibilityLabel={stars > 1 ? `${stars} Sterne: ${label}` : label}>
      <View style={styles.legendIcons}>{Array.from({ length: stars }, (_, index) => <Icon key={index} size={19} color={Icon === Star ? '#a16207' : Icon === TriangleAlert ? '#b91c1c' : '#000'} />)}</View>
      <Text style={styles.legendText}>{label}</Text>
    </View>)}
  </ScrollView>;
}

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
          SELECT rock.id, rock.name, rock.height, rock.orientation, rock.banned, rock.preview_image,
                 rock.child_friendly, rock.sunny, rock.rain, rock.train, rock.bike,
                 COUNT(routes.id) AS route_count
          FROM rock LEFT JOIN routes ON routes.rock_id = rock.id
          GROUP BY rock.id ORDER BY rock.nr, rock.name
        `);
        // Match the website's UIAA grade buckets; projects are shown last.
        const gradeRows = await db.getAllAsync(`
          SELECT rock_id, CASE
            WHEN grade_no IS NULL OR grade_no = 0 THEN 'project'
            WHEN grade_no < 5 THEN NULL
            WHEN grade_no <= 7 THEN '3'
            WHEN grade_no <= 10 THEN '4'
            WHEN grade_no <= 14 THEN '5'
            WHEN grade_no <= 21 THEN '6'
            WHEN grade_no <= 27 THEN '7'
            WHEN grade_no <= 35 THEN '8'
            WHEN grade_no <= 43 THEN '9'
            WHEN grade_no <= 51 THEN '10'
            ELSE '11'
          END AS bucket, COUNT(*) AS count
          FROM routes GROUP BY rock_id, bucket
        `);
        const byRock = new Map();
        for (const row of gradeRows) {
          if (row.bucket == null) continue;
          const distribution = byRock.get(row.rock_id) || [];
          distribution.push({ bucket: row.bucket, count: row.count });
          byRock.set(row.rock_id, distribution);
        }
        for (const distribution of byRock.values()) {
          distribution.sort((a, b) => a.bucket === 'project' ? 1 : b.bucket === 'project' ? -1 : Number(a.bucket) - Number(b.bucket));
        }
        if (active) setCrags(result.map((crag) => ({ ...crag, distribution: byRock.get(crag.id) || [] })));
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
          renderItem={({ item }) => selectedCrag ? (
            <View style={styles.card}>
              <View style={styles.row}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.grade}>{item.grade || '–'}</Text></View>
              {item.first_ascent ? <Text style={styles.detail}>Erstbegehung: {item.first_ascent}</Text> : null}
            </View>
          ) : (
            <Pressable testID={`crag-${item.id}`} style={styles.rockCard} onPress={() => { setRoutes([]); setError(''); setLoading(true); setSelectedCrag(item); }} accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.route_count} Routen${item.height ? `, ${item.height} Meter` : ''}${item.orientation ? `, ${item.orientation}` : ''}. ${item.distribution.map(({ bucket, count }) => `${bucket === 'project' ? 'Projekte' : `Grad ${bucket}`}: ${count}`).join(', ')}${item.banned ? '. Sperrung hinterlegt' : ''}`}>
              <View style={styles.rockImageContainer}>
                {rockImages[item.preview_image] ? <Image source={rockImages[item.preview_image]} style={styles.rockImage} resizeMode="cover" /> : <Mountain size={24} color="#000000" />}
              </View>
              <View style={styles.rockContent}>
                <View style={styles.rockHeading}>
                  <Text style={styles.rockName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.rockMeta} numberOfLines={1}>{[item.height ? `${item.height} m` : null, item.orientation].filter(Boolean).join(' | ')}</Text>
                </View>
                <GradeDistribution crag={item} />
                {item.banned ? <Text style={styles.warning}>Sperrung hinterlegt</Text> : null}
              </View>
            </Pressable>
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
            <SymbolLegend />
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
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 22, borderBottomWidth: 1, borderColor: '#e1e5e1' },
  modalTitle: { fontSize: 23, fontWeight: '700', color: '#000000' },
  modalContent: { padding: 22 },
  legendRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#dedede', gap: 12 },
  legendIcons: { width: 70, flexDirection: 'row', alignItems: 'center', gap: 2 },
  legendText: { flex: 1, color: '#000', fontSize: 15 },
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
  rockCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 9, borderWidth: 1, borderColor: '#e5e7eb', marginBottom: 8, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
  rockImageContainer: { width: 75, minHeight: 76, backgroundColor: '#e5e7eb', justifyContent: 'center', alignItems: 'center', alignSelf: 'stretch' },
  rockImage: { width: '100%', height: '100%', position: 'absolute' },
  rockContent: { flex: 1, minWidth: 0, paddingHorizontal: 10, paddingVertical: 8, justifyContent: 'space-between', gap: 5 },
  rockHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  rockName: { flex: 1, color: '#000000', fontSize: 16 },
  rockMeta: { flexShrink: 1, color: '#000000', fontSize: 12 },
  distribution: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  routeCount: { width: 22, color: '#000000', fontSize: 14, lineHeight: 17 },
  gradeChart: { flex: 1, minWidth: 0 },
  gradeCounts: { flexDirection: 'row', marginBottom: 2 },
  gradeCount: { flex: 1, textAlign: 'center', fontSize: 10, color: '#000000' },
  gradeBars: { flexDirection: 'row', height: 16, borderRadius: 4, overflow: 'hidden' },
  gradeSegment: { flex: 1, minWidth: 0, justifyContent: 'center', alignItems: 'center', borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: 'rgba(255,255,255,0.3)' },
  gradeText: { color: '#ffffff', fontSize: 9, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cardTitle: { flex: 1, color: '#000000', fontSize: 17, fontWeight: '600' },
  detail: { color: '#000000', fontSize: 13, marginTop: 7 },
  grade: { color: '#000000', fontWeight: '700' },
  chevron: { color: '#000000', fontSize: 25 },
  back: { color: '#000000', fontWeight: '600', marginBottom: 20 },
  warning: { color: '#000000', marginTop: 8, marginBottom: 8 },
  loading: { marginTop: 40 },
  message: { color: '#000000', margin: 22 },
});
