import React from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import GlassSurface from './glass/GlassSurface';
import {C} from './glass/tokens';

const CustomAlert = ({
  visible,
  title,
  message,
  onClose,
  onConfirm,
  hideButton = false,
  confirmText = 'OK',
  cancelText = 'Cancel',
  showCancel = false,
}) => {
  return (
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.alertBox} accessibilityViewIsModal>
          <GlassSurface radius={26} tint="rgba(30,31,56,0.92)" />
          <View style={styles.body}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
          </View>

          {!hideButton && (
            <View style={styles.buttons}>
              {showCancel && (
                <Pressable
                  accessibilityRole="button"
                  style={({pressed}) => [styles.button, styles.cancel, pressed && styles.pressed]}
                  onPress={onClose}>
                  <Text style={styles.cancelText}>{cancelText}</Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                style={({pressed}) => [styles.button, pressed && styles.pressed]}
                onPress={onConfirm || onClose}>
                <Text style={styles.confirmText}>{confirmText}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const LINE = 'rgba(255,255,255,0.14)';

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  alertBox: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    borderRadius: 26,
    overflow: 'hidden',
  },
  body: {paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18, alignItems: 'center'},
  title: {fontSize: 17, fontWeight: '600', color: C.text, textAlign: 'center', marginBottom: 6},
  message: {fontSize: 14, lineHeight: 20, color: '#C9CCE2', textAlign: 'center'},
  buttons: {flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: LINE},
  button: {flex: 1, minHeight: 49, alignItems: 'center', justifyContent: 'center'},
  cancel: {borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: LINE},
  pressed: {backgroundColor: 'rgba(255,255,255,0.08)'},
  confirmText: {color: C.pink, fontSize: 16, fontWeight: '600'},
  cancelText: {color: '#C9CCE2', fontSize: 16},
});

export default CustomAlert;
