import { StyleSheet, Switch, Text, View } from 'react-native';

import { Fonts, FontSizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface SettingSwitchRowProps {
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}

export function SettingSwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
}: SettingSwitchRowProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.surfaceContainerHigh, true: theme.primaryContainer }}
        thumbColor={value ? theme.primary : theme.onSurfaceVariant}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.titleSm,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
});
