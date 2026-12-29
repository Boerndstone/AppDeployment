import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronRight } from 'lucide-react-native';

export default function AccordionSection({ id, title, Icon, children }) {
  const [expanded, setExpanded] = useState(false);
  return <View style={styles.section}>
    <Pressable testID={`rock-info-${id}`} style={styles.header} onPress={() => setExpanded((open) => !open)} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded }}>
      <Icon size={20} color="#000" />
      <Text style={styles.title}>{title}</Text>
      {expanded ? <ChevronDown size={20} color="#000" /> : <ChevronRight size={20} color="#000" />}
    </Pressable>
    {expanded && <View style={styles.content}>{children}</View>}
  </View>;
}

const styles = StyleSheet.create({
  section: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#d1d5db' },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  title: { flex: 1, color: '#000', fontSize: 16, fontWeight: '600' },
  content: { paddingBottom: 16 },
});
