import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  /** Omit or pass null to render a single-button info dialog. */
  cancelLabel?: string | null;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Reusable OLED Dark / Light themed confirmation dialog replacing native OS Alerts.
 */
export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const theme = useTheme();

  const confirmBg = destructive ? '#DC2626' : theme.primary;
  const confirmFg = destructive ? '#FFFFFF' : theme.onPrimary;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={busy ? undefined : onCancel}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          disabled={busy}
          onPress={onCancel}
          accessibilityLabel="Close dialog"
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: theme.surfaceContainer,
              borderColor: theme.outlineVariant,
            },
          ]}>
          <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.onSurfaceVariant }]}>
            {message}
          </Text>

          <View style={styles.btnRow}>
            {cancelLabel ? (
              <Pressable
                disabled={busy}
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.btn,
                  styles.cancelBtn,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    opacity: pressed || busy ? 0.72 : 1,
                  },
                ]}>
                <Text
                  style={[styles.btnText, { color: theme.onSurface }]}
                  numberOfLines={1}>
                  {cancelLabel}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              disabled={busy}
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: confirmBg,
                  opacity: pressed || busy ? 0.78 : 1,
                },
              ]}>
              <Text
                style={[styles.confirmText, { color: confirmFg }]}
                numberOfLines={1}>
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.two + 4,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  message: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 21,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.two + 2,
    marginTop: Spacing.one,
  },
  btn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  cancelBtn: {
    borderWidth: 1,
  },
  btnText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  confirmText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
});
