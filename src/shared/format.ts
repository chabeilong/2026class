function normalizeSeconds(totalSeconds: number): number {
  if (!Number.isFinite(totalSeconds)) {
    return 0;
  }
  return Math.max(0, Math.floor(totalSeconds));
}

export function formatDuration(totalSeconds: number): string {
  const seconds = normalizeSeconds(totalSeconds);
  const totalMinutes = Math.floor(seconds / 60);

  if (totalMinutes >= 60) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes === 0 ? `${hours} 小时` : `${hours} 小时 ${minutes} 分钟`;
  }

  if (totalMinutes >= 1) {
    return `${totalMinutes} 分钟`;
  }

  return seconds > 0 ? '不到 1 分钟' : '0 分钟';
}

export function formatCountdown(totalSeconds: number): string {
  const seconds = normalizeSeconds(totalSeconds);
  const minutes = Math.floor(seconds / 60);
  const restSeconds = seconds % 60;
  const minuteText = String(minutes).padStart(2, '0');
  const secondText = String(restSeconds).padStart(2, '0');
  return `${minuteText}:${secondText}`;
}
