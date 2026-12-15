import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  EyeOff,
  Send,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { PartnerLifeStage, ReminderSettings } from '../types/cycle';
import { formatExternalNotificationCopy } from '../utils/reminderEngine';
import type { VibeTheme } from '../utils/vibeTheme';

interface RemindersPanelProps {
  reminderSettings: ReminderSettings;
  lifeStage: PartnerLifeStage;
  onUpdateReminderSettings: (next: ReminderSettings) => void;
  onPreviewInAppNudge: () => void;
  theme: VibeTheme;
}

type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported';
type BlockedContext = 'denied' | 'iframe' | 'unsupported' | null;

function getBrowserPermission(): PermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

function isEmbeddedFrame(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function RemindersPanel({
  reminderSettings,
  lifeStage,
  onUpdateReminderSettings,
  onPreviewInAppNudge,
  theme,
}: RemindersPanelProps) {
  const [permission, setPermission] = useState<PermissionState>(() =>
    getBrowserPermission()
  );
  const [blockedContext, setBlockedContext] = useState<BlockedContext>(() => {
    const initial = getBrowserPermission();
    if (initial === 'unsupported') return 'unsupported';
    if (initial === 'denied') return isEmbeddedFrame() ? 'iframe' : 'denied';
    return null;
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const current = getBrowserPermission();
    setPermission(current);
    if (current === 'granted') {
      setBlockedContext(null);
    } else if (current === 'unsupported') {
      setBlockedContext('unsupported');
    } else if (current === 'denied') {
      setBlockedContext(isEmbeddedFrame() ? 'iframe' : 'denied');
    }
  }, []);

  const buildBlockedNotice = (context: Exclude<BlockedContext, null>) => {
    if (context === 'unsupported') {
      return 'Browser Web Notifications are not supported in this window. Add Rithm to your Home Screen or open in a standalone browser tab to enable device alerts—in-app reminder pop-ups and scheduled check-in banners still work automatically whenever Rithm is open.';
    }
    if (context === 'iframe') {
      return 'Browser/preview permissions are currently blocked in this embedded view. Open Rithm in a standalone browser tab (or on mobile, tap Share → Add to Home Screen) and allow notifications in site settings. In-app reminder pop-ups and scheduled check-in banners still work automatically.';
    }
    return 'Browser push notifications are currently blocked ("denied") for this site. Click the site settings/lock icon next to the address bar to allow Notifications (or on mobile, add the standalone web app to your Home Screen), then try again. In-app reminder pop-ups and scheduled check-in banners still work automatically.';
  };

  const handleToggleNotifications = async () => {
    setStatusMessage(null);

    if (reminderSettings.notificationsEnabled) {
      onUpdateReminderSettings({
        ...reminderSettings,
        notificationsEnabled: false,
      });
      setStatusMessage('Browser notifications paused. In-app reminder pop-ups remain active.');
      return;
    }

    const currentPerm = getBrowserPermission();
    setPermission(currentPerm);

    if (currentPerm === 'unsupported') {
      setBlockedContext('unsupported');
      setStatusMessage(buildBlockedNotice('unsupported'));
      return;
    }

    if (currentPerm === 'denied') {
      const ctx: Exclude<BlockedContext, null> = isEmbeddedFrame() ? 'iframe' : 'denied';
      setBlockedContext(ctx);
      setStatusMessage(buildBlockedNotice(ctx));
      return;
    }

    if (currentPerm === 'default') {
      try {
        const result = await Notification.requestPermission();
        setPermission(result);
        if (result !== 'granted') {
          const ctx: Exclude<BlockedContext, null> =
            result === 'denied'
              ? isEmbeddedFrame()
                ? 'iframe'
                : 'denied'
              : isEmbeddedFrame()
                ? 'iframe'
                : 'denied';
          setBlockedContext(ctx);
          setStatusMessage(buildBlockedNotice(ctx));
          return;
        }
      } catch {
        const ctx: Exclude<BlockedContext, null> = isEmbeddedFrame() ? 'iframe' : 'denied';
        setPermission(getBrowserPermission());
        setBlockedContext(ctx);
        setStatusMessage(buildBlockedNotice(ctx));
        return;
      }
    }

    setPermission('granted');
    setBlockedContext(null);
    onUpdateReminderSettings({
      ...reminderSettings,
      notificationsEnabled: true,
    });
    setStatusMessage('Browser notifications enabled for scheduled times.');
  };

  const handleSendTest = async () => {
    setStatusMessage(null);
    const currentPerm = getBrowserPermission();
    setPermission(currentPerm);

    const copy = formatExternalNotificationCopy({
      kind: 'test',
      discreetMode: reminderSettings.discreetMode,
    });

    if (currentPerm === 'unsupported') {
      setBlockedContext('unsupported');
      setStatusMessage(
        `Browser push is unavailable here—lock-screen preview would read: "${copy.title}: ${copy.body}". Use Preview In-App Alert below to test in-app pop-ups.`
      );
      return;
    }

    let granted = currentPerm === 'granted';
    if (currentPerm === 'default') {
      try {
        const result = await Notification.requestPermission();
        setPermission(result);
        granted = result === 'granted';
      } catch {
        granted = false;
      }
    }

    if (!granted) {
      const ctx: Exclude<BlockedContext, null> = isEmbeddedFrame() ? 'iframe' : 'denied';
      setBlockedContext(ctx);
      setStatusMessage(
        `Browser push permission is blocked here—discreet preview would read: "${copy.title}: ${copy.body}". In-app reminder pop-ups still work automatically, or click Preview In-App Alert.`
      );
      return;
    }

    try {
      new Notification(copy.title, {
        body: copy.body,
        tag: 'rithm-test-notification',
      });
      setBlockedContext(null);
      setStatusMessage(`Test notification sent: "${copy.title}: ${copy.body}"`);
    } catch {
      const ctx: Exclude<BlockedContext, null> = isEmbeddedFrame() ? 'iframe' : 'denied';
      setBlockedContext(ctx);
      setStatusMessage(
        `Embedded/browser context blocked firing the OS alert directly. Preview would read: "${copy.title}: ${copy.body}". Open as a standalone tab or Home Screen app for OS alerts, or use Preview In-App Alert.`
      );
    }
  };

  const previewCopy = formatExternalNotificationCopy({
    kind: 'evening',
    discreetMode: reminderSettings.discreetMode,
  });

  const milestonePreviewCopy = formatExternalNotificationCopy({
    kind: 'milestone',
    discreetMode: reminderSettings.discreetMode,
    milestoneLabel: 'Anniversary',
    daysUntil: 3,
  });

  const isPushBlocked =
    permission === 'denied' ||
    permission === 'unsupported' ||
    blockedContext !== null;

  return (
    <div className="space-y-5">
      <div className={`rounded-xl border p-4 space-y-3 ${theme.subCardClass}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            {reminderSettings.notificationsEnabled && permission === 'granted' ? (
              <Bell className={`mt-0.5 h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
            ) : (
              <BellOff className={`mt-0.5 h-5 w-5 shrink-0 ${theme.mutedText}`} aria-hidden="true" />
            )}
            <div>
              <h3 className={`text-base font-bold ${theme.headingText}`}>
                Browser &amp; Device Push Alerts
              </h3>
              <p className={`mt-0.5 text-sm ${theme.mutedText}`}>
                {reminderSettings.notificationsEnabled && permission === 'granted'
                  ? 'Active while Rithm is open in a browser tab or installed app.'
                  : 'Off by default. Turn on for timed Web Notification alerts.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleNotifications}
            aria-pressed={reminderSettings.notificationsEnabled && permission === 'granted'}
            className={`min-h-[42px] shrink-0 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              reminderSettings.notificationsEnabled && permission === 'granted'
                ? theme.activeChoice
                : theme.secondaryBtn
            }`}
          >
            {reminderSettings.notificationsEnabled && permission === 'granted'
              ? 'Turn Off'
              : 'Turn On'}
          </button>
        </div>

        <p className={`text-xs ${theme.mutedText}`}>
          Browser permission:{' '}
          <span className={`font-semibold ${theme.headingText}`}>
            {permission === 'granted'
              ? 'Allowed'
              : permission === 'denied'
                ? 'Blocked in browser / preview'
                : permission === 'unsupported'
                  ? 'Not supported in this window'
                  : 'Not requested yet'}
          </span>
        </p>

        {(blockedContext || statusMessage) && (
          <div
            role="status"
            className={`rounded-lg border p-3.5 text-sm leading-relaxed space-y-2 ${
              isPushBlocked
                ? theme.isDark
                  ? 'border-amber-500/40 bg-amber-950/30 text-amber-100'
                  : 'border-amber-300 bg-amber-50/90 text-amber-950'
                : `${theme.cardClass} ${theme.bodyText}`
            }`}
          >
            <div className="flex items-start gap-2">
              {isPushBlocked && (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <p>{statusMessage ?? buildBlockedNotice(blockedContext!)}</p>
            </div>

            {isPushBlocked && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onPreviewInAppNudge}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
                >
                  <Sparkles className={`h-3.5 w-3.5 ${theme.accentText}`} aria-hidden="true" />
                  <span>Preview In-App Alert</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className={`border-t pt-5 space-y-3 ${theme.dividerClass}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <EyeOff className={`mt-0.5 h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
            <div>
              <h3 className={`text-base font-semibold ${theme.headingText}`}>
                Privacy-First Discreet Mode
              </h3>
              <p className={`mt-0.5 text-sm ${theme.mutedText}`}>
                {lifeStage === 'postmenopause'
                  ? 'Hides personal check-in and milestone details on lock screens and desktop pop-ups.'
                  : 'Hides cycle details and milestone names on lock screens and desktop pop-ups.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateReminderSettings({
                ...reminderSettings,
                discreetMode: !reminderSettings.discreetMode,
              })
            }
            aria-pressed={reminderSettings.discreetMode}
            className={`min-h-[42px] shrink-0 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              reminderSettings.discreetMode
                ? theme.activeChoice
                : theme.secondaryBtn
            }`}
          >
            {reminderSettings.discreetMode ? 'Discreet: ON' : 'Full Details'}
          </button>
        </div>

        <div className={`rounded-lg border p-3.5 text-sm ${theme.subCardClass}`}>
          <p className={`text-xs font-semibold ${theme.mutedText}`}>
            Lock-screen preview ({reminderSettings.discreetMode ? 'Discreet' : 'Full Details'})
          </p>
          <p className={`mt-1 font-semibold ${theme.headingText}`}>
            {previewCopy.title}: <span className="font-normal">{previewCopy.body}</span>
          </p>
          <p className={`mt-1 text-xs ${theme.mutedText}`}>
            Milestone alert: &ldquo;{milestonePreviewCopy.body}&rdquo;
          </p>
        </div>
      </div>

      <div className={`border-t pt-5 space-y-3 ${theme.dividerClass}`}>
        <h3 className={`text-base font-semibold ${theme.headingText}`}>
          Custom Reminder Schedule
        </h3>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="rem-morning"
              className={`block text-sm font-medium ${theme.bodyText}`}
            >
              Morning Check-In
            </label>
            <input
              id="rem-morning"
              type="time"
              value={reminderSettings.morningTime}
              onChange={(e) =>
                onUpdateReminderSettings({
                  ...reminderSettings,
                  morningTime: e.target.value || '09:00',
                })
              }
              className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 font-mono text-sm focus:outline-none tabular-nums ${theme.inputClass}`}
            />
          </div>

          <div>
            <label
              htmlFor="rem-afternoon"
              className={`block text-sm font-medium ${theme.bodyText}`}
            >
              Afternoon Check-In
            </label>
            <input
              id="rem-afternoon"
              type="time"
              value={reminderSettings.afternoonTime}
              onChange={(e) =>
                onUpdateReminderSettings({
                  ...reminderSettings,
                  afternoonTime: e.target.value || '14:30',
                })
              }
              className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 font-mono text-sm focus:outline-none tabular-nums ${theme.inputClass}`}
            />
          </div>

          <div>
            <label
              htmlFor="rem-evening"
              className={`block text-sm font-medium ${theme.bodyText}`}
            >
              Evening Check-In
            </label>
            <input
              id="rem-evening"
              type="time"
              value={reminderSettings.eveningTime}
              onChange={(e) =>
                onUpdateReminderSettings({
                  ...reminderSettings,
                  eveningTime: e.target.value || '19:30',
                })
              }
              className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 font-mono text-sm focus:outline-none tabular-nums ${theme.inputClass}`}
            />
          </div>

          <div>
            <label
              htmlFor="rem-milestone"
              className={`block text-sm font-medium ${theme.bodyText}`}
            >
              {lifeStage === 'standard'
                ? 'Milestone & Phase Shift Alerts'
                : 'Milestone Alerts'}
            </label>
            <input
              id="rem-milestone"
              type="time"
              value={reminderSettings.milestoneShiftTime}
              onChange={(e) =>
                onUpdateReminderSettings({
                  ...reminderSettings,
                  milestoneShiftTime: e.target.value || '10:00',
                })
              }
              className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 font-mono text-sm focus:outline-none tabular-nums ${theme.inputClass}`}
            />
          </div>
        </div>
      </div>

      <div className={`border-t pt-5 space-y-3 ${theme.dividerClass}`}>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={onPreviewInAppNudge}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${theme.primaryBtn}`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Preview In-App Alert</span>
          </button>

          <button
            type="button"
            onClick={handleSendTest}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
          >
            <Send className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
            <span>Send Test Notification</span>
          </button>
        </div>

        <div className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-sm leading-relaxed ${theme.subCardClass} ${theme.bodyText}`}>
          <Smartphone className={`mt-0.5 h-4 w-4 shrink-0 ${theme.accentText}`} aria-hidden="true" />
          <p>
            In-app reminder pop-ups and scheduled check-in banners work automatically whenever Rithm is open. On iPhone (iOS Safari) or Android, adding Rithm to your Home Screen (Share → Add to Home Screen) enables standalone lock-screen alerts and quick 1-tap check-ins.
          </p>
        </div>
      </div>
    </div>
  );
}

