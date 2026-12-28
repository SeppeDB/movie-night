import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { GestureResponderEvent, PanResponderGestureState, ViewStyle } from 'react-native';
import { Icon } from './primitives/Icon';
import { colors, radius, spacing } from '../theme';

// Movement before it can be a swipe, so a tap or a slightly crooked scroll isn't one
const START_DISTANCE = 10;
// Letting go counts as a vote from this part of the screen width, but on wide screens from the maximum
const VOTE_PART_OF_WIDTH = 0.3;
const MAX_VOTE_DISTANCE = 120;
const FLY_OFF_MS = 200;
// Further than the screen is wide, because a corner of the tilted card would stay in view (R-62)
const FLY_OFF_WIDTHS = 1.25;
// Only browsers can zoom the page. A little more than 1, because it isn't always exactly 1
const ZOOMED_IN_FROM = 1.05;
const isZoomedIn = () => (window.visualViewport?.scale ?? 1) > ZOOMED_IN_FROM;

interface SwipeCardProps {
  children: ReactNode;
  cardId: string;
  isDisabled: boolean;
  onSwipe: (isRight: boolean) => Promise<boolean>;
}

/**
 * Makes its content swipeable to the right for yes and to the left for no (Story_022, ADR012 §1).
 *
 * Only a clearly horizontal movement drags the card, so its content can still scroll (AC4). While
 * dragging, an icon appears that is fully visible once letting go counts as a vote (AC3). Past that
 * point the card flies off, otherwise it springs back (AC1, AC2). Gestures with two fingers and moving
 * around a zoomed page never vote (D-17).
 *
 * Swiping is an extra: whatever it does must also be possible with buttons (BR-VOTE-002). Screen
 * readers therefore skip the icons.
 *
 * @param cardId A different id puts the card back in the middle, for the next content.
 * @param isDisabled Ignores new swipes, for example while saving.
 * @param onSwipe Gives `false` when the swipe had no effect; then the card comes back (AC5).
 */
export function SwipeCard({ children, cardId, isDisabled, onSwipe }: SwipeCardProps) {
  const { width } = useWindowDimensions();
  const voteDistance = Math.min(width * VOTE_PART_OF_WIDTH, MAX_VOTE_DISTANCE);
  const [offset] = useState(() => new Animated.Value(0));

  // The gesture handlers are made once, so they read the latest values from here
  const latest = useRef({ cardId, isDisabled, onSwipe, width, voteDistance });
  // The card that was on screen when the finger went down. A swipe never counts for a later one (R-60),
  // and with a second finger for none at all (D-17)
  const touchedId = useRef<string | null>(cardId);

  // Before drawing, so the next film never appears at the place of the previous one
  useLayoutEffect(() => {
    offset.setValue(0);
  }, [offset, cardId]);

  useLayoutEffect(() => {
    latest.current = { cardId, isDisabled, onSwipe, width, voteDistance };
  });

  useEffect(() => () => offset.stopAnimation(), [offset]);

  const [responder] = useState(() => {
    const springBack = () => Animated.spring(offset, { toValue: 0, useNativeDriver: false }).start();

    const isSwipe = (_event: GestureResponderEvent, { dx, dy, numberActiveTouches }: PanResponderGestureState) =>
      !latest.current.isDisabled &&
      numberActiveTouches === 1 &&
      !isZoomedIn() &&
      touchedId.current === latest.current.cardId &&
      Math.abs(dx) > START_DISTANCE &&
      Math.abs(dx) > 2 * Math.abs(dy);

    const release = async (_event: GestureResponderEvent, { dx }: PanResponderGestureState) => {
      const card = latest.current;
      if (touchedId.current !== card.cardId || card.isDisabled || Math.abs(dx) < card.voteDistance) {
        springBack();
        return;
      }
      const isRight = dx > 0;
      Animated.timing(offset, {
        toValue: (isRight ? 1 : -1) * card.width * FLY_OFF_WIDTHS,
        duration: FLY_OFF_MS,
        useNativeDriver: false,
      }).start();
      const hasEffect = await card.onSwipe(isRight);
      if (!hasEffect) springBack();
    };

    return PanResponder.create({
      // Only remembers the card; a tap or scroll still goes to the content
      onStartShouldSetPanResponderCapture: (_event, { numberActiveTouches }) => {
        touchedId.current = numberActiveTouches === 1 ? latest.current.cardId : null;
        return false;
      },
      onMoveShouldSetPanResponder: isSwipe,
      // A second finger during a swipe
      onPanResponderStart: () => {
        touchedId.current = null;
        springBack();
      },
      onPanResponderMove: (_event, { dx }) => {
        if (touchedId.current === latest.current.cardId) offset.setValue(dx);
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: release,
      // For example Android's back gesture took over
      onPanResponderTerminate: springBack,
    });
  });

  const rotate = offset.interpolate({ inputRange: [-width, width], outputRange: ['-8deg', '8deg'] });
  const yesOpacity = offset.interpolate({ inputRange: [0, voteDistance], outputRange: [0, 1], extrapolate: 'clamp' });
  const noOpacity = offset.interpolate({ inputRange: [-voteDistance, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={styles.area}>
      <Animated.View
        style={[styles.card, { transform: [{ translateX: offset }, { rotate }] }]}
        testID="swipe-card"
        {...responder.panHandlers}
      >
        {children}
        <View style={styles.icons} aria-hidden importantForAccessibility="no-hide-descendants">
          <Animated.View style={[styles.icon, styles.yes, { opacity: yesOpacity }]} testID="swipe-yes">
            <Icon name="checkmark" size={48} color={colors.success} />
          </Animated.View>
          <Animated.View style={[styles.icon, styles.no, { opacity: noOpacity }]} testID="swipe-no">
            <Icon name="close" size={48} color={colors.danger} />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Hides the card when it flies off
  area: { flex: 1, overflow: 'hidden' },
  card: {
    flex: 1,
    // Dragging with a mouse would select the text, which stops the swipe
    userSelect: 'none',
    // Lets the browser only scroll up and down here. Otherwise it goes back a page during a swipe (D-15, D-16)
    touchAction: 'pan-y',
    // React Native's types don't know touchAction, which only exists on the web
  } as ViewStyle,
  icons: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  icon: {
    position: 'absolute',
    padding: spacing.md,
    borderWidth: 3,
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },
  yes: { borderColor: colors.success },
  no: { borderColor: colors.danger },
});
