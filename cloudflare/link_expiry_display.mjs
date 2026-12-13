// Presentation only: expiry enforcement continues to use the original hours.
export function linkExpiryDisplay(hours, language = 'th') {
  const value = Number(hours);
  const safe = Number.isFinite(value) && value >= 0 ? value : 48;
  if (safe === 0) return language === 'en' ? 'Link has no expiry.' : 'ลิงก์ไม่มีวันหมดอายุ';
  const divisor = safe >= 720 ? 720 : safe >= 24 ? 24 : 1;
  const count = Math.round(safe / divisor);
  const approximate = divisor === 720 || count * divisor !== safe;
  const en = language === 'en';
  const number = count.toLocaleString(en ? 'en-GB' : 'th-TH');
  const unit = divisor === 720 ? (en ? 'month' : 'เดือน')
    : divisor === 24 ? (en ? 'day' : 'วัน') : (en ? 'hour' : 'ชั่วโมง');
  const duration = `${number} ${unit}${en && count !== 1 ? 's' : ''}`;
  return en ? `Link expires ${approximate ? 'approximately ' : ''}${duration} after check-out.`
    : `ลิงก์หมดอายุ${approximate ? 'ประมาณ' : 'ภายใน'} ${duration}หลังเช็กเอาต์`;
}
