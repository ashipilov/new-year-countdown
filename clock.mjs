export const ZONE = 'Europe/Amsterdam';
const dayFormat = new Intl.DateTimeFormat('en-CA', {timeZone:ZONE,year:'numeric',month:'numeric',day:'numeric'});
export function newYearAt(now) {
  const p = Object.fromEntries(dayFormat.formatToParts(now).map(x=>[x.type,+x.value]));
  const year = p.month===1 && p.day===1 ? p.year : p.year+1;
  // January 1 midnight in Amsterdam is CET (UTC+01:00).
  return {year, epoch:Date.UTC(year,0,1)-3600000};
}
export function splitRemaining(ms) {
  const s=Math.max(0, Math.ceil(ms/1000));
  return {days:Math.floor(s/86400),hours:Math.floor(s/3600)%24,minutes:Math.floor(s/60)%60,seconds:s%60,total:s};
}
export function timeApiEpoch(data) {
  if(data.timeZone !== 'UTC') throw Error('Expected UTC');
  const timestamp=Date.parse(data.dateTime.replace(/(\.\d{3})\d+/, '$1')+'Z');
  if(!Number.isFinite(timestamp))throw Error('Invalid timestamp');
  return timestamp;
}
export function cloudflareEpoch(body) {
  const match=body.match(/^ts=(\d+(?:\.\d+)?)$/m);
  if(!match)throw Error('Invalid timestamp');
  const ts=Number(match[1])*1000;
  if(!Number.isFinite(ts)) throw Error('Invalid timestamp');
  return ts;
}
