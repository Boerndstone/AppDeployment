import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FinanceCalculator } from '@/components/finance-calculator';
import { Accordion } from '@/components/ui/accordion';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { financeFaq } from '@/data/finance-faq';
import { useTheme } from '@/hooks/use-theme';

export default function FinanceScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInset={{ ...insets, bottom: insets.bottom + BottomTabInset + Spacing.three }}
      contentContainerStyle={[
        styles.scrollContent,
        Platform.OS === 'android' && { paddingTop: insets.top, paddingBottom: insets.bottom + BottomTabInset },
      ]}>
      <View style={styles.container}>
        <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>IMMOBILIENFINANZIERUNG</Text>
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>Finanzierung</Text>
        <Text style={[styles.intro, { color: theme.textSecondary }]}>Häufige Fragen zur Finanzierung Ihrer Immobilie</Text>
        <FinanceCalculator />
        <View style={styles.list}>
          {financeFaq.map((item) => (
            <Accordion key={item.title} title={item.title}>
              <Text style={[styles.answer, { color: theme.text }]}>
                {item.answer.map((part, index) => (
                  <Text key={index} style={part.bold ? styles.bold : undefined}>{part.text}</Text>
                ))}
              </Text>
            </Accordion>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, alignItems: 'center', paddingBottom: Spacing.five },
  container: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: Spacing.four, paddingTop: Spacing.five },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, marginBottom: Spacing.two },
  heading: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  intro: { fontSize: 16, lineHeight: 24, marginTop: Spacing.two },
  list: { gap: Spacing.two, marginTop: Spacing.five },
  answer: { fontSize: 15, lineHeight: 23 },
  bold: { fontWeight: '700' },
});
