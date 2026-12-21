import { profileUrl } from './profileUrl';
const getId = (value) => String(value?._id || value?.id || value || '');

export function getNotificationDestination(notification) {
  if (!notification) return null;

  if (notification.targetType === 'event' || notification.type?.startsWith('event_')) {
    const eventId =
      getId(notification.eventId) ||
      getId(notification.targetId);
    if (!eventId) return null;
    if (notification.type === 'event_judge_invite') {
      return `/events/${encodeURIComponent(eventId)}?judgeInvite=1`;
    }
    if (notification.type === 'event_result') {
      return `/events/${encodeURIComponent(eventId)}#results`;
    }
    return `/events/${encodeURIComponent(eventId)}`;
  }

  const targetId = getId(notification.targetId);

  if (notification.targetType === 'profile') {
    return notification.sender ? profileUrl(notification.sender) : (targetId ? profileUrl(targetId) : null);
  }

  if (notification.targetType === 'post' && targetId) {
    const query = new URLSearchParams();
    if (notification.commentId) {
      query.set('commentId', getId(notification.commentId));
    }
    if (notification.replyId) {
      query.set('replyId', getId(notification.replyId));
    }
    const search = query.toString();
    return `/post/${encodeURIComponent(targetId)}${search ? `?${search}` : ''}`;
  }

  if (notification.targetType === 'job' && targetId) {
    return `/job/${encodeURIComponent(targetId)}`;
  }

  if (notification.type === 'follow') {
    return notification.sender ? profileUrl(notification.sender) : null;
  }

  return null;
}
