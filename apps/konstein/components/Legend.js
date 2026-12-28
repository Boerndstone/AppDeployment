import { ArrowUp10, Hammer, HandFist, HardHat, Skull, Star, Trash, TriangleAlert } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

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

function SymbolLegend(props) {
    return (
        <ScrollView contentContainerStyle={props.contentContainerStyle}>
            {legendItems.map(({ label, Icon, stars = 1 }) => <View key={label} style={styles.legendRow} accessible accessibilityLabel={stars > 1 ? `${stars} Sterne: ${label}` : label}>
                <View style={styles.legendIcons}>{Array.from({ length: stars }, (_, index) => <Icon key={index} size={19} color={Icon === Star ? '#a16207' : Icon === TriangleAlert ? '#b91c1c' : '#000'} />)}</View>
                    <Text style={styles.legendText}>{label}</Text>
                </View>)
            }
        </ScrollView>
    );
}

export default SymbolLegend;

const styles = StyleSheet.create({
    legendRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#dedede', gap: 12 },
    legendIcons: { width: 70, flexDirection: 'row', alignItems: 'center', gap: 2 },
    legendText: { flex: 1, color: '#000', fontSize: 15 },
});