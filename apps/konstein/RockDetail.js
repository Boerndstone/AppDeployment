import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, G, Marker, Path, Rect, Circle, Text as SvgText } from 'react-native-svg';
import { useSQLiteContext } from 'expo-sqlite';
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Flower2, Image as ImageIcon, Info, Leaf, MapPin, Skull, Star, Trash, TriangleAlert, TvMinimalPlay, X } from 'lucide-react-native';
import { galleryImages, topoImages } from './rockAssets';
import routeComments from './routeComments.json';
import { getRockDetails } from './database/queries';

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
  return (value || '').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<hr\b[^>]*>/gi, '\n\n').replace(/<\/(div|p|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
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

function PhotoViewer({ photos, initialPhotoId, onClose }) {
  const { width } = useWindowDimensions();
  const listRef = useRef(null);
  const firstIndex = Math.max(0, photos.findIndex((item) => item.id === initialPhotoId));
  const [index, setIndex] = useState(firstIndex);
  const photo = photos[index];
  const previousWidth = useRef(width);

  useEffect(() => {
    if (previousWidth.current !== width) {
      previousWidth.current = width;
      listRef.current?.scrollToOffset({ offset: index * width, animated: false });
    }
  }, [width, index]);

  function goTo(nextIndex) {
    if (nextIndex < 0 || nextIndex >= photos.length) return;
    setIndex(nextIndex);
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  }

  return <View style={styles.photoOverlay} accessibilityViewIsModal>
    <View style={styles.photoHeader}>
      <Text style={styles.photoCounter} accessibilityLabel={`Bild ${index + 1} von ${photos.length}`}>{index + 1} / {photos.length}</Text>
      <Pressable testID="gallery-close" onPress={onClose} style={styles.photoHeaderButton} accessibilityRole="button" accessibilityLabel="Bild schließen"><X size={24} color="#fff" /></Pressable>
    </View>
    <FlatList ref={listRef} data={photos} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
      initialScrollIndex={firstIndex} getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
      keyExtractor={(item) => String(item.id)} style={styles.photoPager}
      onMomentumScrollEnd={(event) => setIndex(Math.max(0, Math.min(photos.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))))}
      renderItem={({ item }) => <View style={[styles.photoPage, { width }]}><Image source={galleryImages[item.id]} style={styles.photoImage} resizeMode="contain" accessibilityLabel={cleanText(item.description) || 'Felsbild'} /></View>} />
    <View style={styles.photoFooter}>
      <Pressable testID="gallery-previous" onPress={() => goTo(index - 1)} disabled={index === 0} style={[styles.photoArrow, index === 0 && styles.photoArrowDisabled]} accessibilityRole="button" accessibilityLabel="Vorheriges Bild" accessibilityState={{ disabled: index === 0 }}><ChevronLeft size={24} color="#fff" /></Pressable>
      <View style={styles.photoCaptionArea}><Text style={styles.photoCaption}>{cleanText(photo?.description) || ' '}</Text>{photo?.photgrapher ? <Text style={styles.photoCredit}>Foto: {photo.photgrapher}</Text> : null}</View>
      <Pressable testID="gallery-next" onPress={() => goTo(index + 1)} disabled={index === photos.length - 1} style={[styles.photoArrow, index === photos.length - 1 && styles.photoArrowDisabled]} accessibilityRole="button" accessibilityLabel="Nächstes Bild" accessibilityState={{ disabled: index === photos.length - 1 }}><ChevronRight size={24} color="#fff" /></Pressable>
    </View>
  </View>;
}

function Topo({ topo, routes, selectedRoute, onSelectRoute }) {
  const image = topoImages[topo.image];
  const paths = parsePaths(topo.path_collection);
  const [tooltip, setTooltip] = useState(null);
  const [topoSize, setTopoSize] = useState({ width: 0, height: 0 });
  const [tooltipHeight, setTooltipHeight] = useState(0);

  useEffect(() => {
    if (tooltip && selectedRoute !== tooltip.route.id) setTooltip(null);
  }, [selectedRoute, tooltip]);

  if (!image) return <Text style={styles.muted}>Für diesen Sektor ist kein Topo-Bild vorhanden.</Text>;
  const pathsMatch = paths.length === routes.length;
  const tooltipWidth = Math.min(260, Math.max(0, topoSize.width - 16));
  const badgeX = tooltip ? tooltip.x / 1024 * topoSize.width : 0;
  const badgeY = tooltip ? tooltip.y / 820 * topoSize.height : 0;
  const tooltipLeft = Math.max(8, Math.min(badgeX - tooltipWidth / 2, topoSize.width - tooltipWidth - 8));
  const measuredHeight = tooltipHeight || 70;
  const tooltipTop = badgeY > measuredHeight + 12
    ? badgeY - measuredHeight - 8
    : Math.min(badgeY + 20, Math.max(8, topoSize.height - measuredHeight - 8));

  function selectPath(route, x, y) {
    if (!route) return;
    if (tooltip?.route.id === route.id) {
      setTooltip(null);
      onSelectRoute(null);
    } else {
      setTooltipHeight(0);
      setTooltip({ route, x, y });
      onSelectRoute(route.id);
    }
  }

  return <><View style={styles.topoContainer} onLayout={(event) => setTopoSize(event.nativeEvent.layout)}>
    <Image source={image} resizeMode="stretch" style={styles.topoImage} accessibilityLabel={`Topo ${topo.name}`} />
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1024 820" preserveAspectRatio="none">
      <Rect x="0" y="0" width="1024" height="820" fill="transparent" onPress={() => { setTooltip(null); onSelectRoute(null); }} />
      <Defs><Marker id="routeEnd" markerWidth="10" markerHeight="10" refX="5" refY="5" markerUnits="strokeWidth"><Circle cx="5" cy="5" r="3" fill="white" /></Marker></Defs>
      {paths.map((path, index) => {
        const route = pathsMatch ? routes[index] : null;
        const start = path.d.match(/^\s*[mM]\s*([\d.]+)[,\s]+([\d.]+)/);
        if (!start) return null;
        const x = Number(start[1]), y = Number(start[2]);
        const active = selectedRoute === route?.id;
        return <G key={`${index}-${path.d.slice(0, 20)}`} testID={route ? `topo-route-${route.id}` : undefined} onPress={() => selectPath(route, x, y)} accessibilityRole="button" accessibilityLabel={route ? `Informationen zu ${route.name.trim()} auf dem Topo` : undefined}>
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
    {tooltip && topoSize.width > 0 && <View pointerEvents="none" testID="topo-tooltip" accessibilityLiveRegion="polite" style={[styles.topoTooltip, { width: tooltipWidth, left: tooltipLeft, top: tooltipTop }]} onLayout={(event) => setTooltipHeight(event.nativeEvent.layout.height)}>
      <Text style={styles.topoTooltipTitle}>{tooltip.route.name.trim()}{tooltip.route.grade ? ` (${tooltip.route.grade})` : ''}</Text>
      {(tooltip.route.first_ascent?.trim() || tooltip.route.year_first_ascent) ? <Text style={styles.topoTooltipAscent}>Erstbegehung: {[tooltip.route.first_ascent?.trim(), tooltip.route.year_first_ascent || null].filter(Boolean).join(' · ')}</Text> : null}
    </View>}
  </View>{!pathsMatch && <Text style={styles.warning}>Die Anzahl der Wege und Routen stimmt in diesem Topo nicht überein. Die Zuordnung ist daher nicht verfügbar.</Text>}</>;
}

export default function RockDetail({ rockId, distribution, onBack }) {
  const db = useSQLiteContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [sector, setSector] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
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
        const result = await getRockDetails(db, rockId);
        if (active) { setData(result); setSector(result.topos[0]?.id ?? null); }
      } catch (e) { if (active) setError(e.message); }
    }
    load();
    return () => { active = false; };
  }, [db, rockId]);

  if (error) return <View style={styles.screen}><Pressable onPress={onBack} style={styles.backButton} hitSlop={4} accessibilityRole="button" accessibilityLabel="Zurück zu allen Felsen"><ArrowLeft size={18} color="#000" /></Pressable><Text style={styles.paragraph}>Daten konnten nicht geladen werden: {error}</Text></View>;
  if (!data) return <View style={styles.screen}><ActivityIndicator color="#000" /></View>;
  const { rock, translation, topos, routes, photos, videos } = data;
  const galleryPhotos = photos.filter((item) => galleryImages[item.id]);
  const topo = topos.find((item) => item.id === sector);
  const sectorRoutes = topo ? routes.filter((route) => route.topo_id === topo.number) : routes;
  const boolText = (value, yes, no) => value === 1 ? yes : value === 0 ? no : 'Keine Angabe';
  const openRouteVideo = (url) => Linking.openURL(url).catch(() => Alert.alert('Video konnte nicht geöffnet werden', 'Bitte überprüfe deine Verbindung und versuche es erneut.'));
  return <View style={styles.container}>
    <View style={styles.header}>
      <View style={styles.headingRow}>
        <Pressable testID="rock-back" onPress={onBack} style={styles.backButton} hitSlop={4} accessibilityRole="button" accessibilityLabel="Zurück zu allen Felsen"><ArrowLeft size={18} color="#000" /></Pressable>
        <Text style={styles.title}>{rock.name}</Text>
      </View>
      {rock.banned ? <Text style={styles.warning}>Sperrung hinterlegt. Bitte aktuelle Informationen vor Ort prüfen.</Text> : null}
    </View>
    {topos.length > 1 && <ScrollView ref={tabsScrollRef} horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs} onLayout={(event) => { tabsWidth.current = event.nativeEvent.layout.width; }}>
      {topos.map((item) => <Pressable key={item.id} testID={`topo-tab-${item.id}`} onLayout={(event) => { tabLayouts.current[item.id] = event.nativeEvent.layout; }} onPress={() => selectTopo(item.id)} style={[styles.tab, sector === item.id && styles.tabSelected]} accessibilityRole="tab" accessibilityState={{ selected: sector === item.id }}><Text style={styles.tabText}>{item.name}</Text></Pressable>)}
    </ScrollView>}
    <ScrollView ref={topoScrollRef} testID="topo-content" style={styles.body} contentContainerStyle={styles.bodyContent}>
      {topo ? <><Topo key={topo.id} topo={topo} routes={sectorRoutes} selectedRoute={selectedRoute} onSelectRoute={setSelectedRoute} /></> : <Text style={styles.muted}>Kein Topo verfügbar.</Text>}
      {sectorRoutes.map((item, index) => {
        const comments = routeComments[item.id] || [];
        const routeVideos = videos.filter((video) => video.video_routes_id === item.id && typeof video.video_link === 'string' && /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i.test(video.video_link));
        const hasDetails = Boolean(item.first_ascent?.trim() || item.year_first_ascent || comments.length);
        const label = `${index + 1}, ${item.name}, ${item.grade || 'Projekt'}${item.rating > 0 ? `, ${item.rating} ${item.rating === 1 ? 'Stern' : 'Sterne'}` : item.rating === -1 ? ', Sch...tour' : ''}${item.protection === 2 ? ', schlecht abgesichert' : item.protection === 3 ? ', gefährlich abgesichert' : ''}${item.rock_quality === 1 ? ', Felsqualität nicht ideal, Vorsicht Steine' : ''}${routeVideos.length ? ', YouTube-Video verfügbar' : ''}`;
        return <View key={item.id} style={styles.routeItem}>
          <View style={[styles.routeRow, selectedRoute === item.id && styles.routeSelected]}>
          <Pressable testID={`route-${item.id}`} style={styles.routeMain} onPress={() => setSelectedRoute(selectedRoute === item.id ? null : item.id)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: selectedRoute === item.id }} accessibilityActions={routeVideos.map((video, videoIndex) => ({ name: `video-${video.id}`, label: routeVideos.length === 1 ? 'YouTube-Video öffnen' : `YouTube-Video ${videoIndex + 1} öffnen` }))} onAccessibilityAction={(event) => { const video = routeVideos.find((entry) => `video-${entry.id}` === event.nativeEvent.actionName); if (video) openRouteVideo(video.video_link); }}>
            <Text style={styles.routeNumber}>{index + 1}</Text>
            <View style={styles.routeNameBox}>
              <View style={styles.routeTitleRow}>
                <Text style={styles.routeName}>{item.name}</Text>
                {item.rating > 0 && <View style={styles.routeStars}>{Array.from({ length: Math.min(3, item.rating) }, (_, starIndex) => <Star key={starIndex} size={16} color="#a16207" />)}</View>}
                {item.rating === -1 && <Trash size={16} color="#000" />}
                {item.protection === 2 && <TriangleAlert size={16} color="#b91c1c" />}
                {item.protection === 3 && <Skull size={16} color="#000" />}
                {routeVideos.map((video, videoIndex) => <Pressable key={video.id} testID={`route-video-${video.id}`} onPress={(event) => { event?.stopPropagation?.(); openRouteVideo(video.video_link); }} hitSlop={8} accessibilityRole="link" accessibilityLabel={`YouTube-Video ${routeVideos.length > 1 ? `${videoIndex + 1} ` : ''}zu ${item.name.trim()} öffnen`}><TvMinimalPlay size={18} color="#000" /></Pressable>)}
                <Text style={styles.routeGrade}>{item.grade || '–'}</Text>
              </View>
              {item.rock_quality === 1 ? <Text style={styles.routeDetail}>Felsqualität: Vorsicht Steine</Text> : null}
            </View>
          </Pressable>
          {hasDetails && <Pressable testID={`route-info-${item.id}`} style={styles.routeInfoButton} onPress={() => setRouteInfo(item)} accessibilityRole="button" accessibilityLabel={`Informationen zu ${item.name.trim()} öffnen`}><Info size={20} color="#000" /></Pressable>}
          </View>
        </View>;
      })}
      {sectorRoutes.length === 0 && <Text style={styles.muted}>Keine Routen in diesem Sektor.</Text>}
    </ScrollView>
    <Modal visible={routeInfo !== null} transparent animationType="fade" onRequestClose={() => setRouteInfo(null)}>
      <View style={styles.routeModalOverlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setRouteInfo(null)} accessibilityRole="button" accessibilityLabel="Fenster schließen" />
        <View style={styles.routeModal} accessibilityViewIsModal>
          <View style={styles.routeModalHeader}>
            <View style={styles.routeModalHeading}>
              <Text style={styles.routeModalTitle} accessibilityRole="header">{routeInfo?.name?.trim()}{routeInfo?.grade ? ` (${routeInfo.grade})` : ''}</Text>
              {(routeInfo?.first_ascent?.trim() || routeInfo?.year_first_ascent) ? <Text style={styles.routeModalAscent}>Erstbegehung: {[routeInfo?.first_ascent?.trim(), routeInfo?.year_first_ascent || null].filter(Boolean).join(' · ')}</Text> : null}
            </View>
            <Pressable testID="close-route-info" onPress={() => setRouteInfo(null)} style={styles.routeModalClose} accessibilityRole="button" accessibilityLabel="Informationen schließen"><X size={21} color="#000" /></Pressable>
          </View>
          {(routeComments[routeInfo?.id] || []).length > 0 && <ScrollView style={styles.routeModalScroll} contentContainerStyle={styles.routeModalContent}>
            {(routeComments[routeInfo?.id] || []).map((comment, index) => <View key={index} style={index > 0 ? styles.commentDivider : undefined}><Text style={styles.paragraph}>{comment.text}</Text></View>)}
          </ScrollView>}
        </View>
      </View>
    </Modal>
    <View style={styles.rockBottomBar}>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.rockBottomContent}>
      <Pressable testID="rock-general" style={styles.descriptionButton} onPress={() => setBottomPanel('general')} accessibilityRole="button" accessibilityLabel="Allgemein öffnen">
        <Info size={21} color="#000" /><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.descriptionButtonText}>Allgemein</Text>
      </Pressable>
      <Pressable testID="rock-description" style={styles.descriptionButton} onPress={() => setBottomPanel('description')} accessibilityRole="button" accessibilityLabel="Beschreibung öffnen">
        <FileText size={21} color="#000" /><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.descriptionButtonText}>Beschreibung</Text>
      </Pressable>
      <Pressable testID="rock-access" style={styles.descriptionButton} onPress={() => setBottomPanel('access')} accessibilityRole="button" accessibilityLabel="Anfahrt und Zustieg öffnen">
        <MapPin size={21} color="#000" /><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.descriptionButtonText}>Anfahrt & Zustieg</Text>
      </Pressable>
      <Pressable testID="rock-nature" style={styles.descriptionButton} onPress={() => setBottomPanel('nature')} accessibilityRole="button" accessibilityLabel="Naturschutz öffnen">
        <Leaf size={21} color="#000" /><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.descriptionButtonText}>Naturschutz</Text>
      </Pressable>
      {cleanText(translation?.flowers) ? <Pressable testID="rock-flowers" style={styles.descriptionButton} onPress={() => setBottomPanel('flowers')} accessibilityRole="button" accessibilityLabel="Pflanzen öffnen">
        <Flower2 size={21} color="#000" /><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.descriptionButtonText}>Pflanzen</Text>
      </Pressable> : null}
      {galleryPhotos.length > 0 && <Pressable testID="rock-photos" style={styles.descriptionButton} onPress={() => setBottomPanel('photos')} accessibilityRole="button" accessibilityLabel="Bilder öffnen">
        <ImageIcon size={21} color="#000" /><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.descriptionButtonText}>Bilder</Text>
      </Pressable>}
      </ScrollView>
    </View>
    <Modal visible={bottomPanel !== null} transparent animationType="slide" onRequestClose={() => photo ? setPhoto(null) : setBottomPanel(null)}>
      {photo ? <PhotoViewer photos={galleryPhotos} initialPhotoId={photo.id} onClose={() => setPhoto(null)} /> : <View style={styles.descriptionOverlay}>
        <Pressable style={styles.descriptionScrim} onPress={() => setBottomPanel(null)} accessibilityRole="button" accessibilityLabel="Fenster schließen" />
        <View style={styles.descriptionSheet} accessibilityViewIsModal>
          <View style={styles.drawerHeader}><Text style={styles.drawerTitle}>{bottomPanel === 'general' ? 'Allgemein' : bottomPanel === 'access' ? 'Anfahrt & Zustieg' : bottomPanel === 'nature' ? 'Naturschutz' : bottomPanel === 'flowers' ? 'Pflanzen' : bottomPanel === 'photos' ? 'Bilder' : 'Beschreibung'}</Text><Pressable testID="close-description" onPress={() => setBottomPanel(null)} accessibilityRole="button" accessibilityLabel="Schließen" style={styles.iconButton}><X size={21} color="#000" /></Pressable></View>
          <ScrollView contentContainerStyle={styles.descriptionContent}>{bottomPanel === 'general' ? <>
            <GradeChart distribution={distribution} routeCount={routes.length} />
            <InfoRow label="Routen" value={String(routes.length)} /><InfoRow label="Höhe" value={rock.height != null ? `${rock.height} m` : null} /><InfoRow label="Ausrichtung" value={rock.orientation} />
            <InfoRow label="Sonne" value={boolText(rock.sunny, 'sonnig', 'keine Sonne')} /><InfoRow label="Kindereignung" value={boolText(rock.child_friendly, 'gut geeignet', 'nicht gut geeignet')} /><InfoRow label="Regenschutz" value={boolText(rock.rain, 'regensicher', 'nicht regensicher')} />
            <InfoRow label="Jahreszeit" value={rock.season} /><InfoRow label="Zone" value={rock.zone != null ? String(rock.zone) : null} /><InfoRow label="GPS" value={rock.lat != null && rock.lng != null ? `${rock.lat}, ${rock.lng}` : null} />
            {rock.lat != null && rock.lng != null && <ExternalLink url={`https://www.openstreetmap.org/?mlat=${rock.lat}&mlon=${rock.lng}#map=16/${rock.lat}/${rock.lng}`} label="Karte öffnen" />}
          </> : bottomPanel === 'photos' ? <View style={styles.gallery}>{galleryPhotos.map((item) => <Pressable key={item.id} testID={`gallery-photo-${item.id}`} style={styles.galleryItem} onPress={() => setPhoto(item)} accessibilityRole="button" accessibilityLabel={item.description || 'Bild öffnen'}><Image source={galleryImages[item.id]} style={styles.galleryImage} /></Pressable>)}</View> : <Text style={styles.paragraph}>{bottomPanel === 'access' ? (cleanText(translation?.access) || 'Keine Informationen zu Anfahrt und Zustieg verfügbar.') : bottomPanel === 'nature' ? (cleanText(translation?.nature) || 'Keine Informationen zum Naturschutz verfügbar.') : bottomPanel === 'flowers' ? cleanText(translation?.flowers) : (cleanText(translation?.description) || 'Keine Beschreibung verfügbar.')}</Text>}</ScrollView>
        </View>
      </View>}
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' }, screen: { flex: 1, padding: 22 }, header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 }, headingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, backButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 18 }, title: { flex: 1, color: '#000', fontSize: 29, fontWeight: '700' }, iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 9 }, warning: { color: '#000', backgroundColor: '#fff0e8', padding: 10, marginTop: 8 },
  tabsScroll: { flexGrow: 0, borderBottomWidth: 1, borderColor: '#e5e7eb' }, tabs: { paddingHorizontal: 12 }, tab: { paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 2, borderColor: 'transparent' }, tabSelected: { borderColor: '#000' }, tabText: { color: '#000', fontSize: 13 }, body: { flex: 1 }, bodyContent: { paddingHorizontal: 12, paddingBottom: 24 }, sectorTitle: { color: '#000', fontSize: 17, fontWeight: '600', marginVertical: 12 }, topoContainer: { width: '100%', aspectRatio: 1024 / 820, backgroundColor: '#f1f1f1', overflow: 'hidden' }, topoImage: { width: '100%', height: '100%' }, muted: { color: '#000', paddingVertical: 14 }, routeItem: { borderBottomWidth: 1, borderColor: '#e5e7eb' }, routeRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }, routeMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, minHeight: 52 }, routeInfoButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, routeSelected: { backgroundColor: '#f7f9f7' }, routeNumber: { width: 25, color: '#000' }, routeNameBox: { flex: 1 }, routeTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }, routeName: { color: '#000', fontSize: 15, fontWeight: '500' }, routeStars: { flexDirection: 'row', alignItems: 'center', gap: 1 }, routeDetail: { color: '#000', fontSize: 12, marginTop: 2 }, commentDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#cbd2cd', paddingTop: 10, marginTop: 4 }, routeGrade: { color: '#000', fontWeight: '700', marginLeft: 8 },
  topoTooltip: { position: 'absolute', backgroundColor: '#fff', borderWidth: 1, borderColor: '#111', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, elevation: 5, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  topoTooltipTitle: { color: '#000', fontSize: 13, fontWeight: '600' },
  topoTooltipAscent: { color: '#000', fontSize: 12, marginTop: 5, paddingTop: 5, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#cbd2cd' },
  routeModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.4)' },
  routeModal: { width: '100%', maxWidth: 480, maxHeight: '80%', backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' },
  routeModalHeader: { flexDirection: 'row', alignItems: 'flex-start', padding: 18, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#d1d5db' },
  routeModalHeading: { flex: 1, paddingRight: 8 },
  routeModalTitle: { color: '#000', fontSize: 20, fontWeight: '700' },
  routeModalAscent: { color: '#000', fontSize: 14, lineHeight: 21, marginTop: 6 },
  routeModalClose: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  routeModalScroll: { flexGrow: 0 },
  routeModalContent: { padding: 18 },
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
  rockBottomBar: { borderTopWidth: 1, borderColor: '#e1e5e1', backgroundColor: '#fff' },
  rockBottomContent: { flexGrow: 1, paddingHorizontal: 6, paddingVertical: 6 },
  descriptionButton: { flex: 1, minWidth: 84, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  descriptionButtonText: { color: '#000', fontSize: 11, fontWeight: '700' },
  descriptionOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  descriptionScrim: { flex: 1 },
  descriptionSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '75%', paddingTop: 16, paddingBottom: 24 },
  descriptionContent: { paddingHorizontal: 16, paddingBottom: 16 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10 }, drawerTitle: { color: '#000', fontSize: 20, fontWeight: '700', flex: 1 }, infoRow: { flexDirection: 'row', paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ddd' }, infoLabel: { color: '#000', flex: 1 }, infoValue: { color: '#000', flex: 1 }, paragraph: { color: '#000', fontSize: 14, lineHeight: 21 }, link: { color: '#000', textDecorationLine: 'underline', paddingVertical: 8 }, gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 }, galleryItem: { width: '31%', aspectRatio: 1 }, galleryImage: { width: '100%', height: '100%' }, photoOverlay: { flex: 1, backgroundColor: '#000', paddingTop: 44, paddingBottom: 24 },
  photoHeader: { minHeight: 48, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photoCounter: { color: '#fff', fontSize: 14, fontWeight: '600' },
  photoHeaderButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  photoPager: { flex: 1 }, photoPage: { flex: 1, justifyContent: 'center', alignItems: 'center' }, photoImage: { width: '100%', height: '100%' },
  photoFooter: { minHeight: 88, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  photoArrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, photoArrowDisabled: { opacity: 0.3 },
  photoCaptionArea: { flex: 1, alignItems: 'center', paddingHorizontal: 4 }, photoCaption: { color: '#fff', textAlign: 'center', fontSize: 14 }, photoCredit: { color: '#ddd', textAlign: 'center', fontSize: 12, marginTop: 4 },
});
