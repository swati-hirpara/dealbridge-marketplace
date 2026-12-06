import Notification from '../models/Notification.js';

export const createNotification = async ({ userId, type, title, message, link = '/' }) => {
  try {
    if (!userId) return null;
    return await Notification.create({ userId, type, title, message, link });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
};

export const generateCode = (prefix) => {
  const random = Math.floor(1000 + Math.random() * 9000);
  const stamp = Date.now().toString().slice(-4);
  return `${prefix}-${stamp}${random}`;
};
