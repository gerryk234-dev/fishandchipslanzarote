// Deliberately parse only complete calendar statements. Never pass park HTML to the site.
const months = {
  es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
  en: 'january february march april may june july august september october november december'
};
const weekdays = {
  es: 'domingo lunes martes miercoles jueves viernes sabado',
  en: 'sunday monday tuesday wednesday thursday friday saturday'
};
function check(ok) { if (!ok) throw Error('unrecognized-calendar'); }
function clean(html) {
  return html.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&iacute;/gi,'i')
    .replace(/&eacute;/gi,'e').replace(/&aacute;/gi,'a').normalize('NFD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/\s+/g,' ').trim();
}
function parseDate(day,month,lang) {
  const m=months[lang].split(' ').indexOf(month)+1;
  const iso='2027-'+String(m).padStart(2,'0')+'-'+day.padStart(2,'0');
  check(m && Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso+'T'));
  return iso;
}
function parseRule(rule,lang) {
  const week=weekdays[lang].split(' ');
  let days=[0,1,2,3,4,5,6], hours='';
  const times=rule.match(/\b(?:de|from) (\d{1,2}:\d\d) (?:a|to) (\d{1,2}:\d\d)\b/);
  if(times){
    const pair=times.slice(1).map(t=>t.padStart(5,'0'));
    check(pair.every(t=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)) && pair[0]<pair[1]);
    hours=pair.join('–');
    rule=rule.replace(times[0],'').replace(/\s+,/,',').trim();
  }
  if(!/^(?:todos los dias|cada dia|every day|daily)$/.test(rule)){
    const parts=rule.split(/,?\s+(?:cerrado (?:los )?|closed (?:on )?)/);
    const span=parts[0].match(/^(?:de |from )?([a-z]+) (?:a|to) ([a-z]+)$/);
    check(span && parts.length<=2);
    const a=week.indexOf(span[1]), b=week.indexOf(span[2]);
    check(a>=0 && b>=0);
    days=days.filter(n=>a<=b ? n>=a && n<=b : n>=a || n<=b);
    if(parts.length===2){
      const closed=parts[1].split(/, | y | and /).map(d=>week.indexOf(lang==='en'?d.replace(/s$/,''):d));
      check(closed.every(n=>n>=0 && !days.includes(n)) && new Set([...days,...closed]).size===7);
    }
  }
  return {days,hours};
}
export function readCalendar(html,lang) {
  const pages=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  const headers=[...pages.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)]
    .filter(m=>/^(?:calendario|horarios?|schedule|calendar|opening hours)\b/.test(clean(m[1])));
  check(headers.length===1);
  const h=headers[0], title=clean(h[1]);
  const block=pages.slice(h.index+h[0].length).split(/<h[1-6]\b|<div[^>]*class=["']block calendar\b/i)[0];
  const lines=block.split(/<\/p>|<br\s*\/?>|<\/li>/i).map(clean).filter(Boolean);
  if(!/\b2027\b/.test([title,...lines].join(' ')))return null;
  check(!/\b20(?!27)\d\d\b/.test([title,...lines].join(' ')));
  let dated=/^(?:calendario|horarios?|schedule|calendar|opening hours)(?: de| for| temporada| season)?\s*[:–-]?\s*2027$/.test(title);
  if(/^(?:(?:temporada|season) )?2027:?$/.test(lines[0])){ dated=true; lines.shift(); }
  check(lines.length>0 && lines.length<=24);
  let previous='';
  return lines.map(line=>{
    check(dated || /\b2027\b/.test(line));
    const text=line.replace(/(?: de|,)? 2027\b/g,'').replace(/\s*\.$/,'');
    const match=lang==='es' ?
      text.match(/^del (\d{1,2}) de ([a-z]+) al (\d{1,2}) de ([a-z]+)\s*[:,]?\s+abierto (.+)$/) :
      text.match(/^from ([a-z]+) (\d{1,2}) to ([a-z]+) (\d{1,2})\s*[:,]?\s+open (.+)$/);
    check(match);
    const [,a,b,c,d,rule]=match;
    const start=lang==='es'?parseDate(a,b,lang):parseDate(b,a,lang);
    const end=lang==='es'?parseDate(c,d,lang):parseDate(d,c,lang);
    check(start>previous && end>=start);
    previous=end;
    return {start,end,...parseRule(rule,lang)};
  });
}
export function confirmedSeason(es,en) {
  const a=readCalendar(es,'es'), b=readCalendar(en,'en');
  if(!a && !b)return null;
  if(JSON.stringify(a)!==JSON.stringify(b))throw Error('calendar-mismatch');
  check(openDays(a).length>0);
  return a;
}
export function openDays(season=[]) {
  const result=[];
  for(const {start,end,days,hours} of season){
    check([start,end].every(d=>/^2027-\d\d-\d\d$/.test(d) && new Date(d).toISOString().startsWith(d)));
    check(Array.isArray(days) && days.every(n=>Number.isInteger(n)&&n>=0&&n<=6));
    check(hours==='' || /^\d\d:\d\d–\d\d:\d\d$/.test(hours));
    for(let n=Date.parse(start);n<=Date.parse(end);n+=86400000){
      const d=new Date(n);
      if(days.includes(d.getUTCDay()))result.push(d.toISOString().slice(0,10));
    }
  }
  return result;
}
export function seasonText(season,lang) {
  openDays(season);
  const date=d=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'long'}).format(new Date(d));
  const day=n=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday:'long'}).format(new Date(Date.UTC(2027,0,3+n)));
  const title={es:'Apertura en 2027',en:'Opening dates in 2027',de:'Öffnungstage 2027'}[lang];
  return title+'. '+season.map(({start,end,days,hours})=>{
    const week=days.length===7 ? {es:'todos los días',en:'daily',de:'täglich'}[lang] :
      new Intl.ListFormat(lang).format([1,2,3,4,5,6,0].filter(n=>days.includes(n)).map(day));
    return date(start)+' – '+date(end)+', '+week+(hours?', '+hours:'')+'.';
  }).join(' ');
}
