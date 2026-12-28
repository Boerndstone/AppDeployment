import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Accordion({ title, children }: { title: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const theme = useTheme();

  return (
    <View style={[styles.item, { backgroundColor: theme.backgroundElement }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        <Text accessible={false} style={[styles.icon, { color: theme.text }]}>
          {expanded ? '−' : '+'}
        </Text>
      </Pressable>
      {expanded && <View style={styles.content}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { borderRadius: 12, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, minHeight: 64 },
  title: { flex: 1, fontSize: 17, lineHeight: 24, fontWeight: '700' },
  icon: { fontSize: 26, lineHeight: 30, width: 26, textAlign: 'center' },
  pressed: { opacity: 0.7 },
  content: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
});
