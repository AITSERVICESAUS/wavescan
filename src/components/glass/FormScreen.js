import React from 'react';
import {StyleSheet} from 'react-native';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import AuroraBackground from './AuroraBackground';
import {PAD} from './tokens';

/** Aurora background + keyboard-aware scrolling + safe-area padding.
 *  footer: fixed element below the scroll area, e.g. the bottom nav bar.
 *  refreshControl: optional pull-to-refresh. */
const FormScreen = ({children, top = 0, footer, refreshControl}) => {
  const insets = useSafeAreaInsets();
  return (
    <AuroraBackground>
      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          {paddingTop: insets.top + top, paddingBottom: insets.bottom + (footer ? 100 : PAD)},
        ]}
        contentInsetAdjustmentBehavior="never"
        enableOnAndroid
        keyboardShouldPersistTaps="handled"
        extraScrollHeight={100}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}>
        {children}
      </KeyboardAwareScrollView>
      {footer}
    </AuroraBackground>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  content: {flexGrow: 1, paddingHorizontal: PAD},
});

export default FormScreen;
