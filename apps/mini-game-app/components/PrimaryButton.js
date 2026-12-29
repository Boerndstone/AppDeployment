import { View, Text } from 'react-native';

// Instead of writing (props) and then inside text props.children, you can destructure the props directly in the function signature. This makes the code cleaner and easier to read. Here's how you can do it:
function PrimaryButton({ children }) {
  return (
    <View>
      <Text>{children}</Text>
    </View>
  );
}

export default PrimaryButton;