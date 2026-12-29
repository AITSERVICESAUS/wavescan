import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {C} from './tokens';

/** Labelled input. `password` adds the show/hide eye. */
const GlassField = ({label, password = false, ...inputProps}) => {
  const [hidden, setHidden] = useState(true);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.field}>
        <TextInput
          style={styles.input}
          accessibilityLabel={label}
          placeholderTextColor={C.placeholder}
          selectionColor={C.magenta}
          keyboardAppearance="dark"
          autoCapitalize="none"
          autoCorrect={false}
          maxFontSizeMultiplier={1.4}
          secureTextEntry={password && hidden}
          {...inputProps}
        />
        {password && (
          <Pressable
            onPress={() => setHidden(h => !h)}
            hitSlop={8}
            style={styles.eye}
            accessibilityRole="button"
            accessibilityLabel={hidden ? `Show ${label}` : `Hide ${label}`}>
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={21}
              color={C.muted}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {marginBottom: 12},
  label: {color: C.muted, fontSize: 12, marginBottom: 6},
  field: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: C.fieldBorder,
    backgroundColor: C.field,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 14,
    paddingVertical: 0,
    color: C.text,
    fontSize: 16,
  },
  eye: {height: '100%', justifyContent: 'center', paddingHorizontal: 14},
});

export default GlassField;
