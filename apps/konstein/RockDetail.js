import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, Marker, Path, Rect, Circle, Text as SvgText } from 'react-native-svg';
import { useSQLiteContext } from 'expo-sqlite';
import { ChevronDown, ChevronRight, FileText, Info, MapPin, X } from 'lucide-react-native';
import { galleryImages, topoImages } from './rockAssets';

// The export contains PHP-style path arrays; these values are data, never evaluated as code.
function parsePaths(raw) {
  if (!raw) return [];
  return raw.split(/\]\s*,\s*\[/).map((part) => {
    const d = part.match(/'d'\s*=>\s*'([^']+)'/)?.[1];
    const color = part.match(/'color'\s*=>\s*'([^']+)'/)?.[1] || '#c2410c';
    return d ? { d, color, dot: /'dot'\s*=>\s*true/.test(part), dashed: /'dashed'\s*=>\s*true/.test(part) } : null;
  }).filter(Boolean);
}

function cleanText(value) {
  return (value || '').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<\/(div|p|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
}

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return <View style={styles.section}>
    <Pressable style={styles.sectionHeader} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
      <Text style={styles.sectionTitle}>{title}</Text>{open ? <ChevronDown size={18} color="#000" /> : <ChevronRight size={18} color="#000" />}
    </Pressable>
    {open && <View style={styles.sectionBody}>{children}</View>}
  </View>;
}

const gradeColors = { 3: '#059669', 4: '#16a34a', 5: '#65a30d', 6: '#d97706', 7: '#ea580c', 8: '#c2410c', 9: '#dc2626', 10: '#e11d48', 11: '#4338ca', project: '#334155' };

function GradeChart({ distribution, routeCount }) {
  const segments = (distribution || []).filter(({ count }) => count > 0);
  if (!segments.length) return null;
  const maximum = Math.max(...segments.map(({ count }) => count));
  const ceiling = maximum <= 10 ? maximum : maximum <= 20 ? Math.ceil(maximum / 5) * 5 : maximum <= 50 ? Math.ceil(maximum / 10) * 10 : Math.ceil(maximum / 50) * 50;
  const summary = segments.map(({ bucket, count }) => `${bucket === 'project' ? 'Projekte' : `Grad ${bucket}`}: ${count}`).join('; ');
  return <View style={styles.chart} accessible accessibilityLabel={`${routeCount} Touren. Routen je Gradstufe. ${summary}`} testID="grade-chart">
    <Text style={styles.chartTotal}>{routeCount} Touren</Text>
    <View style={styles.chartLegend}><Text style={styles.chartHint}>↑ Anzahl</Text><Text style={styles.chartHint}>Grad (UIAA) →</Text></View>
    <View style={styles.chartPlot}>
      <View style={styles.chartAxis}><Text style={styles.axisText}>{ceiling}</Text><Text style={styles.axisText}>0</Text></View>
      <View style={styles.chartColumns}>{segments.map(({ bucket, count }) => <View key={bucket} style={styles.chartColumn}>
        <View style={styles.barSpace}><View style={[styles.barFill, { height: `${count / ceiling * 100}%`, backgroundColor: gradeColors[bucket] }]}><Text style={styles.barCount}>{count}</Text></View></View>
        <Text style={styles.barLabel}>{bucket === 'project' ? 'Proj.' : bucket}</Text>
      </View>)}</View>
    </View>
  </View>;
}

function InfoRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null;
  return <View style={styles.infoRow}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>;
}

function ExternalLink({ url, label }) {
  const [error, setError] = useState(false);
  return <View><Pressable onPress={() => Linking.openURL(url).catch(() => setError(true))} accessibilityRole="link"><Text style={styles.link}>{label} ↗</Text></Pressable>{error && <Text style={styles.paragraph}>Der Link konnte nicht geöffnet werden.</Text>}</View>;
}

function Topo({ topo, routes, selectedRoute, onSelectRoute }) {
  const image = topoImages[topo.image];
  const paths = parsePaths(topo.path_collection);
  if (!image) return <Text style={styles.muted}>Für diesen Sektor ist kein Topo-Bild vorhanden.</Text>;
  const pathsMatch = paths.length === routes.length;
  return <><View style={styles.topoContainer}>
    <Image source={image} resizeMode="stretch" style={styles.topoImage} accessibilityLabel={`Topo ${topo.name}`} />
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1024 820" preserveAspectRatio="none">
      <Defs><Marker id="routeEnd" markerWidth="10" markerHeight="10" refX="5" refY="5" markerUnits="strokeWidth"><Circle cx="5" cy="5" r="3" fill="white" /></Marker></Defs>
      {paths.map((path, index) => {
        const route = pathsMatch ? routes[index] : null;
        const start = path.d.match(/^\s*[mM]\s*([\d.]+)[,\s]+([\d.]+)/);
        if (!start) return null;
        const x = Number(start[1]), y = Number(start[2]);
        const active = selectedRoute === route?.id;
        return <G key={`${index}-${path.d.slice(0, 20)}`} onPress={() => route && onSelectRoute(route.id)}>
          <Path d={path.d} fill="none" stroke={active ? '#ffffff' : '#0f172a'} strokeWidth={active ? 9 : 5.5} opacity={0.9} />
          <Path d={path.d} fill="none" stroke={path.color} strokeWidth={active ? 5 : 3} strokeDasharray={path.dashed ? '10 7' : undefined} markerEnd={path.dot ? 'url(#routeEnd)' : undefined} />
          <Path d={path.d} fill="none" stroke="transparent" strokeWidth={24} />
          {pathsMatch && <><Rect x={x - 20} y={y - 21} width="40" height="20" fill={path.color} stroke="#000" strokeWidth="1.5" />
          <Rect x={x - 20} y={y - 1} width="40" height="20" fill="#fff" stroke="#000" strokeWidth="1.5" />
          <SvgText x={x} y={y - 7} fill="#fff" fontSize="16" textAnchor="middle">{index + 1}</SvgText>
          <SvgText x={x} y={y + 14} fill="#000" fontSize="15" textAnchor="middle">{route?.grade || ''}</SvgText></>}
        </G>;
      })}
    </Svg>
  </View>{!pathsMatch && <Text style={styles.warning}>Die Anzahl der Wege und Routen stimmt in diesem Topo nicht überein. Die Zuordnung ist daher nicht verfügbar.</Text>}</>;
}

export default function RockDetail({ rockId, distribution, onBack }) {
  const db = useSQLiteContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [sector, setSector] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [bottomPanel, setBottomPanel] = useState(null);
  const [photo, setPhoto] = useState(null);
  const topoScrollRef = useRef(null);
  const tabsScrollRef = useRef(null);
  const tabLayouts = useRef({});
  const tabsWidth = useRef(0);

  function selectTopo(id) {
    setSector(id);
    setSelectedRoute(null);
    // The content viewport can be deep in the previous sector's route list.
    topoScrollRef.current?.scrollTo({ y: 0, animated: true });
    const layout = tabLayouts.current[id];
    if (layout) {
      tabsScrollRef.current?.scrollTo({ x: Math.max(0, layout.x - (tabsWidth.current - layout.width) / 2), animated: true });
    }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const rock = await db.getFirstAsync('SELECT * FROM rock WHERE id = ?', [rockId]);
        if (!rock) throw new Error('Fels nicht gefunden');
        const [translation, topos, routes, photos, videos] = await Promise.all([
          db.getFirstAsync("SELECT * FROM rock_translation WHERE rock_id = ? AND locale = 'de'", [rockId]),
          db.getAllAsync('SELECT * FROM topo WHERE rocks_id = ? ORDER BY number, id', [rockId]),
          db.getAllAsync('SELECT * FROM routes WHERE rock_id = ? ORDER BY topo_id, nr, id', [rockId]),
          db.getAllAsync("SELECT * FROM photos WHERE status = 'approved' AND (belongs_to_rock_id = ? OR belongs_to_route_id IN (SELECT id FROM routes WHERE rock_id = ?)) ORDER BY id", [rockId, rockId]),
          db.getAllAsync('SELECT * FROM videos WHERE video_rocks_id = ? OR video_routes_id IN (SELECT id FROM routes WHERE rock_id = ?) ORDER BY id', [rockId, rockId]),
        ]);
        if (active) { setData({ rock, translation, topos, routes, photos, videos }); setSector(topos[0]?.id ?? null); }
      } catch (e) { if (active) setError(e.message); }
    }
    load();
    return () => { active = false; };
  }, [db, rockId]);

  if (error) return <View style={styles.screen}><Pressable onPress={onBack}><Text style={styles.link}>‹ Alle Felsen</Text></Pressable><Text style={styles.paragraph}>Daten konnten nicht geladen werden: {error}</Text></View>;
  if (!data) return <View style={styles.screen}><ActivityIndicator color="#000" /></View>;
  const { rock, translation, topos, routes, photos, videos } = data;
  const topo = topos.find((item) => item.id === sector);
  const sectorRoutes = topo ? routes.filter((route) => route.topo_id === topo.number) : routes;
  const route = sectorRoutes.find((item) => item.id === selectedRoute);
  const boolText = (value, yes, no) => value === 1 ? yes : value === 0 ? no : 'Keine Angabe';
  return <View style={styles.container}>
    <View style={styles.header}>
      <View style={styles.headingRow}><Pressable onPress={onBack} accessibilityRole="button"><Text style={styles.back}>‹ Alle Felsen</Text></Pressable>
        <Pressable testID="rock-information" onPress={() => setInfoOpen(true)} style={styles.iconButton} accessibilityRole="button" accessibilityLabel={`Informationen zu ${rock.name}`}><Info color="#000" size={21} /></Pressable></View>
      <Text style={styles.title}>{rock.name}</Text>
      {rock.banned ? <Text style={styles.warning}>Sperrung hinterlegt. Bitte aktuelle Informationen vor Ort prüfen.</Text> : null}
    </View>
    {topos.length > 1 && <ScrollView ref={tabsScrollRef} horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs} onLayout={(event) => { tabsWidth.current = event.nativeEvent.layout.width; }}>
      {topos.map((item) => <Pressable key={item.id} testID={`topo-tab-${item.id}`} onLayout={(event) => { tabLayouts.current[item.id] = event.nativeEvent.layout; }} onPress={() => selectTopo(item.id)} style={[styles.tab, sector === item.id && styles.tabSelected]} accessibilityRole="tab" accessibilityState={{ selected: sector === item.id }}><Text style={styles.tabText}>{item.name}</Text></Pressable>)}
    </ScrollView>}
    <ScrollView ref={topoScrollRef} testID="topo-content" style={styles.body} contentContainerStyle={styles.bodyContent}>
      {topo ? <><Topo topo={topo} routes={sectorRoutes} selectedRoute={selectedRoute} onSelectRoute={setSelectedRoute} /></> : <Text style={styles.muted}>Kein Topo verfügbar.</Text>}
      {route && <View style={styles.selection}><Text style={styles.selectedTitle}>{route.name} · {route.grade || 'Projekt'}</Text>{route.first_ascent ? <Text style={styles.paragraph}>Erstbegehung: {route.first_ascent}{route.year_first_ascent ? ` (${route.year_first_ascent})` : ''}</Text> : null}</View>}
      {sectorRoutes.map((item, index) => <Pressable key={item.id} style={[styles.routeRow, selectedRoute === item.id && styles.routeSelected]} onPress={() => setSelectedRoute(selectedRoute === item.id ? null : item.id)} accessibilityRole="button" accessibilityLabel={`${index + 1}, ${item.name}, ${item.grade || 'Projekt'}`}>
        <Text style={styles.routeNumber}>{index + 1}</Text><View style={styles.routeNameBox}><Text style={styles.routeName}>{item.name}</Text>{item.first_ascent ? <Text style={styles.routeDetail}>{item.first_ascent}{item.year_first_ascent ? ` (${item.year_first_ascent})` : ''}</Text> : null}{item.protection === 2 || item.protection === 3 || item.rock_quality === 1 ? <Text style={styles.routeDetail}>{[item.protection === 2 ? 'Schlecht abgesichert' : item.protection === 3 ? 'Gefährlich abgesichert' : '', item.rock_quality === 1 ? 'Felsqualität: Vorsicht Steine' : ''].filter(Boolean).join(' · ')}</Text> : null}</View><Text style={styles.routeGrade}>{item.grade || '–'}</Text>
      </Pressable>)}
      {sectorRoutes.length === 0 && <Text style={styles.muted}>Keine Routen in diesem Sektor.</Text>}
    </ScrollView>
    <View style={styles.rockBottomBar}>
      <Pressable testID="rock-general" style={styles.descriptionButton} onPress={() => setBottomPanel('general')} accessibilityRole="button" accessibilityLabel="Allgemein öffnen">
        <Info size={21} color="#000" /><Text style={styles.descriptionButtonText}>Allgemein</Text>
      </Pressable>
      <Pressable testID="rock-description" style={styles.descriptionButton} onPress={() => setBottomPanel('description')} accessibilityRole="button" accessibilityLabel="Beschreibung öffnen">
        <FileText size={21} color="#000" /><Text style={styles.descriptionButtonText}>Beschreibung</Text>
      </Pressable>
      <Pressable testID="rock-access" style={styles.descriptionButton} onPress={() => setBottomPanel('access')} accessibilityRole="button" accessibilityLabel="Anfahrt und Zustieg öffnen">
        <MapPin size={21} color="#000" /><Text style={styles.descriptionButtonText}>Anfahrt & Zustieg</Text>
      </Pressable>
    </View>
    <Modal visible={bottomPanel !== null} transparent animationType="slide" onRequestClose={() => setBottomPanel(null)}>
      <View style={styles.descriptionOverlay}>
        <Pressable style={styles.descriptionScrim} onPress={() => setBottomPanel(null)} accessibilityRole="button" accessibilityLabel="Fenster schließen" />
        <View style={styles.descriptionSheet} accessibilityViewIsModal>
          <View style={styles.drawerHeader}><Text style={styles.drawerTitle}>{bottomPanel === 'general' ? 'Allgemein' : bottomPanel === 'access' ? 'Anfahrt & Zustieg' : 'Beschreibung'}</Text><Pressable testID="close-description" onPress={() => setBottomPanel(null)} accessibilityRole="button" accessibilityLabel="Schließen" style={styles.iconButton}><X size={21} color="#000" /></Pressable></View>
          <ScrollView contentContainerStyle={styles.descriptionContent}>{bottomPanel === 'general' ? <>
            <GradeChart distribution={distribution} routeCount={routes.length} />
            <InfoRow label="Routen" value={String(routes.length)} /><InfoRow label="Höhe" value={rock.height != null ? `${rock.height} m` : null} /><InfoRow label="Ausrichtung" value={rock.orientation} />
            <InfoRow label="Sonne" value={boolText(rock.sunny, 'sonnig', 'keine Sonne')} /><InfoRow label="Kindereignung" value={boolText(rock.child_friendly, 'gut geeignet', 'nicht gut geeignet')} /><InfoRow label="Regenschutz" value={boolText(rock.rain, 'regensicher', 'nicht regensicher')} />
            <InfoRow label="Jahreszeit" value={rock.season} /><InfoRow label="Zone" value={rock.zone != null ? String(rock.zone) : null} /><InfoRow label="GPS" value={rock.lat != null && rock.lng != null ? `${rock.lat}, ${rock.lng}` : null} />
            {rock.lat != null && rock.lng != null && <ExternalLink url={`https://www.openstreetmap.org/?mlat=${rock.lat}&mlon=${rock.lng}#map=16/${rock.lat}/${rock.lng}`} label="Karte öffnen" />}
          </> : <Text style={styles.paragraph}>{bottomPanel === 'access' ? (cleanText(translation?.access) || 'Keine Informationen zu Anfahrt und Zustieg verfügbar.') : (cleanText(translation?.description) || 'Keine Beschreibung verfügbar.')}</Text>}</ScrollView>
        </View>
      </View>
    </Modal>
    <Modal visible={infoOpen} transparent animationType="slide" onRequestClose={() => photo ? setPhoto(null) : setInfoOpen(false)}>
      <View style={styles.overlay}><Pressable style={styles.scrim} onPress={() => setInfoOpen(false)} accessibilityLabel="Informationen schließen" accessibilityRole="button" />
        <View style={styles.drawer} accessibilityViewIsModal>
          <View style={styles.drawerHeader}><Text style={styles.drawerTitle}>{rock.name}</Text><Pressable onPress={() => setInfoOpen(false)} accessibilityRole="button" accessibilityLabel="Schließen" style={styles.iconButton}><X size={21} color="#000" /></Pressable></View>
          <ScrollView>
          {cleanText(translation?.nature) ? <Accordion title="Kletterregelung & Naturschutz"><Text style={styles.paragraph}>{cleanText(translation.nature)}</Text></Accordion> : null}
          {cleanText(translation?.flowers) ? <Accordion title="Pflanzen"><Text style={styles.paragraph}>{cleanText(translation.flowers)}</Text></Accordion> : null}
          {photos.length > 0 && <Accordion title={`Bilder (${photos.length})`}><View style={styles.gallery}>{photos.map((item) => galleryImages[item.id] ? <Pressable key={item.id} style={styles.galleryItem} onPress={() => setPhoto(item)} accessibilityRole="button" accessibilityLabel={item.description || 'Bild öffnen'}><Image source={galleryImages[item.id]} style={styles.galleryImage} /></Pressable> : null)}</View></Accordion>}
          {videos.length > 0 && <Accordion title="Videos">{videos.filter((item) => item.video_link).map((item) => <ExternalLink key={item.id} url={item.video_link} label="Video öffnen" />)}</Accordion>}
          </ScrollView>
        </View>
      </View>
      {photo && <View style={styles.photoOverlay}><Pressable onPress={() => setPhoto(null)} style={styles.photoClose} accessibilityRole="button" accessibilityLabel="Bild schließen"><X size={24} color="#fff" /></Pressable>
        <Image source={galleryImages[photo.id]} style={styles.photoFull} resizeMode="contain" /><Text style={styles.photoCaption}>{photo.description || ''}{photo.photgrapher ? `\nFoto: ${photo.photgrapher}` : ''}</Text>
      </View>}
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' }, screen: { flex: 1, padding: 22 }, header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 }, headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, back: { color: '#000', fontSize: 15, fontWeight: '600' }, title: { color: '#000', fontSize: 29, fontWeight: '700', marginTop: 8 }, iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 9 }, warning: { color: '#000', backgroundColor: '#fff0e8', padding: 10, marginTop: 8 },
  tabsScroll: { flexGrow: 0, borderBottomWidth: 1, borderColor: '#e5e7eb' }, tabs: { paddingHorizontal: 12 }, tab: { paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 2, borderColor: 'transparent' }, tabSelected: { borderColor: '#000' }, tabText: { color: '#000', fontSize: 13 }, body: { flex: 1 }, bodyContent: { paddingHorizontal: 12, paddingBottom: 24 }, sectorTitle: { color: '#000', fontSize: 17, fontWeight: '600', marginVertical: 12 }, topoContainer: { width: '100%', aspectRatio: 1024 / 820, backgroundColor: '#f1f1f1', overflow: 'hidden' }, topoImage: { width: '100%', height: '100%' }, muted: { color: '#000', paddingVertical: 14 }, selection: { padding: 12, backgroundColor: '#eef3ef', marginTop: 8 }, selectedTitle: { color: '#000', fontWeight: '700' }, routeRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: 1, borderColor: '#e5e7eb' }, routeSelected: { backgroundColor: '#eaf2eb' }, routeNumber: { width: 25, color: '#000' }, routeNameBox: { flex: 1 }, routeName: { color: '#000', fontSize: 15, fontWeight: '500' }, routeDetail: { color: '#000', fontSize: 12, marginTop: 2 }, routeGrade: { color: '#000', fontWeight: '700' },
  chart: { marginTop: 4, marginBottom: 16 },
  chartTotal: { color: '#000', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  chartLegend: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  chartHint: { color: '#000', fontSize: 10 },
  chartPlot: { flexDirection: 'row', height: 128 },
  chartAxis: { justifyContent: 'space-between', alignItems: 'flex-end', width: 22, paddingRight: 5, paddingBottom: 18 },
  axisText: { color: '#000', fontSize: 10 },
  chartColumns: { flex: 1, flexDirection: 'row', borderLeftWidth: StyleSheet.hairlineWidth, borderColor: '#b7b7b7' },
  chartColumn: { flex: 1, alignItems: 'center' },
  barSpace: { height: 108, width: '100%', justifyContent: 'flex-end', alignItems: 'center', paddingTop: 14 },
  barFill: { width: '65%', maxWidth: 32, minHeight: 2, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  barCount: { position: 'absolute', top: -15, alignSelf: 'center', color: '#000', fontSize: 10 },
  barLabel: { color: '#000', fontSize: 10, paddingTop: 3 },
  rockBottomBar: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#e1e5e1', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 6 },
  descriptionButton: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  descriptionButtonText: { color: '#000', fontSize: 11, fontWeight: '700' },
  descriptionOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  descriptionScrim: { flex: 1 },
  descriptionSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '75%', paddingTop: 16, paddingBottom: 24 },
  descriptionContent: { paddingHorizontal: 16, paddingBottom: 16 },
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.35)' }, scrim: { flex: 1 }, drawer: { width: '88%', maxWidth: 420, backgroundColor: '#fff', paddingTop: 45 }, drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10 }, drawerTitle: { color: '#000', fontSize: 20, fontWeight: '700', flex: 1 }, section: { borderTopWidth: 1, borderColor: '#e5e7eb' }, sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 }, sectionTitle: { color: '#000', fontSize: 15, fontWeight: '700' }, sectionBody: { paddingHorizontal: 16, paddingBottom: 16 }, infoRow: { flexDirection: 'row', paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ddd' }, infoLabel: { color: '#000', flex: 1 }, infoValue: { color: '#000', flex: 1 }, paragraph: { color: '#000', fontSize: 14, lineHeight: 21 }, link: { color: '#000', textDecorationLine: 'underline', paddingVertical: 8 }, gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 }, galleryItem: { width: '31%', aspectRatio: 1 }, galleryImage: { width: '100%', height: '100%' }, photoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: '#000', justifyContent: 'center' }, photoClose: { position: 'absolute', top: 50, right: 20, zIndex: 2, padding: 10 }, photoFull: { width: '100%', height: '75%' }, photoCaption: { color: '#fff', paddingHorizontal: 20, textAlign: 'center' },
});
