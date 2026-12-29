import { Tabs } from 'expo-router';
import { Info, ListOrdered, Map as MapIcon, Mountain, NotepadText } from 'lucide-react-native';

const tabs = [
  { name: 'index', title: 'Felsen', Icon: Mountain, id: 'rocks' },
  { name: 'map', title: 'Karte', Icon: MapIcon, id: 'map' },
  { name: 'top', title: 'Top 100', Icon: ListOrdered, id: 'top' },
  { name: 'concept', title: 'Konzeption', Icon: Info, id: 'concept' },
  { name: 'legend', title: 'Zeichenerklärung', Icon: NotepadText, id: 'legend' },
];

export default function TabLayout() {
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#000', tabBarInactiveTintColor: '#000', tabBarLabelStyle: { fontSize: 11 }, tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#e1e5e1' } }}>
    {tabs.map(({ name, title, Icon, id }) => <Tabs.Screen key={name} name={name} options={{ title, tabBarButtonTestID: `main-tab-${id}`, tabBarAccessibilityLabel: id === 'concept' ? 'Kletterkonzeption' : title, tabBarIcon: ({ color, focused }) => <Icon size={21} color={color} strokeWidth={focused ? 2.5 : 2} /> }} />)}
  </Tabs>;
}
