import { Activity, Dumbbell, Timer } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ui/screen-container';
import { SurfaceCard } from '@/components/ui/surface-card';
import { Fonts, FontSizes, Pillars, Radii } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ENGINES = [
  {
    title: 'Gym, Strength & Bodyweight',
    subtitle: 'Set & Rep Tracker with automatic rest timers',
    color: Pillars.strength.color,
    container: Pillars.strength.container,
    Icon: Dumbbell,
  },
  {
    title: 'Home, HIIT, Yoga & Stretching',
    subtitle: 'Guided Interval & Hold Timer with audio/haptic cues',
    color: Pillars.mobility.color,
    container: Pillars.mobility.container,
    Icon: Timer,
  },
  {
    title: 'Cardio, Running & Sports',
    subtitle: 'Live stopwatch, laps, or quick past-session log',
    color: Pillars.cardio.color,
    container: Pillars.cardio.container,
    Icon: Activity,
  },
];

export default function LogHubScreen() {
  const theme = useTheme();

  return (
    <ScreenContainer>
      <View>
        <Text style={[styles.title, { color: theme.onSurface }]}>Start or Log a Workout</Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          All 9 activities powered by 3 flexible engines
        </Text>
      </View>

      <View style={styles.list}>
        {ENGINES.map((engine) => {
          const Icon = engine.Icon;
          return (
            <SurfaceCard key={engine.title} style={styles.rowCard}>
              <View style={[styles.iconBox, { backgroundColor: engine.container }]}>
                <Icon color={engine.color} size={22} />
              </View>
              <View style={styles.cardText}>
                <Text style={[styles.cardTitle, { color: theme.onSurface }]}>{engine.title}</Text>
                <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
                  {engine.subtitle}
                </Text>
              </View>
            </SurfaceCard>
          );
        })}
      </View>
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
  list: {
    gap: 12,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  cardSubtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
});
