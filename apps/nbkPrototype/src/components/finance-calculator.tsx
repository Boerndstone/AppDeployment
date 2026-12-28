import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const steps = ['Finanzierungssumme', 'Nutzung', 'Einkommen', 'Lebensalter', 'Bewertung'];
const incomeOptions = ['2.000 € – 3.000 € / Monat', '3.001 € – 4.000 € / Monat', '4.001 € – 5.000 € / Monat', '5.001 € – 6.000 € / Monat', 'über 6.000 € / Monat'];
const ageOptions = ['Jünger als 45 Jahre', 'Zwischen 45 und 55 Jahre', 'Zwischen 56 und 67 Jahre', 'Älter als 67 Jahre'];

export function FinanceCalculator() {
  const theme = useTheme();
  const [step, setStep] = useState(0);
  const [price, setPrice] = useState('');
  const [costs, setCosts] = useState('');
  const [region, setRegion] = useState('');
  const [equity, setEquity] = useState('');
  const [usage, setUsage] = useState('');
  const [income, setIncome] = useState('');
  const [age, setAge] = useState('');

  const field = (label: string, value: string, onChangeText: (value: string) => void, numeric = true) => (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        value={value}
        onChangeText={onChangeText}
        placeholder={numeric ? '0 €' : 'Bundesland eingeben'}
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}
      />
    </View>
  );
  const options = (values: string[], selected: string, onSelect: (value: string) => void) => (
    <View style={styles.options}>
      {values.map((value) => (
        <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: selected === value }} onPress={() => onSelect(value)}
          style={[styles.option, { borderColor: selected === value ? '#247b70' : theme.backgroundSelected, backgroundColor: theme.background }]}>
          <Text style={[styles.optionText, { color: theme.text }]}>{selected === value ? '●  ' : '○  '}{value}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>Finanzierungsrechner</Text>
      <Text style={[styles.progress, { color: theme.textSecondary }]}>Schritt {step + 1} von {steps.length} · {steps[step]}</Text>
      <View style={styles.progressTrack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {steps.map((name, index) => <View key={name} style={[styles.progressSegment, { backgroundColor: index <= step ? '#247b70' : theme.backgroundSelected }]} />)}
      </View>
      {step === 0 && <View style={styles.body}>
        <Text style={[styles.question, { color: theme.text }]}>Was soll Ihre Immobilie kosten?</Text>
        {field('Kaufpreis', price, setPrice)}
        {field('Kaufnebenkosten', costs, setCosts)}
        {field('Bundesland', region, setRegion, false)}
        {field('Eigenkapital', equity, setEquity)}
      </View>}
      {step === 1 && <View style={styles.body}>
        <Text style={[styles.question, { color: theme.text }]}>Wie möchten Sie die Immobilie nutzen?</Text>
        {options(['Eigennutzung', 'Kapitalanlage'], usage, setUsage)}
      </View>}
      {step === 2 && <View style={styles.body}>
        <Text style={[styles.question, { color: theme.text }]}>Wie hoch ist Ihr monatliches Haushaltseinkommen (netto)?</Text>
        {options(incomeOptions, income, setIncome)}
      </View>}
      {step === 3 && <View style={styles.body}>
        <Text style={[styles.question, { color: theme.text }]}>Wie alt sind Sie?</Text>
        {options(ageOptions, age, setAge)}
      </View>}
      {step === 4 && <View style={styles.body}>
        <Text style={[styles.question, { color: theme.text }]}>Ihr Finanzierungsergebnis</Text>
        <Text style={[styles.note, { color: theme.textSecondary }]}>Die Berechnung und Bewertung sind in diesem Prototyp noch nicht verfügbar.</Text>
        {['Finanzierungssumme', 'Monatliche Rate', 'Gesamtlaufzeit'].map((label) => (
          <View key={label} style={styles.resultRow}><Text style={{ color: theme.text }}>{label}</Text><Text style={{ color: theme.textSecondary }}>–</Text></View>
        ))}
      </View>}
      <View style={styles.actions}>
        {step > 0 && <Pressable accessibilityRole="button" onPress={() => setStep(step - 1)} style={[styles.secondaryButton, { borderColor: theme.textSecondary }]}><Text style={{ color: theme.text, fontWeight: '600' }}>Zurück</Text></Pressable>}
        {step < steps.length - 1 && <Pressable accessibilityRole="button" onPress={() => setStep(step + 1)} style={styles.primaryButton}><Text style={styles.primaryText}>{step === 3 ? 'Bewertung ansehen' : 'Weiter'}</Text></Pressable>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: Spacing.five, padding: Spacing.three, borderRadius: 16 },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  progress: { fontSize: 13, marginTop: Spacing.two },
  progressTrack: { flexDirection: 'row', gap: 4, marginTop: Spacing.two },
  progressSegment: { flex: 1, height: 4, borderRadius: 2 },
  body: { gap: Spacing.three, marginTop: Spacing.four },
  question: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  field: { gap: Spacing.two },
  label: { fontSize: 14, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 8, minHeight: 48, paddingHorizontal: 12, fontSize: 16 },
  options: { gap: Spacing.two },
  option: { borderWidth: 1, borderRadius: 8, padding: 14, minHeight: 48 },
  optionText: { fontSize: 15, lineHeight: 21 },
  note: { fontSize: 14, lineHeight: 21 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.two, marginTop: Spacing.four },
  primaryButton: { backgroundColor: '#247b70', paddingHorizontal: 20, minHeight: 48, justifyContent: 'center', borderRadius: 8 },
  primaryText: { color: '#fff', fontWeight: '700' },
  secondaryButton: { borderWidth: 1, paddingHorizontal: 20, minHeight: 48, justifyContent: 'center', borderRadius: 8 },
});
