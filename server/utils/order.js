export const calculateOrderAmount = (finalPrice, quantity) =>
  Number((Number(finalPrice) * Number(quantity)).toFixed(2));

export const getNextOrderStatus = (currentStatus, nextStatus) => {
  const lifecycle = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
  const currentIndex = lifecycle.indexOf(currentStatus);
  const nextIndex = lifecycle.indexOf(nextStatus);
  if (nextStatus !== 'Cancelled' && (currentIndex < 0 || nextIndex !== currentIndex + 1)) {
    return null;
  }
  if (nextStatus === 'Cancelled' && ['Shipped', 'Delivered'].includes(currentStatus)) {
    return null;
  }
  return nextStatus;
};
