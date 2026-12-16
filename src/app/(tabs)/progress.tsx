import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ui/screen-container';
import { SurfaceCard } from '@/components/ui/surface-card';
import { Fonts, FontSizes, Radii } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function ProgressScreen() {
  const theme = useTheme();

  return (
    <ScreenContainer>
      <View>
        <Text style={[styles.title, { color: theme.onSurface }]}>Your Progress</Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          Zero-guilt weekly streaks &amp; unified workout history
        </Text>
      </View>

      <SurfaceCard style={styles.streakCard}>
        <View style={styles.streakHeader}>
          <Text style={[styles.cardTitle, { color: theme.onSurface }]}>Weekly Streak</Text>
          <Text style={[styles.monoBadge, { color: theme.primary }]}>0 Weeks</Text>
        </View>

        <View style={styles.daysRow}>
          {WEEK_DAYS.map((day, idx) => (
            <View
              key={`${day}-${idx}`}
              style={[
                styles.dayBox,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                },
              ]}>
              <Text style={[styles.dayText, { color: theme.onSurfaceVariant }]}>{day}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
          Monthly pillar calendar, personal records, and session history will appear here once
          SQLite is wired in Phases 1–5.
        </Text>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.displayLg,
    lineHeight: 32,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    marginTop: 4,
  },
  streakCard: {
    gap: 14,
  },
  streakHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  monoBadge: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleSm,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayBox: {
    flex: 1,
    height: 36,
    borderRadius: Radii.default,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  cardBody: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 21,
  },
});
