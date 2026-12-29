import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const steps = ['Finanzierungssumme', 'Nutzung', 'Einkommen', 'Lebensalter', 'Bewertung'];
const incomeOptions = ['2.000 € – 3.000 € / Monat', '3.001 € – 4.000 € / Monat', '4.001 € – 5.000 € / Monat', '5.001 € – 6.000 € / Monat', 'über 6.000 € / Monat'];
function parseAmount(value: string): number | null {
  const amount = value.trim();
  const grouped = /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(amount);
  if (!grouped && !/^\d+(?:[,.]\d{1,2})?$/.test(amount)) return null;
  const normalized = grouped ? amount.replace(/\./g, '').replace(',', '.') : amount.replace(',', '.');
  const result = Number(normalized);
  return Number.isFinite(result) ? result : null;
}

const ageOptions = ['Jünger als 45 Jahre', 'Zwischen 45 und 55 Jahre', 'Zwischen 56 und 67 Jahre', 'Älter als 67 Jahre'];

export function FinanceCalculator() {
  const theme = useTheme();
  const [step, setStep] = useState(0);
  const [price, setPrice] = useState('');
  const [priceError, setPriceError] = useState(false);
  const priceInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [costs, setCosts] = useState('');
  const [costsError, setCostsError] = useState(false);
  const [showCostsInfo, setShowCostsInfo] = useState(false);
  const costsInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [region, setRegion] = useState('');
  const [equity, setEquity] = useState('');
  const [usage, setUsage] = useState('');
  const [income, setIncome] = useState('');
  const [age, setAge] = useState('');

  const goToNextStep = () => {
    if (step === 0) {
      const numericPrice = parseAmount(price);
      const numericCosts = parseAmount(costs);
      const invalidPrice = numericPrice === null || numericPrice <= 0;
      const invalidCosts = numericCosts === null || numericCosts < 0;
      setPriceError(invalidPrice);
      setCostsError(invalidCosts);
      if (invalidPrice || invalidCosts) {
        if (invalidPrice) priceInput.current?.focus();
        else costsInput.current?.focus();
        return;
      }
    }
    setStep((current) => current + 1);
  };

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
        style={[styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: theme.border }]}
      />
    </View>
  );
  const options = (values: string[], selected: string, onSelect: (value: string) => void) => (
    <View style={styles.options}>
      {values.map((value) => (
        <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: selected === value }} onPress={() => onSelect(value)}
          style={[styles.option, { borderColor: selected === value ? theme.primary : theme.border, backgroundColor: theme.background }]}>
          <Text style={[styles.optionText, { color: theme.text }]}><Text style={{ color: selected === value ? theme.primary : theme.textSecondary }}>{selected === value ? '●  ' : '○  '}</Text>{value}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>Finanzierungsrechner</Text>
      <Text style={[styles.progress, { color: theme.textSecondary }]}>Schritt {step + 1} von {steps.length} · {steps[step]}</Text>
      <View style={styles.progressTrack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {steps.map((name, index) => <View key={name} style={[styles.progressSegment, { backgroundColor: index <= step ? theme.primary : theme.backgroundSelected }]} />)}
      </View>
      {step === 0 && <View style={styles.body}>
        <Text style={[styles.question, { color: theme.text }]}>Was soll Ihre Immobilie kosten?</Text>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.text }]}>Kaufpreis *</Text>
          <TextInput
            ref={priceInput}
            accessibilityLabel="Kaufpreis, Pflichtfeld"
            accessibilityHint={priceError ? 'Bitte geben Sie einen gültigen Kaufpreis ein.' : 'Betrag in Euro'}
            keyboardType="decimal-pad"
            value={price}
            onChangeText={(value) => { setPrice(value); if (priceError) setPriceError(false); }}
            placeholder="0 €"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: priceError ? theme.primary : theme.border }]}
          />
          {priceError && <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.text }]}>Bitte geben Sie einen gültigen Kaufpreis größer als 0 € ein.</Text>}
        </View>
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={[styles.label, { color: theme.text }]}>Kaufnebenkosten *</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Informationen zu Kaufnebenkosten"
              accessibilityState={{ expanded: showCostsInfo }}
              onPress={() => setShowCostsInfo((value) => !value)}
              hitSlop={8}
              style={[styles.infoButton, { borderColor: theme.textSecondary }]}>
              <Text style={[styles.infoIcon, { color: theme.text }]}>i</Text>
            </Pressable>
          </View>
          {showCostsInfo && <View style={[styles.infoBox, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.label, { color: theme.text }]}>Warum ist die Eingabe relevant?</Text>
            <Text style={[styles.infoText, { color: theme.text }]}>Grunderwerbssteuer  - bitte wählen Sie das Bundesland + Notarkosten 1,5% + Grundbucheintrag 0,5% + (Marklerprovision)  - falls vorhanden, bitte auswählen</Text>
          </View>}
          <TextInput
            ref={costsInput}
            accessibilityLabel="Kaufnebenkosten, Pflichtfeld"
            accessibilityHint={costsError ? 'Bitte geben Sie gültige Kaufnebenkosten ein.' : 'Betrag in Euro'}
            keyboardType="decimal-pad"
            value={costs}
            onChangeText={(value) => { setCosts(value); if (costsError) setCostsError(false); }}
            placeholder="0 €"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: costsError ? theme.primary : theme.border }]}
          />
          {costsError && <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.text }]}>Bitte geben Sie gültige Kaufnebenkosten ab 0 € ein.</Text>}
        </View>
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
        {step < steps.length - 1 && <Pressable accessibilityRole="button" onPress={goToNextStep} style={[styles.primaryButton, { backgroundColor: theme.primary }]}><Text style={[styles.primaryText, { color: theme.onPrimary }]}>{step === 3 ? 'Bewertung ansehen' : 'Weiter'}</Text></Pressable>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: Spacing.five, padding: Spacing.three, borderRadius: 12, borderWidth: 1 },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  progress: { fontSize: 13, marginTop: Spacing.two },
  progressTrack: { flexDirection: 'row', gap: 4, marginTop: Spacing.two },
  progressSegment: { flex: 1, height: 7, borderRadius: 2 },
  body: { gap: Spacing.three, marginTop: Spacing.four },
  question: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  field: { gap: Spacing.two },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  infoButton: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  infoIcon: { fontSize: 14, fontWeight: '700' },
  infoBox: { borderRadius: 8, padding: Spacing.three, gap: Spacing.two },
  infoText: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 14, fontWeight: '600' },
  error: { fontSize: 14, lineHeight: 20 },
  input: { borderWidth: 1, borderRadius: 8, minHeight: 48, paddingHorizontal: 12, fontSize: 16 },
  options: { gap: Spacing.two },
  option: { borderWidth: 1, borderRadius: 8, padding: 14, minHeight: 48 },
  optionText: { fontSize: 15, lineHeight: 21 },
  note: { fontSize: 14, lineHeight: 21 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.two, marginTop: Spacing.four },
  primaryButton: { paddingHorizontal: 20, minHeight: 48, justifyContent: 'center', borderRadius: 999 },
  primaryText: { fontWeight: '700' },
  secondaryButton: { borderWidth: 1, paddingHorizontal: 20, minHeight: 48, justifyContent: 'center', borderRadius: 999 },
});
