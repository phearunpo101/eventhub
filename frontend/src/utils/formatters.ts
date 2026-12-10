export function formatEventDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatEventTime(timeStr: string): string {
  const [hoursStr, minutesStr] = timeStr.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeStr;

  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${String(minutes).padStart(2, '0')} ${period}`;
}

export function formatPrice(priceStr: string | number): string {
  const value = Number(priceStr);
  if (Number.isNaN(value) || value === 0) return 'Free';
  return `$${value.toFixed(2)}`;
}

export function isPastEvent(dateStr: string): boolean {
  const [year, month, day] = dateStr.split('-').map(Number);
  const eventDate = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return eventDate < today;
}

export function getSeatStatusLabel(availableSeats: number, capacity: number): string {
  if (availableSeats <= 0) return 'Sold out';
  if (availableSeats <= Math.max(5, Math.ceil(capacity * 0.1))) {
    return `Only ${availableSeats} left`;
  }
  return `${availableSeats} seats available`;
}
