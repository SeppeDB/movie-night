import { useEffect, useState } from 'react';
import { Dialog } from './Dialog';
import { askForNotifications, rememberAsked, shouldAskForNotifications } from '../services/pushService';

/**
 * Explains what notifications are for, before Android shows its own question (Story_023,
 * BR-NOTIFY-005). Appears once per phone, the first time a member opens a group.
 *
 * Nothing here can stop the user: when something goes wrong, the app works without notifications.
 */
export function NotificationPrompt() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let isActive = true;
    shouldAskForNotifications()
      .then((shouldAsk) => {
        if (isActive) setIsVisible(shouldAsk);
      })
      .catch((error) => console.warn('Could not ask for notifications:', error));
    return () => {
      isActive = false;
    };
  }, []);

  const answer = async (isAllowed: boolean) => {
    setIsVisible(false);
    try {
      await rememberAsked();
      if (isAllowed) await askForNotifications();
    } catch (error) {
      console.warn('Notifications not turned on:', error);
    }
  };

  return (
    <Dialog
      visible={isVisible}
      title="Turn on notifications?"
      message="Movie Night tells you when the voting in your group starts."
      confirmLabel="Turn on"
      cancelLabel="Not now"
      onConfirm={() => answer(true)}
      onCancel={() => answer(false)}
    />
  );
}
