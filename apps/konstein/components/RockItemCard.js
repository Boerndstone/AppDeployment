import { Mountain } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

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
          {segments.map(({ bucket }, idx) => (
            <View
              key={bucket}
              style={[
                styles.gradeSegment,
                { backgroundColor: gradeColors[bucket] },
                idx > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: 'rgba(255,255,255,0.3)' }
              ]}
            >
              <Text style={styles.gradeText}>{bucket === 'project' ? 'Proj.' : bucket}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

// Metro requires static image references; keys match rock.preview_image in SQLite.
const rockImages = {
  'konstein-aichaer-wand': require('../assets/konstein-aichaer-wand.webp'),
  'konstein-asterix-und-obelix': require('../assets/konstein-asterix-und-obelix.webp'),
  'konstein-backenzahn': require('../assets/konstein-backenzahn.webp'),
  'konstein-bergspinnenturm': require('../assets/konstein-bergspinnenturm.webp'),
  'konstein-braut-und-braeutigam': require('../assets/konstein-braut-und-braeutigam.webp'),
  'konstein-burgstein': require('../assets/konstein-burgstein.webp'),
  'konstein-dohlenfels-rueckseite': require('../assets/konstein-dohlenfels-rueckseite.webp'),
  'konstein-dohlenfels': require('../assets/konstein-dohlenfels.webp'),
  'konstein-dohlenturm': require('../assets/konstein-dohlenturm.webp'),
  'konstein-dohlenwandl': require('../assets/konstein-dohlenwandl.webp'),
  'konstein-dollnsteiner-turm': require('../assets/konstein-dollnsteiner-turm.webp'),
  'konstein-dollnsteiner-wand': require('../assets/konstein-dollnsteiner-wand.webp'),
  'konstein-dornroeschenturm': require('../assets/konstein-dornroeschenturm.webp'),
  'konstein-felsengarten': require('../assets/konstein-felsengarten.webp'),
  'konstein-fensterlwand': require('../assets/konstein-fensterlwand.webp'),
  'konstein-foersterfels': require('../assets/konstein-foersterfels.webp'),
  'konstein-hexenkessel': require('../assets/konstein-hexenkessel.webp'),
  'konstein-hintere-konsteiner-wand': require('../assets/konstein-hintere-konsteiner-wand.webp'),
  'konstein-konsteiner-wand': require('../assets/konstein-konsteiner-wand.webp'),
  'konstein-leinwandl': require('../assets/konstein-leinwandl.webp'),
  'konstein-lochwand': require('../assets/konstein-lochwand.webp'),
  'konstein-lucky-luke': require('../assets/konstein-lucky-luke.webp'),
  'konstein-madonna': require('../assets/konstein-madonna.webp'),
  'konstein-maerchenturm': require('../assets/konstein-maerchenturm.webp'),
  'konstein-merltuerme': require('../assets/konstein-merltuerme.webp'),
  'konstein-muenchner-wand': require('../assets/konstein-muenchner-wand.webp'),
  'konstein-oberlaender-wand': require('../assets/konstein-oberlaender-wand.webp'),
  'konstein-oberlandwand': require('../assets/konstein-oberlandwand.webp'),
  'konstein-oerlaender-turm': require('../assets/konstein-oerlaender-turm.webp'),
  'konstein-pinwandl': require('../assets/konstein-pinwandl.webp'),
  'konstein-vergessene-wand': require('../assets/konstein-vergessene-wand.webp'),
  'konstein-weisse-wand': require('../assets/konstein-weisse-wand.webp'),
  'konstein-zahn': require('../assets/konstein-zahn.webp'),
};

function RockItemCard({ crag: props, onPress }) {
  const distribution = props.distribution || [];
  return (
    <Pressable testID={`crag-${props.id}`} style={styles.rockCard} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${props.name}, ${props.route_count} Routen${props.height ? `, ${props.height} Meter` : ''}${props.orientation ? `, ${props.orientation}` : ''}. ${distribution.map(({ bucket, count }) => `${bucket === 'project' ? 'Projekte' : `Grad ${bucket}`}: ${count}`).join(', ')}${props.banned ? '. Sperrung hinterlegt' : ''}`}>
        <View style={styles.rockImageContainer}>
            {rockImages[props.preview_image] ? <Image source={rockImages[props.preview_image]} style={styles.rockImage} resizeMode="cover" /> : <Mountain size={24} color="#000000" />}
        </View>
        <View style={styles.rockContent}>
            <View style={styles.rockHeading}>
                <Text style={styles.rockName} numberOfLines={1}>{props.name}</Text>
                <Text style={styles.rockMeta} numberOfLines={1}>{[props.height ? `${props.height} m` : null, props.orientation].filter(Boolean).join(' | ')}</Text>
            </View>
            <GradeDistribution crag={props} />
            {props.banned ? <Text style={styles.warning}>Sperrung hinterlegt</Text> : null}
        </View>
    </Pressable>
  );
}

export default RockItemCard;

const styles = StyleSheet.create({
    rockCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 9, borderWidth: 1, borderColor: '#e5e7eb', marginBottom: 8, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
    rockImageContainer: { width: 75, height: 76, backgroundColor: '#e5e7eb', justifyContent: 'center', alignItems: 'center', alignSelf: 'stretch' },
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
    gradeSegment: { flex: 1, minWidth: 0, justifyContent: 'center', alignItems: 'center' },
    gradeText: { color: '#ffffff', fontSize: 9, textAlign: 'center' },
    warning: { color: '#000000', marginTop: 8, marginBottom: 8 },
});