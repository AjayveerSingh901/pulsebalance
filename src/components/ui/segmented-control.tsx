import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, FontSizes, Radii, TouchTargets } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  disabled?: boolean;
  labelFont?: 'mono' | 'body';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  labelFont = 'mono',
}: SegmentedControlProps<T>) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <Pressable
            key={opt.value}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled }}
            onPress={() => onChange(opt.value)}
            style={[
              styles.btn,
              {
                backgroundColor: active ? theme.primary : theme.surfaceContainerHigh,
                borderColor: active ? theme.primary : theme.outlineVariant,
                opacity: disabled ? 0.55 : 1,
              },
            ]}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={[
                styles.label,
                {
                  fontFamily: labelFont === 'mono' ? Fonts.mono : Fonts.bodySemiBold,
                  color: active ? theme.onPrimary : theme.onSurface,
                },
              ]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    paddingHorizontal: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: FontSizes.labelLg,
  },
});
