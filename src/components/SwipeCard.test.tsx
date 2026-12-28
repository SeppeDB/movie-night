import { act, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text } from 'react-native';
import { SwipeCard } from './SwipeCard';

let time = 0;

/** What React Native passes to the card for one finger at this place. */
function touch(x: number, y: number, previousX = x, previousY = y) {
  time += 16;
  const finger = {
    touchActive: true,
    startPageX: 0, startPageY: 0, startTimeStamp: 1,
    currentPageX: x, currentPageY: y, currentTimeStamp: time,
    previousPageX: previousX, previousPageY: previousY, previousTimeStamp: time - 16,
  };
  return {
    nativeEvent: { touches: [finger], changedTouches: [finger] },
    touchHistory: { touchBank: [finger], numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: time },
  };
}

const card = () => screen.getByTestId('swipe-card');
const handlers = () => card().props;
const position = () => StyleSheet.flatten(card().props.style).transform[0].translateX;
const opacity = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style).opacity;

const putFingerDown = () => act(async () => { handlers().onStartShouldSetResponderCapture(touch(0, 0)); });

/** Moves the finger for the first time. Gives whether the card reacts to it. */
async function moveFinger(x: number, y = 0) {
  let isTaken = false;
  await act(async () => {
    const event = touch(x, y, 0, 0);
    handlers().onMoveShouldSetResponderCapture(event);
    isTaken = handlers().onMoveShouldSetResponder(event);
    if (isTaken) handlers().onResponderGrant(touch(x, y));
  });
  return isTaken;
}
async function startDragging(x: number, y = 0) {
  await putFingerDown();
  return moveFinger(x, y);
}
// The distance counts from the point where the card started to react
const drag = (distance: number) =>
  act(async () => { handlers().onResponderMove(touch(20 * Math.sign(distance) + distance, 0, 20 * Math.sign(distance), 0)); });
/** What React Native passes while a second finger is on the screen too. */
function touchWithTwo(x: number) {
  const { nativeEvent, touchHistory } = touch(x, 0, 0, 0);
  const [finger] = touchHistory.touchBank;
  return {
    nativeEvent: { ...nativeEvent, touches: [finger, finger] },
    touchHistory: { ...touchHistory, touchBank: [finger, finger], numberActiveTouches: 2 },
  };
}
const putSecondFingerDown = () =>
  act(async () => { handlers().onStartShouldSetResponderCapture(touchWithTwo(0)); });
const letGo = () => act(async () => { handlers().onResponderRelease(touch(0, 0)); });
const waitForAnimation = () => act(async () => { jest.advanceTimersByTime(3000); });

async function swipe(distance: number) {
  expect(await startDragging(20 * Math.sign(distance))).toBe(true);
  await drag(distance);
  await letGo();
}

describe('SwipeCard (Story_022)', () => {
  const onSwipe = jest.fn();
  const show = (props = {}) => (
    <SwipeCard cardId="s1" isDisabled={false} onSwipe={onSwipe} {...props}><Text>Heat</Text></SwipeCard>
  );

  beforeEach(() => {
    jest.useFakeTimers();
    onSwipe.mockReset().mockResolvedValue(true);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it.each([
    ['right', 120, true],
    ['left', -120, false],
  ])('votes once after a swipe to the %s, and the card flies off that way (AC1)', async (_side, distance, isRight) => {
    await render(show());

    await swipe(distance);
    await waitForAnimation();

    expect(onSwipe.mock.calls).toEqual([[isRight]]);
    expect(Math.sign(position())).toBe(Math.sign(distance));
    // Further than the test screen of 750 wide: a corner of the tilted card would stay in view (R-62)
    expect(Math.abs(position())).toBe(750 * 1.25);
  });

  it.each([119, -119])('does nothing and comes back after a short swipe of %s (AC2)', async (distance) => {
    await render(show());

    await swipe(distance);
    expect(position()).not.toBe(0);
    await waitForAnimation();

    expect(onSwipe).not.toHaveBeenCalled();
    expect(position()).toBe(0);
  });

  it('needs a smaller distance on a phone (R-63)', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 360, height: 780, scale: 3, fontScale: 1 });
    await render(show());

    await swipe(107);
    expect(onSwipe).not.toHaveBeenCalled();
    await swipe(108);
    expect(onSwipe).toHaveBeenCalledTimes(1);
  });

  it('follows the finger, and shows the icon of the vote it will be (AC3)', async () => {
    await render(show());
    expect([opacity('swipe-yes'), opacity('swipe-no')]).toEqual([0, 0]);

    await startDragging(20);
    await drag(60);
    expect(position()).toBe(60);
    expect([opacity('swipe-yes'), opacity('swipe-no')]).toEqual([0.5, 0]);

    await drag(-180);
    expect(position()).toBe(-120);
    expect([opacity('swipe-yes'), opacity('swipe-no')]).toEqual([0, 1]);
  });

  it('leaves scrolling, slanted movements and taps alone (AC4)', async () => {
    await render(show());

    for (const [x, y] of [[0, 80], [40, 80], [40, 21], [10, 0]]) {
      expect(await startDragging(x, y)).toBe(false);
    }
    expect(await startDragging(40, 19)).toBe(true);
  });

  it('comes back when the vote is not saved (AC5)', async () => {
    onSwipe.mockResolvedValue(false);
    await render(show());

    await swipe(200);
    await waitForAnimation();

    expect(position()).toBe(0);
  });

  it('comes back when the phone takes over the gesture, for example to go back', async () => {
    await render(show());
    await startDragging(20);
    await drag(200);

    await act(async () => { handlers().onResponderTerminate(touch(0, 0)); });
    await waitForAnimation();

    expect(onSwipe).not.toHaveBeenCalled();
    expect(position()).toBe(0);
  });

  it('ignores swipes while a vote is being saved', async () => {
    const { rerender } = await render(show({ isDisabled: true }));
    expect(await startDragging(40)).toBe(false);

    // Also when saving started during the swipe
    await rerender(show());
    await startDragging(20);
    await drag(200);
    await rerender(show({ isDisabled: true }));
    await letGo();

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('does not react to a finger that went down on the previous film (R-60)', async () => {
    const { rerender } = await render(show({ isDisabled: true }));
    await putFingerDown();
    expect(await moveFinger(40)).toBe(false);

    await rerender(show({ cardId: 's2' }));

    expect(await moveFinger(80)).toBe(false);
    // A second finger doesn't make the first one count
    await putSecondFingerDown();
    expect(await moveFinger(120)).toBe(false);
    expect(await startDragging(40)).toBe(true);
  });

  it('ignores two fingers, also after one of them is lifted (D-17)', async () => {
    await render(show());
    await putFingerDown();
    await putSecondFingerDown();
    expect(await moveFinger(40)).toBe(false);

    // The second finger went down next to the card, so the card only notices it while moving
    await putFingerDown();
    await act(async () => {
      handlers().onMoveShouldSetResponderCapture(touchWithTwo(40));
      expect(handlers().onMoveShouldSetResponder(touchWithTwo(40))).toBe(false);
    });

    expect(await startDragging(40)).toBe(true);
  });

  it('comes back without a vote when a second finger touches during a swipe (D-17)', async () => {
    await render(show());
    await startDragging(20);
    await drag(200);

    await act(async () => { handlers().onResponderStart(touchWithTwo(220)); });
    await waitForAnimation();
    expect(position()).toBe(0);
    await drag(200);
    expect(position()).toBe(0);
    await letGo();

    expect(onSwipe).not.toHaveBeenCalled();
    await swipe(200);
    expect(onSwipe).toHaveBeenCalledTimes(1);
  });

  it.each([
    [1, true],
    [1.5, false],
  ])('at %s times zoom in the browser, reacts to a swipe: %s (D-17)', async (scale, isTaken) => {
    Object.defineProperty(window, 'visualViewport', { value: { scale }, configurable: true });
    await render(show());

    expect(await startDragging(40)).toBe(isTaken);

    Reflect.deleteProperty(window, 'visualViewport');
  });

  it('leaves going down with a finger to the content, but keeps a swipe that has started (AC4)', async () => {
    await render(show());

    await act(async () => {
      expect(handlers().onStartShouldSetResponderCapture(touch(0, 0))).toBe(false);
      expect(handlers().onStartShouldSetResponder(touch(0, 0))).toBe(false);
    });
    expect(handlers().onResponderTerminationRequest(touch(0, 0))).toBe(false);
  });

  it('lets the browser only scroll up and down on the card (D-15, D-16)', async () => {
    await render(show());
    expect(StyleSheet.flatten(card().props.style)).toMatchObject({ touchAction: 'pan-y' });
  });

  it('hides the icons from screen readers', async () => {
    await render(show());
    expect(screen.queryByTestId('swipe-yes')).toBeNull();
    expect(screen.queryByTestId('swipe-no')).toBeNull();
  });

  it('shows the next film in the middle, and does not vote on it with a swipe for the last one', async () => {
    const { rerender } = await render(show());
    await startDragging(20);
    await drag(200);

    await rerender(show({ cardId: 's2' }));
    expect(position()).toBe(0);
    await drag(100);
    expect(position()).toBe(0);
    await letGo();
    expect(onSwipe).not.toHaveBeenCalled();

    await swipe(200);
    expect(onSwipe).toHaveBeenCalledTimes(1);
  });
});
