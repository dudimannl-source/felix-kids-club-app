"use strict";
/* Felix Kids Club – Echtbetrieb. Keine Demo-Daten, kein lokaler Daten-Fallback.
   Daten ausschließlich aus Supabase (Auth + REST + Storage).
   localStorage: nur Anmeldesitzung + Anzeige-Einstellungen. */
var CFG=window.FELIX_SUPABASE_CONFIG||{};
var SUPA_URL=(CFG.url||"").replace(/\/+$/,""),SUPA_KEY=CFG.publishableKey||CFG.anonKey||"";
var SESSION_KEY="felix-supabase-session",PREF_KEY="felix-prefs";
["felixKidsClubAppV3","felix-club-app-v1","felix-club-queue","felix-club-reminders","felix-papierkram-v1"].forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});
function el(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function today(){try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin"}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}}
function fmtDate(v){if(!v)return"";var d=new Date(v);return isNaN(d)?String(v):d.toLocaleString("de-DE",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});}
function empty(t){return '<p class="small">'+esc(t||"Noch keine Einträge.")+"</p>";}
var prefs={language:"de",dark:false,large:false,push:false,easy:false,quietFrom:"21:00",quietTo:"07:00"};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(PREF_KEY)||"{}"));}catch(e){}
function savePrefs(){try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){}}
var session=null,profile=null,data={},loadErrors={};
try{session=JSON.parse(localStorage.getItem(SESSION_KEY)||"null");}catch(e){}
function setSession(s){session=s;try{if(s)localStorage.setItem(SESSION_KEY,JSON.stringify(s));else localStorage.removeItem(SESSION_KEY);}catch(e){}}
/* Alle Mitarbeiter sind ehrenamtlich: keine getrennte Ehrenamt-Rolle.
   "ehrenamt" ist nur noch Alt-Wert alter Konten und wird wie
   "mitarbeiter" behandelt (SQL-Block v27 wandelt ihn um). */
var ROLE_NAMES={kind:"Kind ab 11",eltern:"Eltern",betreuer:"Betreuer / Wohngruppe",mitarbeiter:"Ehrenamtliche/r Mitarbeiter/in",monika:"Monika · ehrenamtliche Mitarbeiterin Nachhilfe",micha:"Micha · ehrenamtlicher Mitarbeiter Organisation",admin:"Leitung / Admin",ehrenamt:"Ehrenamtliche/r Mitarbeiter/in",praktikant:"Praktikant"};
function roleName(r){return ROLE_NAMES[r]||r||"Nicht eingeloggt";}
function role(){return profile&&profile.status==="approved"?profile.role:null;}
function isStaff(){return["mitarbeiter","ehrenamt","monika","micha","admin"].indexOf(role())>=0;}
function isAdmin(){return role()==="admin";}
function isDustinProfile(p){return !!(p&&String(p.display_name||"").trim().toLowerCase()==="dustin");}
function isDustin(){return isDustinProfile(profile);}
/* Schreibweise: Sybilla (mit Doppel-l). Alte Eintraege mit Sybila werden erkannt und als Sybilla angezeigt. */
function isSybillaName(n){var s=String(n||"").trim().toLowerCase();return s==="sybilla"||s==="sybila";}
function fixSybilla(n){return isSybillaName(n)?"Sybilla":n;}
/* Dustin ist KEINE Leitung: Co-Leitung / ehrenamtlicher Mitarbeiter.
   Nur Felix (Leitung) und Sybilla (2. Leitung) sind Leitung.
   Dustins Admin-Rechte zum Freigeben bleiben bestehen. */
function displayRoleFor(name,r){
 var dn=String(name||"").trim().toLowerCase();
 if(dn==="dustin")return "Co-Leitung / ehrenamtlicher Mitarbeiter (Admin-Rechte)";
 if(r==="admin"&&isSybillaName(dn))return "2. Leitung / Admin";
 if(r==="admin"&&dn==="felix")return "Leitung / Admin";
 return roleName(r);
}
function displayRoleName(p){
 if(!p)return "Nicht eingeloggt";
 if(isDustinProfile(p))return "Co-Leitung / ehrenamtlicher Mitarbeiter (Admin-Rechte)";
 var dn=String(p.display_name||"").trim().toLowerCase();
 if(p.role==="admin"&&isSybillaName(dn))return "2. Leitung / Admin";
 if(p.role==="admin"&&dn==="felix")return "Leitung / Admin";
 return roleName(p.role);
}
function displayClubCode(p){
 if(!p||!p.clubcard_code)return "";
 var code=canonicalClubCode(p.clubcard_code,p.role);
 if(isDustinProfile(p))code=code.replace(/^L(\d+)$/,"M$1");
 return code;
}
function childClubCode(c){
 if(!c||!c.clubcard_code)return "";
 return canonicalClubCode(c.clubcard_code);
}
/* Yvonne: ehrenamtliche Mitarbeiterin, Rolle "mitarbeiter", Bereich Mädchen-Tag (Fr 16–18). Erkennung über Anzeigename, keine eigene DB-Rolle. */
function isYvonne(){return (role()==="mitarbeiter"||role()==="ehrenamt")&&profile&&String(profile.display_name||"").trim().toLowerCase()==="yvonne";}
function uid(){return session&&session.user?session.user.id:null;}
var TEAM_FALLBACK=[
{display_name:"Felix",team_role:"Leitung",area:"Leitung & Geschenke",responsibilities:"Gesamtleitung; Geschenk bei 30 Stempeln aussuchen",permissions:"Admin/Leitung; Monatsbericht"},
{display_name:"Sybilla",team_role:"2. Leitung",area:"Leitung",responsibilities:"Vertretung der Leitung; Freigaben",permissions:"Admin/Leitung; Monatsbericht"},
{display_name:"Dustin",team_role:"Co-Leitung",area:"Co-Leitung & App",responsibilities:"Co-Leitung (ehrenamtlicher Mitarbeiter); App einrichten",permissions:"Admin-Rechte (Freigaben); Monatsbericht"},
{display_name:"Monika",team_role:"Ehrenamtliche Mitarbeiterin Nachhilfe",area:"Nachhilfe",responsibilities:"Hausaufgabenhilfe und Nachhilfe-Anfragen bearbeiten",permissions:"Ehrenamtliche Mitarbeiterin; Nachhilfe-Bereich zuständig"},
{display_name:"Micha",team_role:"Ehrenamtlicher Mitarbeiter Organisation",area:"Organisation",responsibilities:"Organisation, Termine und Aufgaben koordinieren",permissions:"Ehrenamtlicher Mitarbeiter; Organisation/Termine/Aufgaben zuständig"},
{display_name:"Yvonne",team_role:"Ehrenamtliche Mitarbeiterin Mädchen-Tag",area:"Mädchen-Tag (Fr 16–18)",responsibilities:"Mädchen-Tag jeden Freitag 16–18 Uhr betreuen und organisieren",permissions:"Ehrenamtliche Mitarbeiterin; Mädchen-Tag zuständig"}];
var TABLES=["profiles","children","events","registrations","messages","clubcard_stamps","attendance","gift_log","gift_requests","media","team_members","duty_roster","shopping_items","lost_found","documents","polls","poll_votes","staff_tasks","tutoring_bookings","creative_offers","creative_registrations","cooking_plans","lending_items","donations","emergency_alerts","weather_notes","trip_checklist_items","wish_box","consultation_days","consultation_slots","consultation_open_interests","friend_posts","tournaments","tournament_registrations","music_offers","music_registrations","parent_feedback","volunteer_requests","intern_requests","school_cooperations","sponsor_requests","help_badges","cleaning_tasks","repair_requests","first_aid_checks","festivals","child_care_info","reminders","child_private_info"];
TABLES.forEach(function(t){data[t]=[];});
function errText(status,body){var msg=(body&&(body.message||body.msg||body.error_description||body.error))||"";
 if(status===401)return"Nicht eingeloggt oder Sitzung abgelaufen. Bitte erneut einloggen.";
 if(status===403||/row-level security|permission denied/i.test(msg))return"Keine Berechtigung: Für deine Rolle nicht freigegeben. Bitte Leitung (Felix/Sybilla) und Co-Leitung Dustin fragen.";
 if(status===409||/duplicate|unique/i.test(msg))return"Dieser Eintrag existiert bereits (z. B. schon angemeldet oder heute schon gestempelt).";
 if(status===404)return"Nicht gefunden.";
 return msg?("Fehler: "+msg):("Fehler (HTTP "+status+").");}
function api(path,opts){opts=opts||{};
 var attempt=function(){
  var h={"apikey":SUPA_KEY,"Content-Type":"application/json","Authorization":"Bearer "+((session&&session.access_token)||SUPA_KEY)};
  if(opts.prefer)h.Prefer=opts.prefer;
  var ctrl=window.AbortController?new AbortController():null;
  var timer=ctrl?setTimeout(function(){ctrl.abort();},20000):null;
  return fetch(SUPA_URL+path,{method:opts.method||"GET",headers:h,signal:ctrl?ctrl.signal:undefined,body:opts.body?JSON.stringify(opts.body):undefined})
  .then(function(r){if(timer)clearTimeout(timer);return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null;}catch(e){}
   if(!r.ok){var err=new Error(errText(r.status,j||{message:t}));err.status=r.status;throw err;}return j;});})
  .catch(function(e){if(timer)clearTimeout(timer);
   if(e&&e.name==="AbortError")throw new Error("Zeitüberschreitung. Internet prüfen und erneut versuchen.");
   if(/Failed to fetch|NetworkError/i.test(e.message))throw new Error("Keine Verbindung. Internet prüfen.");throw e;});
 };
 return attempt().catch(function(e){
  if(e&&e.status===401&&session&&session.refresh_token&&path.indexOf("/auth/v1/")!==0&&!opts._retried){
   opts._retried=true;
   return refreshSession().then(function(ok){if(!ok)throw e;return api(path,opts);});
  }
  throw e;});
}
function rest(t,q){return api("/rest/v1/"+t+(q?"?"+q:""));}
var NO_SELECT=["donations","parent_feedback","volunteer_requests","intern_requests","sponsor_requests"];
function insert(t,row){var minimal=NO_SELECT.indexOf(t)>=0;return api("/rest/v1/"+t,{method:"POST",body:row,prefer:minimal?"return=minimal":"return=representation"}).then(function(r){return Array.isArray(r)?r[0]:r;});}
function update(t,id,patch,key){return api("/rest/v1/"+t+"?"+(key||"id")+"=eq."+encodeURIComponent(id),{method:"PATCH",body:patch,prefer:"return=representation"}).then(function(r){if(Array.isArray(r)&&!r.length)throw new Error("Nicht gespeichert: Eintrag nicht gefunden, keine Berechtigung oder schon vergeben. Bitte neu laden.");return r;});}
function removeRow(t,id,key){return api("/rest/v1/"+t+"?"+(key||"id")+"=eq."+encodeURIComponent(id),{method:"DELETE",prefer:"return=representation"}).then(function(r){if(Array.isArray(r)&&!r.length)throw new Error("Nicht gelöscht: keine Berechtigung oder Eintrag schon weg.");return r;});}
function upsert(t,row,conflict){return api("/rest/v1/"+t+"?on_conflict="+encodeURIComponent(conflict),{method:"POST",body:row,prefer:"resolution=merge-duplicates,return=representation"});}
function loadTable(t){var ord=["clubcard_stamps","child_care_info"].indexOf(t)>=0?"updated_at":(t==="gift_log"?"given_at":"created_at");return rest(t,"select=*&order="+ord+".desc&limit=1000").then(function(r){data[t]=Array.isArray(r)?r:[];delete loadErrors[t];}).catch(function(e){data[t]=[];loadErrors[t]=e.message;});}
function loadAll(){if(!session||!profile||profile.status!=="approved"){render();return Promise.resolve();}
 return Promise.all(TABLES.map(loadTable)).then(render);}
function loadProfile(){if(!session||!uid()){profile=null;render();return Promise.resolve();}
 return rest("profiles","select=*&id=eq."+encodeURIComponent(uid()))
 .then(function(r){profile=r&&r[0]?r[0]:null;return loadAll();})
 .catch(function(e){profile=null;render();if(el("authInfo"))el("authInfo").textContent=e.message;});}
function refreshSession(){if(!session||!session.refresh_token)return Promise.resolve(false);
 return api("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:session.refresh_token}})
 .then(function(s){setSession(s);return true;}).catch(function(){setSession(null);profile=null;return false;});}
function childName(id){var c=data.children.filter(function(x){return x.id===id;})[0];return c?c.first_name:"Kind";}
function profileName(id){var p=data.profiles.filter(function(x){return x.id===id;})[0];return p?p.display_name:"";}
function stampsOf(id){var s=data.clubcard_stamps.filter(function(x){return x.child_id===id;})[0];return s?s.stamps||0:0;}
var STAMP_EMOJIS=["⭐","🌈","🎈","⚽","🎨","🎵","🚀","🦁","🐼","🦊","🐸","🌻","🍎","🍓","🍦","⚡","🔥","💎","🎁","🏆","🎲","🧩","🎸","🚲","✈️","🌙","☀️","❤️","👑","🎉"];
function stampEmoji(n){return STAMP_EMOJIS[Math.max(1,Math.min(30,n))-1];}
/* Zeichen: NUR mittwochs und donnerstags (Offene Tür 15-18 Uhr)
   gibt es ein Zeichen / einen Stempel. An allen anderen Tagen, auch
   wenn offen ist (z. B. Mädchen-Tag Freitag), gibt es KEIN Zeichen
   und KEINEN Stempel - die Anwesenheit wird trotzdem eingetragen.
   Das Emoji hängt nur vom Besuchstag ab, nicht vom Kind oder von
   seiner Stempelnummer: Alle Kinder bekommen am selben Mi/Do
   dasselbe Zeichen; Mittwoch und Donnerstag haben je ein anderes. */
function isStampDay(dateStr){
 var m=String(dateStr||today()).match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return false;
 var dow=new Date(Date.UTC(+m[1],+m[2]-1,+m[3])).getUTCDay();
 return dow===3||dow===4; /* Mittwoch / Donnerstag = Offene Tür */
}
/* Besucher-Statistik (v46): Besucher zaehlen NUR, wenn der Club
   auf ist - Mi/Do 15-18 Uhr Offene Tuer, Fr 16-18 Uhr Maedchen-Tag
   (Europe/Berlin). Eintraege ausserhalb der Oeffnungszeiten werden
   in der Statistik nicht mitgezaehlt. Anwesenheit/Stempel bleiben
   unveraendert (Stempel weiter nur Mi/Do). */
function berlinParts(date){
 try{
  var o={},parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",weekday:"short",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);
  parts.forEach(function(p){o[p.type]=p.value;});
  var dow={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6}[o.weekday];
  return{year:+o.year,month:+o.month,day:+o.day,dow:dow,minutes:(+o.hour%24)*60+(+o.minute),
   iso:o.year+"-"+o.month+"-"+o.day};
 }catch(e){
  return{year:date.getFullYear(),month:date.getMonth()+1,day:date.getDate(),dow:date.getDay(),
   minutes:date.getHours()*60+date.getMinutes(),
   iso:date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0")};
 }
}
function clubOpening(dow){
 if(dow===3||dow===4)return{start:15,end:18,label:"Offene Tür"};
 if(dow===5)return{start:16,end:18,label:"Mädchen-Tag"};
 return null;
}
function clubStatusAt(date){
 var p=berlinParts(date||new Date()),opening=clubOpening(p.dow);
 var open=!!opening&&p.minutes>=opening.start*60&&p.minutes<opening.end*60;
 var next=null;
 for(var add=0;add<=7&&!next;add++){
  var dt=new Date(Date.UTC(p.year,p.month-1,p.day+add)),dow=dt.getUTCDay(),op=clubOpening(dow);
  if(!op)continue;
  if(add===0&&p.minutes>=op.start*60)continue; /* heute schon offen oder vorbei */
  next={year:dt.getUTCFullYear(),month:dt.getUTCMonth()+1,day:dt.getUTCDate(),dow:dow,opening:op};
 }
 return{open:open,opening:opening,parts:p,next:next};
}
function clubNextOpeningText(next){
 if(!next)return"";
 var day=["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"][next.dow];
 return day+", "+String(next.day).padStart(2,"0")+"."+String(next.month).padStart(2,"0")+"."+next.year+
  " "+next.opening.start+":00–"+next.opening.end+":00 Uhr ("+next.opening.label+")";
}
function isVisitorAttendance(a){
 /* Nur Eintraege zaehlen, die waehrend der Oeffnungszeiten
    eingetragen wurden (created_at, Europe/Berlin) und deren
    Besuchstag dazu passt. Ohne Zeitstempel kein Nachweis = 0. */
 if(!a||!a.created_at)return false;
 var d=new Date(a.created_at);if(isNaN(d))return false;
 var p=berlinParts(d),opening=clubOpening(p.dow);
 if(!opening||p.minutes<opening.start*60||p.minutes>=opening.end*60)return false;
 if(a.visit_date&&String(a.visit_date).slice(0,10)!==p.iso)return false;
 return true;
}
function visitorAttendance(){return data.attendance.filter(isVisitorAttendance);}
function stampEmojiForDate(dateStr){
 var m=String(dateStr||today()).match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return STAMP_EMOJIS[0];
 var dayNumber=Math.floor(Date.UTC(+m[1],+m[2]-1,+m[3])/86400000);
 return STAMP_EMOJIS[((dayNumber%STAMP_EMOJIS.length)+STAMP_EMOJIS.length)%STAMP_EMOJIS.length];
}
function stampDayName(dateStr){
 var m=String(dateStr||today()).match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return"heute";
 return["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"][new Date(Date.UTC(+m[1],+m[2]-1,+m[3])).getUTCDay()];
}
function stampDatesOf(childId,n){
 if(!childId||n<=0)return[];
 var dates=data.attendance.filter(function(a){return a.child_id===childId&&a.visit_date;})
  .map(function(a){return String(a.visit_date).slice(0,10);})
  .filter(function(d){return isStampDay(d);}) /* nur Mi/Do Offene Tür = Stempel */
  .filter(function(d,i,all){return all.indexOf(d)===i;})
  .sort();
 /* Die letzten n Besuchstage gehören zur aktuellen Karte. So stimmen
    die Zeichen auch nach einem Neustart der Karte nach 30 Stempeln.
    Fehlen alte Anwesenheiten, bleiben die ältesten Plätze ohne Datum. */
 dates=dates.slice(-n);
 while(dates.length<n)dates.unshift(null);
 return dates;
}
function stampEmojisOf(childId,n){
 return stampDatesOf(childId,n).map(function(d,i){return d?stampEmojiForDate(d):stampEmoji(i+1);});
}
function stampWeekHtml(){
 /* Kein Tageszeichen: Mittwoch EIN Zeichen, Donnerstag EIN anderes,
    nächste Woche wieder zwei andere Zeichen. Vorschau fürs Team,
    damit der richtige Stempel für die analoge Karte bereitliegt. */
 var base=new Date(today()+"T12:00:00"),dow=base.getDay();
 var monday=new Date(base);monday.setDate(base.getDate()-((dow+6)%7));
 function iso(dt){return dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");}
 function wedThu(offset){var w=new Date(monday);w.setDate(monday.getDate()+2+offset);var t=new Date(monday);t.setDate(monday.getDate()+3+offset);
  return "Mi "+iso(w).slice(8,10)+"."+iso(w).slice(5,7)+". "+stampEmojiForDate(iso(w))+" · Do "+iso(t).slice(8,10)+"."+iso(t).slice(5,7)+". "+stampEmojiForDate(iso(t));}
 return '<br><span class="small">Diese Woche: <b>'+wedThu(0)+'</b><br>Nächste Woche: <b>'+wedThu(7)+'</b> (wieder andere Zeichen)</span>';
}
function todayStampHtml(){
 var d=today(),day=stampDayName(d);
 if(!isStampDay(d))
  return '<div class="today-stamp"><span><b>Heute ('+esc(day)+') kein Zeichen und kein Stempel.</b><br><span class="small">Ein Zeichen gibt es nur mittwochs und donnerstags bei der Offenen Tür (15–18 Uhr) – Mittwoch ein Zeichen, Donnerstag ein anderes, nächste Woche wieder andere. An anderen Tagen wird nur die Anwesenheit eingetragen.</span>'+stampWeekHtml()+'</span></div>';
 return '<div class="today-stamp"><span class="today-stamp-emoji" aria-hidden="true">'+stampEmojiForDate(d)+'</span><span><b>Zeichen '+esc(day)+' (Offene Tür): '+stampEmojiForDate(d)+'</b><br><span class="small">Alle Kinder bekommen an diesem '+esc(day)+' dasselbe Zeichen auf die analoge Clubkarte.</span>'+stampWeekHtml()+'</span></div>';
}
function renderTodayStamp(){
 ["todayStampQr","todayStampCard"].forEach(function(id){var box=el(id);if(box)setHtml(box,todayStampHtml());});
}
function stampRow(n,childId){
 var dates=stampDatesOf(childId,n),emojis=stampEmojisOf(childId,n);
 var h='<div class="stamp-row" aria-label="'+n+' von 30 Stempeln">';
 for(var i=1;i<=30;i++)h+='<span class="stamp-mini'+(i<=n?" on":"")+'" title="Stempel '+i+(i<=n&&dates[i-1]?" · "+stampDayName(dates[i-1])+" "+dates[i-1]:"")+'">'+(i<=n?emojis[i-1]:"·")+"</span>";
 return h+"</div>";
}

var NAV_BY_ROLE={
 kind:["home","myCardView","teamView","eventsView","chatView","cardView","mediaView","clubView","discoverView","settingsView"],
 eltern:["home","paperFormView","myCardView","teamView","eventsView","membersView","chatView","cardView","mediaView","clubView","discoverView","settingsView"],
 betreuer:["home","paperFormView","myCardView","teamView","eventsView","membersView","chatView","cardView","mediaView","clubView","discoverView","settingsView"],
 mitarbeiter:["home","myCardView","printCardsView","paperRegsView","paperFormView","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],
 monika:["home","myCardView","printCardsView","paperRegsView","paperFormView","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],
 micha:["home","myCardView","printCardsView","paperRegsView","paperFormView","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],
 admin:["home","myCardView","printCardsView","paperRegsView","paperFormView","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],
 ehrenamt:["home","myCardView","printCardsView","paperRegsView","paperFormView","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],
 praktikant:["home","myCardView","teamView","eventsView","chatView","moreView","clubView","discoverView","settingsView"]};
var TILES={
 kind:[["🪪","Meine Clubkarte","myCardView","myCardBox"],["🧑‍🤝‍🧑","Freunde","discoverView","friendsCard"],["📅","Termine","eventsView","events"],["🍽️","Was gibt es zu essen?","clubView","cookingCard"],["💬","Chat","chatView","messages"],["🌈","Freunde & Spiele","discoverView","friendsCard"],["📷","Fotos","mediaView","gallery"],["🎨","Angebote","clubView","tutorList"]],
 eltern:[["🪪","Meine Clubkarte","myCardView","myCardBox"],["👨‍👩‍👧","Mein Kind","membersView","members"],["📅","Termine & Anmeldung","eventsView","events"],["🍽️","Was gibt es zu essen?","clubView","cookingCard"],["💬","Nachrichten","chatView","messages"],["🎨","Angebote & Sprechtag","clubView","sprechtagList"],["🧑‍🤝‍🧑","Team","teamView","teamList"],["🌈","Freunde","discoverView","friendsCard"]],
 betreuer:[["🪪","Meine Clubkarte","myCardView","myCardBox"],["🏠","Zugeordnete Kinder","membersView","members"],["📅","Termine","eventsView","events"],["💬","Nachrichten","chatView","messages"],["🗣️","Sprechtag","clubView","sprechtagList"],["🧑‍🤝‍🧑","Team kontaktieren","teamView","teamList"],["🌈","Freunde","discoverView","friendsCard"]],
 monika:[["🪪","Meine Clubkarte","myCardView","myCardBox"],["📷","QR scannen","qrView","qrScan"],["🖨️","Clubkarten drucken","printCardsView","printCardsCard"],["📝","Ausgefüllte Anmeldungen","paperRegsView","paperRegsCard"],["📚","Nachhilfe-Anfragen","clubView","tutorList"],["👥","Mitglieder","membersView","members"],["💬","Chat & Moderation","chatView","moderation"],["✅","Aufgaben","moreView","tasks"],["📅","Termine","eventsView","events"]],
 micha:[["🪪","Meine Clubkarte","myCardView","myCardBox"],["📷","QR scannen","qrView","qrScan"],["🖨️","Clubkarten drucken","printCardsView","printCardsCard"],["📝","Ausgefüllte Anmeldungen","paperRegsView","paperRegsCard"],["📌","Organisation & Aufgaben","moreView","tasks"],["📅","Termine","eventsView","events"],["👥","Mitglieder","membersView","members"],["💬","Chat & Moderation","chatView","moderation"],["🧑‍🏫","Dienstplan","moreView","dutyList"]],
 admin:[["🪪","Meine Clubkarte","myCardView","myCardBox"],["📷","QR scannen","qrView","qrScan"],["🖨️","Clubkarten drucken","printCardsView","printCardsCard"],["📝","Ausgefüllte Anmeldungen","paperRegsView","paperRegsCard"],["🛡️","Freigaben","settingsView","accountsSection"],["👥","Mitglieder","membersView","members"],["🎁","Geschenke","cardView","giftTasks"],["✅","Aufgaben","moreView","tasks"],["📊","Monatsbericht","clubView","monthlyReport"],["🧑‍🤝‍🧑","Team","teamView","teamList"],["🌈","Freunde & Spiele","discoverView","friendsCard"]]};
TILES.mitarbeiter=[["🪪","Meine Clubkarte","myCardView","myCardBox"],["📷","QR scannen","qrView","qrScan"],["🖨️","Clubkarten drucken","printCardsView","printCardsCard"],["📝","Ausgefüllte Anmeldungen","paperRegsView","paperRegsCard"],["👥","Mitglieder","membersView","members"],["✅","Aufgaben","moreView","tasks"],["💬","Chat & Moderation","chatView","moderation"],["🎨","Angebote","clubView","tutorList"],["📅","Termine","eventsView","events"],["🌈","Freunde & Spiele","discoverView","friendsCard"]];
TILES.yvonne=[["🪪","Meine Clubkarte","myCardView","myCardBox"],["👧","Mädchen-Tag Fr 16–18","eventsView","events"],["📷","QR scannen","qrView","qrScan"],["🖨️","Clubkarten drucken","printCardsView","printCardsCard"],["📝","Ausgefüllte Anmeldungen","paperRegsView","paperRegsCard"],["👥","Mitglieder","membersView","members"],["✅","Aufgaben","moreView","tasks"],["💬","Chat & Moderation","chatView","moderation"],["🎨","Angebote","clubView","tutorList"]];
TILES.ehrenamt=TILES.mitarbeiter;
/* v75 Sortierung: Clubkarte, Essen und Feedback stehen als eigene
   Karten auf der Startseite – keine Doppel-Kacheln bei "Wichtig". */
Object.keys(TILES).forEach(function(k){TILES[k]=TILES[k].filter(function(t){return t[2]!=="myCardView"&&t[3]!=="cookingCard"&&t[3]!=="feedbackCard";});});TILES.praktikant=[["✅","Aufgaben & Dienstplan","moreView","tasks"],["📅","Termine","eventsView","events"],["💬","Team-Chat","chatView","messages"],["🧑‍🤝‍🧑","Team","teamView","teamList"],["🍽️","Essen","clubView","cookingCard"],["🎨","Malvorlagen & Basteln","discoverView","pictureCard"]];

var AREA_SEARCH=[
 ["🪪 Meine Clubkarte","myCardView","myCardBox","meine clubkarte ausweis karte drucken qr code leitung01 mitarbeiter01 kind01 eltern01",0],
 ["👤 Mein Konto","settingsView","authCard","konto mein konto logout abmelden profil freigaben",0],
 ["🛡️ Freigaben","settingsView","accountsSection","freigabe freigeben konto konten wartend admin leitung",1],
 ["🎁 Geschenke","cardView","giftTasks","geschenk 30 stempel felix",0],
 ["📊 Monatsbericht","clubView","monthlyReport","monatsbericht bericht pdf drucken",1],
 ["📚 Nachhilfe","clubView","tutorList","nachhilfe hausaufgaben monika",0],
 ["🗣️ Sprechtag","clubView","sprechtagList","sprechtag eltern gespraech termin",0],
 ["💝 Spenden","clubView","donationGoals","spenden spende freiwillig sponsor iban spendenkonto bank",0],
 ["🧑‍🏫 Dienstplan","moreView","dutyList","dienstplan dienst tausch micha",0],["🧭 Einarbeitung & Hausregeln","moreView","onboardingCard","einarbeitung onboarding hausregeln notfall praktikant neu",0],["📒 Übergabebuch","moreView","handoverBoardCard","uebergabe team board schicht notiz",0],["🛡️ Rollen & Rechte","settingsView","rightsCard","rollen rechte sicherheit 2 faktor passwort",0],
 ["🛒 Einkaufsliste","moreView","shoppingList","einkauf material liste",0],
 ["🧦 Fundbüro","moreView","lostList","fundbuero fund verloren",0],
 ["✅ Aufgaben","moreView","tasks","aufgaben aufgabe todo",0],
 ["📷 QR-Check-in","qrView","qrCodes","qr checkin check-in anwesenheit scannen",1],
 ["👥 Mitglieder","membersView","members","mitglieder kinder anwesenheit abholung anmeldung papierformular kind eintragen krankheiten allergien medikamente schule kita",0],
 ["📅 Termine","eventsView","events","termine termin ausflug ferien anmeldung",0],
 ["💬 Chat","chatView","messages","chat nachrichten moderation",0],
 ["🧑‍🤝‍🧑 Freunde","discoverView","friendsCard","freunde folgen nachrichten profilkarte kinder erwachsene mitarbeiter ehrenamtlich",0],
 ["⭐ Clubkarte & Stempel","cardView","stamps","clubkarte stempel punkte",0],
 ["📷 Fotos & Videos","mediaView","gallery","fotos videos galerie medien",0],
 ["🌈 Freunde & Spiele","discoverView","friendsCard","spiele geschichten entdecken quiz",0],
 ["📊 Excel-Export","settingsView","exportXlsx","excel export anmeldungen xlsx csv",1],
 ["❓ Hilfe","settingsView","helpGuide","hilfe anleitung erklaerung",0],
 ["⚖️ Impressum & Datenschutz","settingsView","legalCard","impressum datenschutz dsgvo widerruf loeschung auskunft jugendschutz barrierefreiheit versicherung haftung foerderung sicherheit",0],
 ["📌 Mitteilung","home","pinnedCard","mitteilung wichtig ankuendigung geschlossen",0],
 ["🤒 Abwesenheit melden","membersView","absenceCard","abwesenheit krank verspaetung kommt nicht spaeter",0],
 ["🩹 Vorfallprotokoll","moreView","incidentCard","vorfall unfall protokoll verletzung konflikt",1],
 ["✅ Einwilligungen","membersView","consentCard","einwilligung fotoerlaubnis erlaubnis",0],
 ["🙋 Kommt / kommt nicht","membersView","rsvpCard","kommt kommt nicht anmeldung clubtag mittwoch donnerstag freitag",0],
 ["🛡️ Team-Nachweise","moreView","qualCard","fuehrungszeugnis erste hilfe kinderschutz hygiene frist ablauf",1],
 ["⏱️ Stunden","moreView","hoursCard","stunden ehrenamtliche mitarbeiter praktikant zeit nachweis",0],
 ["🌙 Tagesabschluss","moreView","closeCard","tagesabschluss checkliste ende raeume licht tueren",1],
 ["🎨 Kreativangebote","clubView","creativeList","kreativ basteln malen angebot",0],
 ["🍽️ Was gibt es zu essen?","clubView","cookingCard","essen essensplan hauptspeise salat nachtisch sybilla sybila kocht kochen backen allergene vegetarisch vegan halal mitbringen snack",0],
 ["🎲 Ausleihliste","clubView","lendingList","ausleihen spiel geraet liste",0],
 ["💡 Kinderwunschbox","clubView","wishList","wunsch wunschbox idee",0],
 ["🏆 Turniere","discoverView","tournamentList","turnier wettkampf",0],
 ["🎵 Musik & Tanz","discoverView","musicList","musik tanzen",0],
 ["🎨 Malvorlagen & Bastelideen","discoverView","pictureCard","malvorlage ausmalen drucken bastelideen jahreszeiten fruehling sommer herbst winter alter leicht schwer canva material anleitung",0],
 ["✂️ Bastelanleitungen","discoverView","craftCard","basteln bastelanleitung schmetterling rakete minibuch material schere kleber",0],
 ["🤸 Bewegung & Entspannung","discoverView","movementCard","bewegung entspannung atmen atemuebung kuscheltier baum spiel tanzen",0],
 ["➕ Lernspiele","discoverView","mathQuestion","mathe lernen sprache deutsch kinderrechte quiz",0],
 ["💬 Feedback für alle","discoverView","feedbackCard","feedback rueckmeldung meinung verbessern kinder eltern betreuer mitarbeiter leitung praktikanten idee problem essen app",0],
 ["🗳️ Umfragen","moreView","polls","umfrage abstimmung",0],
 ["📄 Dokumente","moreView","documents","dokumente vorlagen dateien",0],
 ["🎂 Geburtstage","membersView","","geburtstag geburtstagskalender",0],
 ["🖨️ Clubkarten drucken","printCardsView","printCardsCard","clubkarten drucken alle karten vorderseite rueckseite qr code k01 e01 m01 l01 b01 p01 zielgruppen sortiert leitung mitarbeiter kartendrucker",1],
 ["📝 Anmeldung A4","paperFormView","paperFormCard","anmeldung a4 blatt junge maedchen ausdrucken herunterladen abschicken unterschrift eltern kind kostenlos",0],
 ["📝 Ausgefüllte Anmeldungen","paperRegsView","paperRegsCard","ausgefuellte anmeldungen einscannen scan jungen maedchen alphabetisch leitung mitarbeiter",1],
 ["🏖️ Ferienprogramm","eventsView","","ferien ferienprogramm anmeldung",0],
 ["🌍 Sprache","settingsView","language","sprache deutsch englisch tuerkisch arabisch barrierefreiheit grosse schrift dunkel",0],
 ["🔔 Erinnerungen","settingsView","reminderList","erinnerung push benachrichtigung ruhezeit",0],
 ["📲 App installieren","settingsView","installCard","installieren app startbildschirm offline",0],
 ["🧑‍🤝‍🧑 Team","teamView","teamList","team felix sybilla sybila dustin monika micha yvonne leitung co-leitung",0],
 ["⚙️ Einstellungen","settingsView","","einstellungen mein konto sprache push offline",0]];
var GREET={kind:["Hallo! 🌈","Hier ist deine Felix-App. Große Buttons, Clubkarte, Spiele und Termine."],
 eltern:["Willkommen im Felix Kids Club","Übersicht für Eltern: eigenes Kind, Termine, Anmeldung und Sprechtag."],
 betreuer:["Willkommen","Bereich für Betreuer/Wohngruppen: nur zugeordnete Kinder, Abholung und Termine."],
 monika:["Hallo Monika","Nachhilfe-Anfragen stehen vorne. Zuständig: Monika."],
 micha:["Hallo Micha","Organisation, Termine und Aufgaben stehen vorne. Zuständig: Micha."],
 admin:["Leitung / Co-Leitung","Freigaben, Geschenke, Berichte und Team. Leitung: Felix und Sybilla. Co-Leitung: Dustin."]};
GREET.mitarbeiter=["Ehrenamtliche/r Mitarbeiter/in","Alle Mitarbeiter im Club sind ehrenamtlich. Anwesenheit, Aufgaben, Angebote und Moderation."];
GREET.yvonne=["Hallo Yvonne","Mädchen-Tag jeden Freitag 16–18 Uhr steht vorne. Zuständig: Yvonne."];
GREET.ehrenamt=GREET.mitarbeiter;GREET.praktikant=["Willkommen im Team","Aufgaben und Dienstplan nach Freigabe durch die Leitung."];
var qrStream=null,qrTimer=null;
function stopQr(){if(qrTimer)clearInterval(qrTimer);qrTimer=null;if(qrStream)qrStream.getTracks().forEach(function(t){t.stop();});qrStream=null;var v=el("qrVideo");if(v)v.hidden=true;}

/* v87: Alle Bereiche schoen gliedern + einklappen (Platz sparen).
   Best Practice (progressive disclosure): Wichtigstes je Zielgruppe
   offen, Rest eingeklappt; ganze Kopfzeile antippen (min. 56px),
   Pfeil zeigt offen/zu, Zustand wird auf dem Geraet gespeichert,
   Suche/Anker oeffnen den Bereich automatisch. Nichts wird entfernt. */
var ACC_SECTIONS=["home","eventsView","qrView","chatView","settingsView","membersView","teamView","cardView","mediaView","moreView","clubView","discoverView"];
var ACC_OPEN_BY_ROLE={
 kind:["pinnedCard","roleHomeCard","myCardHomeCard","foodHomeCard","targetCard"],
 eltern:["pinnedCard","roleHomeCard","foodHomeCard","todayCard","targetCard"],
 betreuer:["pinnedCard","roleHomeCard","todayCard","targetCard"],
 mitarbeiter:["pinnedCard","roleHomeCard","todayCard","printCardsHomeCard"],
 ehrenamt:["pinnedCard","roleHomeCard","todayCard","printCardsHomeCard"],
 admin:["pinnedCard","roleHomeCard","todayCard","printCardsHomeCard","paperRegsHomeCard","authCard"],
 praktikant:["pinnedCard","roleHomeCard","foodHomeCard","targetCard"]};
function accKey(card){return card.id||(card.parentNode?card.parentNode.id:"")+"|"+(card.querySelector("h2")?card.querySelector("h2").textContent.trim().slice(0,60):"");}
function accStored(){try{return JSON.parse(localStorage.getItem("felixAccV87")||"{}");}catch(e){return{};}}
function accSave(map){try{localStorage.setItem("felixAccV87",JSON.stringify(map));}catch(e){}}
function accSetOpen(card,open,save){
 card.classList.toggle("acc-closed",!open);
 var btn=card.querySelector(":scope > h2 > .acc-head");
 var body=card.querySelector(":scope > .acc-body");
 if(btn)btn.setAttribute("aria-expanded",open?"true":"false");
 if(body)body.hidden=!open;
 if(save){var m=accStored();m[accKey(card)]=open?1:0;accSave(m);}
}
function accDefaultOpen(card,index,sectionId){
 var r=role()||"";
 var list=ACC_OPEN_BY_ROLE[isYvonne()?"mitarbeiter":r]||[];
 if(card.id&&list.indexOf(card.id)>=0)return true;
 if(sectionId==="qrView"||sectionId==="chatView")return index===0;
 if(sectionId==="settingsView")return card.id==="authCard"||index===1;
 if(sectionId==="home")return index<2;
 return index===0;
}
function accordionize(){
 var stored=accStored();
 ACC_SECTIONS.forEach(function(secId){
  var sec=el(secId);if(!sec)return;
  var cards=Array.prototype.slice.call(sec.children).filter(function(n){
   return n.classList&&n.classList.contains("card")&&!n.classList.contains("contents-card")&&n.tagName!=="DETAILS";});
  cards.forEach(function(card,i){
   if(card.dataset.accDone){ 
     if(!(accKey(card) in stored)&&!card.dataset.accTouched)accSetOpen(card,accDefaultOpen(card,i,secId),false);
     return;}
   var h2=card.querySelector(":scope > h2");if(!h2)return;
   card.dataset.accDone="1";card.classList.add("acc-card");
   var body=document.createElement("div");body.className="acc-body";
   if(!body.id)body.id=(card.id||secId+"-card-"+(i+1))+"-accbody";
   var node=h2.nextSibling;
   while(node){var next=node.nextSibling;body.appendChild(node);node=next;}
   card.appendChild(body);
   var btn=document.createElement("button");
   btn.type="button";btn.className="acc-head";
   btn.setAttribute("aria-controls",body.id);
   var title=document.createElement("span");title.className="acc-title";
   while(h2.firstChild)title.appendChild(h2.firstChild);
   var chev=document.createElement("span");chev.className="acc-chev";chev.setAttribute("aria-hidden","true");chev.textContent="⌄";
   btn.appendChild(title);btn.appendChild(chev);h2.appendChild(btn);
   btn.addEventListener("click",function(){
    card.dataset.accTouched="1";
    accSetOpen(card,card.classList.contains("acc-closed"),true);
   });
   var key=accKey(card);
   accSetOpen(card,(key in stored)?!!stored[key]:accDefaultOpen(card,i,secId),false);
  });
  if(cards.length>3&&!sec.querySelector(":scope > .acc-toolbar")){
   var bar=document.createElement("div");bar.className="acc-toolbar";
   bar.innerHTML='<span class="acc-toolbar-label">📂 Bereiche</span>'+
    '<button type="button" class="acc-tool" data-acc-all="1">Alle öffnen</button>'+
    '<button type="button" class="acc-tool" data-acc-all="0">Alle schließen</button>';
   bar.addEventListener("click",function(ev){
    var b=ev.target.closest?ev.target.closest("[data-acc-all]"):null;if(!b)return;
    Array.prototype.slice.call(sec.children).forEach(function(c){if(c.classList&&c.classList.contains("acc-card")&&!c.hidden){c.dataset.accTouched="1";accSetOpen(c,b.dataset.accAll==="1",true);}});
   });
   sec.insertBefore(bar,sec.firstChild);
  }
 });
}
function accOpenFor(target){
 var n=target;
 while(n&&n!==document.body){
  if(n.classList&&n.classList.contains("acc-card")&&n.classList.contains("acc-closed"))accSetOpen(n,true,false);
  if(n.tagName==="DETAILS"&&!n.open)n.open=true;
  n=n.parentNode;
 }
}

function scrollToAnchor(anchorId){
 var target=anchorId?el(anchorId):null;
 if(target)accOpenFor(target);
 if(target&&!target.hidden){
  target.scrollIntoView({behavior:"instant",block:"start"});
  target.classList.add("tile-target-flash");
  setTimeout(function(){target.classList.remove("tile-target-flash");},1600);
  return true;
 }
 window.scrollTo({top:0,left:0,behavior:"instant"});
 return false;
}
/* Navigation 28.12.2026 v17: Zurück + Start immer sichtbar (feste Leiste
   oben), Verlauf fuer Zurück-Knopf und Handy-Zurücktaste. Kein Neustart
   noetig, um wieder auf die Startseite zu kommen. */
/* v86: Untere Leiste je Zielgruppe – immer genau 5 Punkte, große
   Symbole, Mitte hervorgehoben, aktiver Punkt farbig.
   Start steht immer links (Wiederfinden), der Rest ist das Wichtigste
   der Zielgruppe. Alles andere bleibt über Start-Ordner + Suche erreichbar. */
var BOTTOM_NAV={
 kind:[["🏠","Start","home","","orange"],["📅","Termine","eventsView","","blue"],["⭐","Stempel","cardView","","yellow"],["🌈","Freunde","discoverView","friendsCard","pink"],["⚙️","Einstellungen","settingsView","","grey"]],
 eltern:[["🏠","Start","home","","orange"],["📅","Termine","eventsView","","blue"],["👨‍👩‍👧","Mein Kind","membersView","members","green"],["🍽️","Essen","clubView","cookingCard","teal"],["⚙️","Einstellungen","settingsView","","grey"]],
 betreuer:[["🏠","Start","home","","orange"],["👥","Kinder","membersView","members","teal"],["📅","Termine","eventsView","","blue"],["🧑‍🤝‍🧑","Team","teamView","teamList","purple"],["⚙️","Einstellungen","settingsView","","grey"]],
 mitarbeiter:[["🏠","Start","home","","orange"],["👥","Mitglieder","membersView","members","teal"],["📷","QR-Scan","qrView","qrScan","red"],["✅","Aufgaben","moreView","tasks","green"],["⚙️","Einstellungen","settingsView","","grey"]],
 monika:[["🏠","Start","home","","orange"],["📚","Nachhilfe","clubView","tutorList","purple"],["📷","QR-Scan","qrView","qrScan","red"],["👥","Mitglieder","membersView","members","teal"],["⚙️","Einstellungen","settingsView","","grey"]],
 micha:[["🏠","Start","home","","orange"],["📌","Aufgaben","moreView","tasks","green"],["📷","QR-Scan","qrView","qrScan","red"],["📅","Termine","eventsView","","blue"],["⚙️","Einstellungen","settingsView","","grey"]],
 yvonne:[["🏠","Start","home","","orange"],["👧","Mädchen-Tag","eventsView","events","pink"],["📷","QR-Scan","qrView","qrScan","red"],["👥","Mitglieder","membersView","members","teal"],["⚙️","Einstellungen","settingsView","","grey"]],
 admin:[["🏠","Start","home","","orange"],["🛡️","Freigaben","settingsView","accountsSection","purple"],["📷","QR-Scan","qrView","qrScan","red"],["👥","Mitglieder","membersView","members","teal"],["📝","Anmeldungen","paperRegsView","paperRegsCard","green"]],
 praktikant:[["🏠","Start","home","","orange"],["📅","Termine","eventsView","","blue"],["✅","Aufgaben","moreView","tasks","green"],["🧑‍🤝‍🧑","Team","teamView","teamList","purple"],["⚙️","Einstellungen","settingsView","","grey"]]};
BOTTOM_NAV.ehrenamt=BOTTOM_NAV.mitarbeiter;
function bottomNavKey(){
 var r=role();if(!r)return "";
 if(isYvonne())return "yvonne";
 return BOTTOM_NAV[r]?r:"mitarbeiter";
}
var _bottomNavKey=null;
function renderBottomNav(){
 var nav=el("bottomNav")||document.querySelector("nav");if(!nav)return;
 nav.hidden=!isApproved();
 var key=bottomNavKey();
 if(key&&key!==_bottomNavKey){
  _bottomNavKey=key;
  nav.setAttribute("aria-label","Hauptnavigation "+key);
  nav.innerHTML=BOTTOM_NAV[key].map(function(n,i){
   return '<button type="button" data-view="'+n[2]+'"'+(n[3]?' data-anchor="'+n[3]+'"':"")+
    ' class="nav-item nav-c-'+n[4]+(i===2?" nav-center":"")+'" aria-label="'+esc(n[1])+' öffnen">'+
    '<span class="nav-icon" aria-hidden="true">'+n[0]+'</span><span class="nav-label">'+esc(n[1])+"</span></button>";
  }).join("");
 }
 nav.querySelectorAll("button[data-view]").forEach(function(b){
  var on=b.dataset.view===currentViewId;
  b.classList.toggle("active",on);
  if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
}
var VIEW_TITLES={welcomeView:"👋 Willkommen",loginView:"🔐 Einloggen",registerView:"✍️ Registrieren",waitingView:"⏳ Freigabe",home:"🏠 Start",teamView:"🧑‍🤝‍🧑 Team",eventsView:"📅 Termine",membersView:"👥 Mitglieder",qrView:"📷 QR scannen",chatView:"💬 Chat",cardView:"⭐ Clubkarte & Stempel",mediaView:"📷 Fotos & Videos",moreView:"✅ Aufgaben & Organisation",clubView:"🎨 Angebote & Hilfe",discoverView:"🌈 Freunde & Spiele",settingsView:"⚙️ Einstellungen",myCardView:"🪪 Meine Clubkarte",printCardsView:"🖨️ Clubkarten drucken",paperFormView:"📝 Anmeldung A4",paperRegsView:"📝 Ausgefüllte Anmeldungen"};
var currentViewId="welcomeView",navStack=[],_justRegistered=false;
function isApproved(){return !!(profile&&profile.status==="approved");}
function guestHomeId(){return isApproved()?"home":(session||_justRegistered?"waitingView":"welcomeView");}
function updateTopNav(){
 var t=el("currentViewTitle");if(t)t.textContent=VIEW_TITLES[currentViewId]||"Felix Kids Club";
 var hb=el("homeBtn");if(hb)hb.classList.toggle("active",currentViewId===guestHomeId());
}
function goBack(){
 var prev=navStack.pop();
 if(prev&&prev!==currentViewId){showView(prev,true,null,{back:true});return;}
 var h=guestHomeId();
 if(currentViewId!==h){showView(h,true,null,{back:true});return;}
 window.scrollTo({top:0,left:0,behavior:"instant"});
}
function goHome(){showView(guestHomeId(),true,null,{back:true});navStack=[];updateTopNav();}
function showView(id,scroll,anchorId,opts){
 opts=opts||{};
 /* Klare Seiten: vor Login nur Willkommen/Login/Registrieren,
    wartend nur Warteseite, freigegeben normale App. */
 if(isApproved()){if(["welcomeView","loginView","registerView","waitingView"].indexOf(id)>=0)id="home";}
 else if(session||_justRegistered){id="waitingView";}
 else if(["welcomeView","loginView","registerView","paperFormView"].indexOf(id)<0)id="welcomeView";
 var allowed=role()?(NAV_BY_ROLE[role()]||[]).slice():["home","teamView","settingsView"];
 if(isApproved()&&allowed.indexOf(id)<0)id="home";
 if(id!=="qrView"&&qrStream)stopQr();
 var cur=document.querySelector("main section.active");
 var changed=!cur||cur.id!==id;
 if(changed){
  if(!opts.back&&!opts.fromHistory&&currentViewId&&currentViewId!==id){
   if(navStack[navStack.length-1]!==currentViewId)navStack.push(currentViewId);
   if(navStack.length>30)navStack.shift();
  }
  currentViewId=id;
  document.querySelectorAll("main section").forEach(function(s){s.classList.toggle("active",s.id===id);});
  renderBottomNav();
  if(!opts.fromHistory&&window.history&&history.pushState){
   try{history.pushState({felixView:id},"","#"+id);}catch(e){}
  }
 }
 updateTopNav();
 /* Auch bei gleicher Ansicht rendern + scrollen,
    sonst wirkt die Kachel wie ohne Reaktion. */
 if(typeof renderSection==="function")renderSection(id);
 try{accordionize();}catch(e){}
 if(scroll===false)return;
 if(anchorId){
  /* Erst nach dem Rendern scrollen, damit das Ziel existiert/sichtbar ist. */
  requestAnimationFrame(function(){scrollToAnchor(anchorId);});
 }else{
  window.scrollTo({top:0,left:0,behavior:"instant"});
 }
}
function goToView(id,anchorId){showView(id,true,anchorId||null);}
function listHtml(rows,fn,emptyText){return rows&&rows.length?rows.map(fn).join(""):empty(emptyText);}
var _htmlCache=new WeakMap();
function setHtml(node,html){if(!node)return;html=String(html==null?"":html);if(_htmlCache.get(node)===html)return;_htmlCache.set(node,html);node.innerHTML=html;}
function setText(node,text){if(node&&node.textContent!==text)node.textContent=text;}
function actionBtn(action,id,label,cls){return '<button type="button" class="'+(cls||"secondary")+'" data-action="'+action+'" data-id="'+esc(id)+'">'+esc(label)+"</button>";}
function fillChildSelect(id,allowEmpty){
 var s=el(id);if(!s)return;var cur=s.value;var _h=(allowEmpty?'<option value="">Bitte wählen</option>':"")+
  (data.children.length?data.children.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.first_name)+(c.clubcard_code?" ("+esc(childClubCode(c))+")":"")+"</option>";}).join(""):'<option value="">Noch keine Kinder eingetragen</option>');
 if(s.innerHTML!==_h)s.innerHTML=_h;
 if(cur)s.value=cur;
}

var I18N={
 de:{role:"Rolle",search:"Suche",searchPh:"Suchen: Kind, Termin, Freigaben, Aufgabe …",badges:"Abzeichen",visitorStats:"Besucher-Statistik",quizQ:"Wann ist Offene Tür?",check:"Antwort prüfen",events:"Termine & Ausflüge",holiday:"Ferienprogramm-Anmeldung",members:"Mitglieder & Anwesenheit",birthdays:"Geburtstagskalender",chat:"Gruppen-Chat",send:"Senden",clubcard:"Clubkarte",media:"Fotos & Videos",polls:"Umfragen",tasks:"Aufgaben für Mitarbeiter",home:"Start",membersShort:"Mitglieder",more:"Mehr",settings:"Einstellungen"},
 en:{role:"Role",search:"Search",searchPh:"Search: child, event, task, document…",badges:"Badges",visitorStats:"Visitor statistics",quizQ:"When is Open Door?",check:"Check answer",events:"Events & trips",holiday:"Holiday programme sign-up",members:"Members & attendance",birthdays:"Birthday calendar",chat:"Group chat",send:"Send",clubcard:"Club card",media:"Photos & videos",polls:"Polls",tasks:"Staff tasks",home:"Home",membersShort:"Members",more:"More",settings:"Settings"},
 tr:{role:"Rol",search:"Ara",searchPh:"Ara: çocuk, etkinlik, görev, belge…",badges:"Rozetler",visitorStats:"Ziyaretçi istatistiği",quizQ:"Açık Kapı ne zaman?",check:"Cevabı kontrol et",events:"Etkinlikler & geziler",holiday:"Tatil programı kaydı",members:"Üyeler & katılım",birthdays:"Doğum günü takvimi",chat:"Grup sohbeti",send:"Gönder",clubcard:"Kulüp kartı",media:"Fotoğraflar & videolar",polls:"Anketler",tasks:"Çalışan görevleri",home:"Ana sayfa",membersShort:"Üyeler",more:"Daha fazla",settings:"Ayarlar"},
 ar:{role:"الدور",search:"بحث",searchPh:"ابحث: طفل، موعد، مهمة، مستند…",badges:"الشارات",visitorStats:"إحصائيات الزوار",quizQ:"متى يكون الباب المفتوح؟",check:"تحقق من الإجابة",events:"المواعيد والرحلات",holiday:"التسجيل في برنامج العطلات",members:"الأعضاء والحضور",birthdays:"تقويم أعياد الميلاد",chat:"محادثة المجموعة",send:"إرسال",clubcard:"بطاقة النادي",media:"الصور والفيديو",polls:"الاستطلاعات",tasks:"مهام الموظفين",home:"البداية",membersShort:"الأعضاء",more:"المزيد",settings:"الإعدادات"}};
function applyI18n(){var dict=I18N[prefs.language]||I18N.de;
 document.querySelectorAll("[data-i18n]").forEach(function(n){var k=n.dataset.i18n;if(dict[k])n.textContent=dict[k];});
 document.querySelectorAll("[data-i18n-ph]").forEach(function(n){var k=n.dataset.i18nPh;if(dict[k])n.placeholder=dict[k];});}

/* v57 Sortierung: lange Bereiche in fester Reihenfolge + Inhalts-Chips
   oben, damit man alles findet. Keine Funktion wird entfernt. */
var CARD_ORDER={
 home:["Wichtige Mitteilung","Willkommen","Meine Clubkarte","Clubkarten drucken","Ausgefüllte Anmeldungen","Was gibt es zu essen","Heute im Club","Für deine Zielgruppe","Feedback"],
 eventsView:["Termine & Ausflüge","Ferienprogramm"],
 chatView:["Gruppen-Chat","Moderation"],
 membersView:["Mitglieder & Anwesenheit","Anwesenheit heute","Kommt mein Kind","Abwesenheit","Einwilligungen","Betreuung & Abholung","Geburtstagskalender"],
 moreView:["Einarbeitung","Übergabebuch","Aufgaben für","Dienstplan","Umfragen","Material- & Einkaufsliste","Fundbüro","Dokumente","Stunden","Team-Nachweise","Vorfall","Tagesabschluss"],
 clubView:["Was gibt es zu essen","Hausaufgabenhilfe","Kreativangebote","Sprechtag","Kinderwunschbox","Ausleihliste","Wetter","Spenden","Notfall","Monatsbericht"],
 discoverView:["Felix-Freunde","Malvorlagen","Bastel","Bewegung","Turniere","Musik & Tanz","Sprachspiele","Mathe","Kinderrechte","Feedback","Belohnungs","Jahreskalender","Ehrenamtliche Mitarbeiter suchen","Praktikanten","Erste-Hilfe","Putz","Reparaturliste","Schulkooperationen","Sponsoren"],
 settingsView:["Mein Konto","Sprache & Barrierefreiheit","Automatische Erinnerungen","Push-Benachrichtigungen","App installieren","Rollen, Rechte","Impressum","Meine Daten & Datenschutz","Hilfe & Anleitung","Offline","Export","Felix Kids Club App"]};
var _sortedViews={};
function sortViewCards(viewId){
 var sec=el(viewId);if(!sec||_sortedViews[viewId])return;_sortedViews[viewId]=1;
 var order=CARD_ORDER[viewId]||[];
 var cards=Array.prototype.slice.call(sec.children).filter(function(n){return n.classList&&n.classList.contains("card");});
 function rank(card){var h=card.querySelector("h2");var t=h?h.textContent:"";
  for(var i=0;i<order.length;i++)if(t.indexOf(order[i])>=0)return i;return order.length;}
 cards.sort(function(a,b){return rank(a)-rank(b);});
 cards.forEach(function(c,i){
  if(!c.id)c.id=viewId+"-card-"+(i+1);
  sec.appendChild(c);});
 if(cards.length>4){
  var nav=document.createElement("div");nav.className="card contents-card";
  nav.innerHTML="<h2>🧭 Inhalt</h2><p class=\"small\">Antippen springt direkt dorthin.</p><div class=\"contents-chips\">"+
   cards.filter(function(c){return !c.hidden;}).map(function(c){var h=c.querySelector("h2");return '<button type="button" class="contents-chip" data-goto="'+viewId+'" data-anchor="'+c.id+'">'+esc(h?h.textContent.trim():c.id)+"</button>";}).join("")+"</div>";
  var first=sec.firstChild;
  if(viewId==="settingsView"&&el("authCard")&&el("authCard").parentNode===sec)sec.insertBefore(nav,el("authCard").nextSibling);
  else sec.insertBefore(nav,first);
 }
}
function sortAllViews(){Object.keys(CARD_ORDER).forEach(sortViewCards);}
function renderSection(id){
 var map={home:function(){renderAccounts();renderStats();},teamView:renderTeam,eventsView:renderEvents,membersView:function(){renderMembers();renderCare();renderBirthdays();},qrView:renderQr,chatView:renderChat,cardView:renderCard,mediaView:renderMedia,moreView:renderMore,clubView:renderClub,discoverView:renderDiscover,settingsView:function(){renderAccounts();renderSettings();},myCardView:renderMyCard,printCardsView:renderPrintCards,paperRegsView:renderPaperRegs,paperFormView:function(){initSignaturePad();}};
 if(map[id])map[id]();
 if(typeof renderFeatures==="function")renderFeatures(id);
}

/* v91: Karten richtig eingliedern – jede Zielgruppe sieht nur ihre Karten. */
function applyAudienceCards(){
 var r=role();
 document.querySelectorAll("[data-audience]").forEach(function(card){
  var list=(card.getAttribute("data-audience")||"").split(" ");
  var ok=!!r&&(list.indexOf(r)>=0||(list.indexOf("staff")>=0&&isStaff())||(list.indexOf("admin")>=0&&isAdmin()));
  card.hidden=!ok;
 });
}
function render(){
 try{applyAudienceCards();}catch(e){}
 try{renderTargetGroups();}catch(e){}

 var ae=document.activeElement,focusId=ae&&ae.id?ae.id:null,selStart=null,selEnd=null;
 try{selStart=ae.selectionStart;selEnd=ae.selectionEnd;}catch(e){}
 var main=document.querySelector("main"),lockH=main?main.offsetHeight:0;
 if(main&&lockH)main.style.minHeight=lockH+"px";
 var r=role();
 document.body.className=(prefs.dark?"dark ":"")+(prefs.large?"large ":"")+(prefs.easy?"easy ":"")+(r?"role-"+r:"");
 applyI18n();
 document.documentElement.lang=prefs.language;document.documentElement.dir=prefs.language==="ar"?"rtl":"ltr";
 el("roleLabel").textContent=profile?(fixSybilla(profile.display_name)+" · "+(isYvonne()?"Ehrenamtliche Mitarbeiterin · Mädchen-Tag":displayRoleName(profile))+(profile.status!=="approved"?" ("+profile.status+")":"")):"Nicht eingeloggt";
 el("roleSubtitle").textContent=r==="kind"?"Deine Felix-App 🌈":(r==="eltern"||r==="betreuer"?"Eltern & Betreuer · Termine · eigenes Kind":(isStaff()?"Team · Leitung Felix/Sybilla, Co-Leitung Dustin · Monika Nachhilfe · Micha Organisation · Yvonne Mädchen-Tag":"Eltern · Kinder ab 11 · Ehrenamtliche Mitarbeiter"));
 var g=r?(isYvonne()?GREET.yvonne:isDustin()?["Co-Leitung / ehrenamtlicher Mitarbeiter","Du bist Co-Leitung und ehrenamtlicher Mitarbeiter (keine Leitung) mit Admin-Rechten zum Freigeben. Leitung: Felix und Sybilla."]:GREET[r]):["Willkommen im Felix Kids Club","Bitte einloggen oder registrieren. Nach der Registrierung gibt die Leitung (Felix/Sybilla) und Co-Leitung Dustin das Konto frei."];
 el("roleGreeting").textContent=g[0];
 var _pendFriends=isStaff()?data.friend_posts.filter(function(p){return p.status==="pending";}).length:0;
 el("roleIntro").textContent=g[1]+(_pendFriends?" 🛡️ "+_pendFriends+" Freunde-Eintrag/Einträge warten auf Moderation (Freunde & Entdecken).":"");
 var tileBtn=function(t,cls){return '<button type="button" class="tile'+(cls||"")+'" data-goto="'+t[2]+'"'+(t[3]?' data-anchor="'+t[3]+'"':"")+' aria-label="'+esc(t[1])+' öffnen"><span class="tile-icon">'+t[0]+"</span>"+esc(t[1])+"</button>";};
 var myTiles=r?((isYvonne()?TILES.yvonne:TILES[r])||[]):[];
 setHtml(el("roleTiles"),r?('<div class="tiles tiles-main">'+myTiles.slice(0,4).map(function(t){return tileBtn(t);}).join("")+"</div>"+
  (myTiles.length>4?'<details class="more-tiles"><summary>➕ Weitere Bereiche ('+(myTiles.length-4)+')</summary><div class="tiles tiles-more">'+myTiles.slice(4).map(function(t){return tileBtn(t," tile-small");}).join("")+"</div></details>":""))
  :empty("Nach Login und Freigabe erscheinen hier deine Bereiche."));

 var allBox=el("allAreas");if(allBox)allBox.className="";
 if(allBox){var labels={teamView:["🧑‍🤝‍🧑 Team","Wer macht was"],membersView:["👥 Mitglieder","Kinder, Anwesenheit, Abholung"],qrView:["📷 QR-Scan","Anwesenheit & Stempel scannen"],cardView:["⭐ Clubkarte & Stempel","Stempelstand und Geschenke"],mediaView:["📷 Fotos & Videos","Nur mit Erlaubnis"],moreView:["✅ Aufgaben & Organisation","Dienstplan, Listen, Dokumente"],clubView:["🎨 Angebote & Hilfe","Nachhilfe, Kreativ, Sprechtag"],discoverView:["🌈 Freunde & Spiele","Freunde, Spiele, Feedback"],eventsView:["📅 Termine","Ausflüge und Ferien"],chatView:["💬 Chat","Nachrichten und Gruppen"],settingsView:["⚙️ Einstellungen","Mein Konto ist hier drin"],myCardView:["🪪 Meine Clubkarte","Deine Karte mit QR-Code"],printCardsView:["🖨️ Clubkarten drucken","Alle Karten · Vorder-/Rückseite · nur Team"],paperRegsView:["📝 Ausgefüllte Anmeldungen","Jungen/Mädchen · A–Z · einscannen · nur Team"],paperFormView:["📝 Anmeldung A4","Blatt drucken oder direkt abschicken"]};
  var views=(r?(NAV_BY_ROLE[r]||[]):["teamView","settingsView"]).slice();
  views=views.filter(function(v){return v!=="home";});
  var groups=[["⭐","Für dich","Meine Clubkarte und Stempel",["myCardView","cardView"],"folder-yellow"],["📅","Heute & Club","Termine, Chat und Team",["eventsView","chatView","teamView"],"folder-blue"],["👨‍👩‍👧","Kinder & Familie","Kinder, Anmeldung A4 und Fotos",["membersView","paperFormView","mediaView"],"folder-green"],["🌈","Freunde & Spiele","Freunde, Malvorlagen, Basteln, Feedback",["discoverView"],"folder-pink"],["🎨","Angebote & Hilfe","Essen, Nachhilfe, Kreativ, Sprechtag",["clubView"],"folder-pink"],["🧑‍🏫","Team & Organisation","QR-Scan, Aufgaben, Clubkarten, Anmeldungen",["qrView","moreView","printCardsView","paperRegsView"],"folder-orange"],["⚙️","Konto & Hilfe","Mein Konto, Einstellungen und Hilfe",["settingsView"],"folder-grey"]];
  setHtml(allBox,'<div class="folder-grid">'+groups.map(function(g,gi){var vs=g[3].filter(function(v){return views.indexOf(v)>=0;});return vs.length?'<details class="folder-card '+g[4]+'"'+(gi===0?" open":"")+'><summary aria-label="Ordner '+g[1]+' öffnen, '+vs.length+' Bereiche"><span class="folder-icon" aria-hidden="true">'+g[0]+'</span><span class="folder-text"><b>'+g[1]+'</b><small>'+g[2]+'</small></span><span class="folder-count" aria-hidden="true">'+vs.length+'</span><span class="folder-arrow" aria-hidden="true">⌄</span></summary><div class="area-grid folder-items">'+vs.map(function(v){return '<button type="button" class="area-btn" data-goto="'+v+'"><b>'+labels[v][0]+'</b><small>'+labels[v][1]+'</small></button>';}).join("")+"</div></details>":"";}).join("")+"</div>"); }
 renderBottomNav();
 ["globalSearch","searchResults","searchChips"].forEach(function(i){if(el(i))el(i).hidden=!isApproved();});
 var _sl=document.querySelector(".search-label");if(_sl)_sl.hidden=!isApproved();
 el("supaStatus").textContent=!SUPA_URL||!SUPA_KEY?"⚠️ Die App ist gerade nicht verfügbar.":
  (session?("☁️ Eingeloggt: "+(session.user&&session.user.email||"")+" · Profil: "+(profile?profile.status+" · "+displayRoleName(profile):"nicht gefunden – Leitung fragen")):"☁️ Felix Kids Club App bereit. Bitte einloggen oder registrieren.");
 setHtml(el("sessionInfo"),profile?("✅ <b>"+esc(profile.display_name)+"</b> ("+esc(displayRoleName(profile))+") · Status: <b>"+esc({approved:"freigegeben",pending:"wartet auf Freigabe",rejected:"abgelehnt/gesperrt"}[profile.status]||profile.status)+"</b>"+(profile.clubcard_code?"<br>⭐ Dein automatisch vergebener Clubkarten-Code: <b>"+esc(displayClubCode(profile))+"</b>":"")+(!profile.clubcard_code?"<br>⭐ Dein Clubkarten-Code wird automatisch vergeben.":"")+(profile.status==="pending"?"<br>⏳ Wartet auf Freigabe durch die Leitung. Bis dahin keine Daten sichtbar.":"")):"Nicht eingeloggt.");
 el("logoutBtn").disabled=!session;
 var loggedIn=!!session,approved=!!(profile&&profile.status==="approved");
 /* Klare Seiten v55: Willkommen/Login/Registrieren/Warten getrennt,
    normale Startseite erst nach Freigabe, keine Formulare auf Start. */
 if(el("roleHomeCard"))el("roleHomeCard").hidden=!approved;
 if(el("pinnedCard"))el("pinnedCard").hidden=!approved;
 if(el("feedbackHomeCard"))el("feedbackHomeCard").hidden=!approved;
 if(el("todayCard"))el("todayCard").hidden=!approved;
 if(typeof renderHomeFood==="function")renderHomeFood();
 document.querySelectorAll(".home-more").forEach(function(n){n.hidden=!approved;});
 el("authTitle").textContent="👤 Mein Konto";
 el("supaStatus").hidden=approved;
 el("authCard").classList.toggle("account-compact",approved);
 /* Mein Konto (inkl. Konten & Freigaben) steht in den Einstellungen.
    Nur solange nicht eingeloggt/nicht freigegeben bleibt die Karte auf
    Start, damit Login/Registrierung und Wartestatus sichtbar sind. */
 var authCardEl=el("authCard"),settingsSec=el("settingsView");
 if(authCardEl&&settingsSec&&authCardEl.parentNode!==settingsSec)settingsSec.insertBefore(authCardEl,settingsSec.firstChild);
 sortAllViews();
 try{accordionize();}catch(e){}
 if(el("myCardHomeCard"))el("myCardHomeCard").hidden=!approved;
 if(el("printCardsHomeCard"))el("printCardsHomeCard").hidden=!approved||!isStaff();
 if(el("paperRegsHomeCard"))el("paperRegsHomeCard").hidden=!approved||!isStaff();
 if(el("myCardAccountRow"))el("myCardAccountRow").hidden=!approved;
 if(approved&&el("myCardHomeInfo"))el("myCardHomeInfo").innerHTML="Deine eigene Clubkarte"+(profile.clubcard_code?" · Code: <b>"+esc(displayClubCode(profile))+"</b>":"")+" – länglich, mit großem Logo und Foto rechts. Einfach antippen.";
 el("logoutRow").hidden=!loggedIn;
 el("accountsSection").hidden=!approved||!isStaff();
 var waiting=el("authWaiting");
 waiting.innerHTML=approved?"":(_justRegistered&&!loggedIn?"<b>Fast fertig: Bitte die Bestätigungs-E-Mail öffnen und den Link anklicken</b> (auch Spam-Ordner prüfen). Danach einloggen – dein Konto wartet dann auf Freigabe durch die Leitung (Felix/Sybilla) und Co-Leitung Dustin.":(profile?(profile.status==="rejected"?"<b>Dein Konto ist gesperrt/abgelehnt.</b><br>Bitte Leitung (Felix/Sybilla) und Co-Leitung Dustin kontaktieren.":"<b>Dein Konto wartet auf Freigabe durch die Leitung (Felix/Sybilla) und Co-Leitung Dustin.</b><br>Du bist eingeloggt, siehst aber noch keine Daten. Bitte später erneut öffnen."):"<b>Eingeloggt, aber kein Profil gefunden.</b><br>Bitte Leitung (Felix/Sybilla) und Co-Leitung Dustin informieren."));
 if(el("waitingSession"))el("waitingSession").innerHTML=profile?("✅ <b>"+esc(profile.display_name)+"</b> ("+esc(displayRoleName(profile))+")"+(profile.clubcard_code?"<br>⭐ Dein Clubkarten-Code: <b>"+esc(displayClubCode(profile))+"</b>":"")):"";
 if(el("waitingLoginBtn"))el("waitingLoginBtn").hidden=loggedIn;
 if(el("logoutBtnWaiting"))el("logoutBtnWaiting").hidden=!loggedIn;
 if(loggedIn){el("loginPassword").value="";el("regPassword").value="";el("regPassword2").value="";}
 var _want=approved?((["welcomeView","loginView","registerView","waitingView"].indexOf(currentViewId)>=0)?"home":currentViewId):((loggedIn||_justRegistered)?"waitingView":((["welcomeView","loginView","registerView","paperFormView"].indexOf(currentViewId)>=0)?currentViewId:"welcomeView"));
 if(_want!==currentViewId){navStack=[];showView(_want,false,null,{back:true});}
 var active=document.querySelector("main section.active");
 renderSection(active?active.id:"welcomeView");
 if(main)requestAnimationFrame(function(){main.style.minHeight="";});
 if(focusId){var n=el(focusId);if(n&&document.activeElement!==n){try{n.focus({preventScroll:true});if(selStart!=null&&n.setSelectionRange)n.setSelectionRange(selStart,selEnd);}catch(e){}}}
}
function renderAccounts(){
 var box=el("accountList");if(!box)return;
 if(!isStaff()){setHtml(box,empty(profile?"Freigaben sehen nur ehrenamtliche Mitarbeiter/Leitung.":"Noch keine Einträge."));return;}
 var pending=data.profiles.filter(function(p){return p.status==="pending";});
 var order={pending:0,approved:1,rejected:2};
 var sorted=data.profiles.slice().sort(function(a,b){return (order[a.status]==null?3:order[a.status])-(order[b.status]==null?3:order[b.status])||String(a.display_name||"").localeCompare(String(b.display_name||""));});
 var statusLabel={pending:"⏳ wartet auf Freigabe",approved:"✅ freigegeben",rejected:"🔒 abgelehnt/gesperrt"};
 /* setHtml-Cache: unveränderte Liste wird NICHT neu gebaut, sonst geht ein
    laufender Fingertipp auf dem Button verloren (Button wird ersetzt). */
 setHtml(box,(loadErrors.profiles?empty(loadErrors.profiles):"")+
  (pending.length?'<p class="account-pending-count"><b>'+pending.length+" Konto/Konten warten auf Freigabe.</b></p>":'<p class="small">Kein Konto wartet gerade auf Freigabe.</p>')+
  listHtml(sorted,function(p){
   var actions="";
   if(isAdmin()&&p.status!=="approved")actions+='<button type="button" class="green approve-btn" data-action="approve-profile" data-id="'+esc(p.id)+'">✅ Freigeben</button>';
   if(isAdmin()&&p.status!=="rejected")actions+='<button type="button" class="grey reject-btn" data-action="reject-profile" data-id="'+esc(p.id)+'">Ablehnen / sperren</button>';
   var consentLine="";
   if(p.role==="kind"){
    var approxAge=p.birth_year?new Date().getFullYear()-p.birth_year:null;
    if(p.parent_consent_at)consentLine="<br>✅ Elternzustimmung angegeben"+(isAdmin()&&p.parent_name?" von "+esc(p.parent_name):"")+(isAdmin()&&p.parent_email?" ("+esc(p.parent_email)+")":"")+" – vor Freigabe prüfen."+(isAdmin()?"":" (Details sieht nur Leitung/Co-Leitung)");
    else if(approxAge===null||approxAge<16)consentLine="<br>⚠️ <b>Elternzustimmung fehlt / nicht angegeben</b>"+(approxAge!==null?" (ca. "+approxAge+" Jahre)":" (Alter unbekannt)")+" – unter 16 nur mit geprüfter Elternzustimmung freigeben.";
    else consentLine="<br>ℹ️ Ca. "+approxAge+" Jahre – ab 16 keine Elternzustimmung nötig.";
   }
   return '<div class="member account-row"><b>'+esc(p.display_name)+"</b> · "+esc(displayRoleName(p))+" · "+esc(statusLabel[p.status]||p.status)+(p.clubcard_code?"<br>⭐ Clubkarten-Code: <b>"+esc(displayClubCode(p))+"</b>":"")+consentLine+
   (p.volunteer_interest?"<br>🙋 Interesse an ehrenamtlicher Mitarbeit – bei Felix melden":"")+
   (p.donation_interest?"<br>💝 Freiwillige Spende gewünscht":"")+
   (actions?'<div class="account-actions">'+actions+"</div>":"")+"</div>";
  },"Noch keine Konten."));
}
function renderStats(){
 var present=data.attendance.filter(function(a){return a.visit_date===today();}).length;
 var ready=data.gift_requests.filter(function(g){return g.status!=="uebergeben";}).length;
 el("stats").innerHTML=
  '<div class="stat"><b>'+data.children.length+"</b>Kinder</div>"+
  '<div class="stat"><b>'+present+"</b>Heute anwesend</div>"+
  '<div class="stat"><b>'+data.events.length+"</b>Termine</div>"+
  '<div class="stat"><b>'+ready+"</b>Geschenk offen</div>"+
  '<div class="stat"><b>'+data.profiles.filter(function(p){return p.status==="pending";}).length+"</b>Freigaben offen</div>";
 el("badges").innerHTML=listHtml(data.help_badges.slice(0,20),function(b){return '<span class="badge">'+esc(b.badge)+" · "+esc(childName(b.child_id))+"</span>";},"Noch keine Abzeichen.");
 /* Besucher nur waehrend der Oeffnungszeiten zaehlen (v46):
    Mi/Do 15-18 Offene Tuer, Fr 16-18 Maedchen-Tag. Ausserhalb
    zeigt die Statistik geschlossen + naechste Oeffnung. */
 var visitors=visitorAttendance(),status=clubStatusAt(new Date());
 var visitorToday=visitors.filter(function(a){return a.visit_date===today();}).length;
 var bp=status.parts;
 var days=[6,5,4,3,2,1,0].map(function(back){
  var dt=new Date(Date.UTC(bp.year,bp.month-1,bp.day-back));
  var iso=dt.getUTCFullYear()+"-"+String(dt.getUTCMonth()+1).padStart(2,"0")+"-"+String(dt.getUTCDate()).padStart(2,"0");
  var dow=dt.getUTCDay(),op=clubOpening(dow);
  return{label:["So","Mo","Di","Mi","Do","Fr","Sa"][dow]+" "+iso.slice(8,10)+"."+iso.slice(5,7)+".",
   closed:!op,n:op?visitors.filter(function(a){return a.visit_date===iso;}).length:0};
 });
 var max=Math.max.apply(null,days.map(function(x){return x.n;}).concat([1]));
 var statusHtml=status.open
  ?'<div class="stat" style="grid-column:1/-1;text-align:left">🟢 <b>Jetzt geöffnet</b> · '+esc(status.opening.label)+' bis '+status.opening.end+':00 Uhr – Besucher werden jetzt gezählt.</div>'
  :'<div class="stat" style="grid-column:1/-1;text-align:left">🔴 <b>Jetzt geschlossen</b> – Besucher werden nicht gezählt.<br>Nächste Öffnung: <b>'+esc(clubNextOpeningText(status.next))+'</b></div>';
 setHtml(el("visitorStats"),statusHtml+
  '<div class="stat"><b>'+visitorToday+"</b>Besucher heute (nur Öffnungszeit)</div>"+
  '<div class="stat"><b>'+visitors.length+"</b>Besucher gesamt (nur Öffnungszeiten)</div>");
 el("statsChart").innerHTML=days.map(function(x){
  return '<div class="bar-row"><span>'+esc(x.label)+(x.closed?" · geschlossen":"")+'</span><div class="bar"><i style="width:'+Math.round(x.n/max*100)+'%"></i></div><b>'+x.n+"</b></div>";
 }).join("");
}
function renderTeam(){
 var team=data.team_members.length?data.team_members:TEAM_FALLBACK;
 el("teamList").innerHTML=team.map(function(m){return '<div class="stat"><b>'+esc(fixSybilla(m.display_name))+"</b>"+esc(m.team_role)+"<br><span class=\"small\">"+esc(m.area)+"</span></div>";}).join("");
 el("teamResponsibilities").innerHTML=(data.team_members.length?"":'<p class="small">Team-Übersicht (Konten legt die Leitung an).</p>')+team.map(function(m){return '<div class="event"><b>'+esc(fixSybilla(m.display_name))+" – "+esc(m.team_role)+"</b><br>"+esc(m.responsibilities)+"<br><span class=\"small\">"+esc(m.permissions)+"</span></div>";}).join("");
}

function renderEvents(){
 el("events").innerHTML=listHtml(data.events.slice().sort(function(a,b){var now=new Date().toISOString();var pa=String(a.starts_at)<now?1:0,pb=String(b.starts_at)<now?1:0;return pa-pb||String(a.starts_at).localeCompare(String(b.starts_at));}),function(ev){
  var regs=data.registrations.filter(function(r){return r.event_id===ev.id&&r.status==="zugesagt";});
  var wait=data.registrations.filter(function(r){return r.event_id===ev.id&&r.status==="warteliste";});
  var mine=data.registrations.filter(function(r){return r.event_id===ev.id&&r.profile_id===uid();})[0];
  return '<div class="event"><b>'+esc(ev.title)+"</b><br>"+esc(fmtDate(ev.starts_at))+(ev.ends_at?" – "+esc(fmtDate(ev.ends_at)):"")+
   "<br>"+esc(ev.location||"")+(ev.description?"<br>"+esc(ev.description):"")+
   "<br><span class=\"small\">Anmeldungen: "+regs.length+(ev.capacity?" / "+ev.capacity:"")+" · Warteliste: "+wait.length+"</span><br>"+
   (mine?actionBtn("cancel-reg",mine.id,"Anmeldung zurücknehmen ("+mine.status+")","grey"):actionBtn("join-event",ev.id,"Anmelden","green"))+
   '<button type="button" class="secondary" data-faction="event-ics" data-id="'+esc(ev.id)+'">📆 In Kalender (.ics)</button>'+
   '<button type="button" class="secondary" data-faction="event-reminder" data-id="'+esc(ev.id)+'">⏰ Erinnerung</button>'+
   (isStaff()?actionBtn("delete-event",ev.id,"Termin löschen","grey"):"")+"</div>";
 },"Noch keine Termine eingetragen.");
 fillChildSelect("holidayChild");
 el("holidayList").innerHTML=listHtml(data.registrations.filter(function(r){return true;}),function(r){
  return '<div class="event">'+esc(childName(r.child_id))+" · "+esc((data.events.filter(function(e){return e.id===r.event_id;})[0]||{}).title||"Termin")+" · "+esc(r.status)+"</div>";
 },"Noch keine Anmeldungen.");
}
function ageOf(c){return c.birth_year?new Date().getFullYear()-c.birth_year:null;}
function fillProfileSelect(id,roleFilter){
 var sel=el(id);if(!sel)return;var cur=sel.value;
 var rows=data.profiles.filter(function(p){return p.status==="approved"&&(!roleFilter||p.role===roleFilter);});
 sel.innerHTML='<option value="">Nicht verknüpft</option>'+rows.map(function(p){
  return '<option value="'+esc(p.id)+'">'+esc(p.display_name)+" ("+esc(displayRoleName(p))+")</option>";}).join("");
 if(cur)sel.value=cur;
}
function privateInfoLine(childId){
 var x=(data.child_private_info||[]).filter(function(r){return r.child_id===childId;})[0];
 if(!x||(!x.nationality&&!x.religion))return "";
 return "<br>🔒 Nur Leitung: Nationalität: "+esc(x.nationality||"–")+" · Religion: "+esc(x.religion||"–");
}
function renderMembers(){
 el("memberHint").textContent=isStaff()?"ehrenamtliche Mitarbeiter/Leitung sehen alle eingetragenen Kinder. Allergien/Medikamente nur ehrenamtliche Mitarbeiter/Leitung.":
  role()==="eltern"?"Sie sehen nur Ihr eigenes Kind (Zuordnung durch die Leitung).":
  role()==="betreuer"?"Sie sehen nur zugeordnete Kinder. Zuordnung erfolgt durch die Leitung.":
  "Du siehst nur dein eigenes Profil. Jüngere Kinder nur über Eltern.";
 var q=(el("memberSearch").value||"").toLowerCase(),f=el("memberFilter").value;
 var rows=data.children.filter(function(c){
  if(q&&String(c.first_name||"").toLowerCase().indexOf(q)<0)return false;
  var age=ageOf(c);
  if(f==="u11"&&!(age!==null&&age<11))return false;
  if(f==="ab11"&&!(age!==null&&age>=11))return false;
  if(f==="foto"&&!c.photo_permission)return false;
  if(f==="ohnefoto"&&c.photo_permission)return false;
  if(f==="geschenk"&&stampsOf(c.id)<30)return false;
  if(f==="anwesend"&&!data.attendance.some(function(a){return a.child_id===c.id&&a.visit_date===today();}))return false;
  return true;});
 el("members").innerHTML=listHtml(rows,function(c){
  var present=data.attendance.some(function(a){return a.child_id===c.id&&a.visit_date===today()&&!a.checked_out_at;});
  return '<div class="member'+(stampsOf(c.id)>=30?" ready":"")+'"><b>'+esc(c.first_name)+"</b>"+
   (ageOf(c)!==null?" · "+ageOf(c)+" Jahre":"")+" · "+stampsOf(c.id)+"/30 Stempel"+
   (c.clubcard_code?" · "+esc(childClubCode(c)):"")+"<br><span class=\"small\">Fotoerlaubnis: "+(c.photo_permission?"ja":"nein")+
   " · Heute: "+(present?"jetzt da":data.attendance.some(function(a){return a.child_id===c.id&&a.visit_date===today();})?"schon gegangen/abgeholt":"nicht eingecheckt")+"</span>"+
   (c.pickup_persons?"<br>Abholberechtigt: "+esc(c.pickup_persons):"")+
   (c.emergency_contact?"<br>Notfallkontakt: "+esc(c.emergency_contact):"")+
   (isStaff()&&c.allergies_medication?"<br>⚠️ Allergien/Medikamente: "+esc(c.allergies_medication):"")+
   (isStaff()&&(c.street||c.postal_code||c.city)?"<br>🏠 "+esc([c.street,[c.postal_code,c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")):"")+
   (isStaff()&&c.school_kita?"<br>🏫 Schule/Kita: "+esc(c.school_kita):"")+
   (isStaff()&&(c.father_first_name||c.mother_first_name)?"<br>👨‍👩‍👧 Vater: "+esc(c.father_first_name||"–")+" · Mutter: "+esc(c.mother_first_name||"–"):"")+
   (isStaff()&&c.child_phone?"<br>📱 Handy Kind: "+esc(c.child_phone):"")+
   (isStaff()&&c.parent_email?"<br>✉️ E-Mail Eltern: "+esc(c.parent_email):"")+
   (isStaff()&&c.notes?"<br>📝 Bemerkungen: "+esc(c.notes):"")+
   (isStaff()&&c.volunteer_interest?"<br>🙋 Interesse an ehrenamtlicher Mitarbeit – bei Felix melden":"")+
   (isStaff()&&c.donation_interest?"<br>💝 Freiwillige Spende gewünscht":"")+
   (isAdmin()?privateInfoLine(c.id):"")+
   (isStaff()?'<br>'+actionBtn("checkin-child",c.id,present?"Heute schon eingecheckt":(isStampDay(today())?"Anwesend + 1 Stempel":"Anwesend eintragen (heute kein Stempel)"),"green"):"")+"</div>";
 },"Noch keine Kinder eingetragen. Die Leitung/ehrenamtliche Mitarbeiter tragen Kinder nach der Anmeldung im Club ein.");
 ["careChild","cardChild","tutorChild","helpChild"].forEach(function(id){fillChildSelect(id);});
 fillProfileSelect("newChildParent","eltern");fillProfileSelect("newChildProfile","kind");fillProfileSelect("careCaregiverProfile","betreuer");
}
function renderCare(){
 var allowed=isStaff()||role()==="betreuer";
 setHtml(el("careLocked"),allowed?"":empty("Dieser Bereich ist nur für berechtigte ehrenamtliche Mitarbeiter/Leitung und zuständige Betreuer."));
 el("careForm").style.display=allowed?"":"none";
 if(!allowed)return;
 el("careSummary").innerHTML=listHtml(data.child_care_info,function(x){
  return '<div class="event"><b>'+esc(childName(x.child_id))+"</b> · "+esc(x.living_form||"")+
   (x.facility?" · "+esc(x.facility):"")+(x.pickup_rule?"<br>Abholregel: "+esc(x.pickup_rule):"")+
   (x.caregiver_name?"<br>Betreuer: "+esc(x.caregiver_name):"")+"</div>";
 },"Noch keine Betreuungs-/Abholinfos eingetragen.");
}
function renderBirthdays(){
 var sel=el("birthdayMonth");
 if(sel.options.length<2){for(var i=1;i<=12;i++){var o=document.createElement("option");o.value=i;o.textContent=new Date(2026,i-1,1).toLocaleDateString("de-DE",{month:"long"});sel.appendChild(o);}}
 var m=sel.value;
 var rows=data.children.filter(function(c){return c.birthday_month&&(m==="alle"||String(c.birthday_month)===String(m));});
 el("birthdays").innerHTML=listHtml(rows,function(c){return '<div class="event">🎂 <b>'+esc(c.first_name)+"</b> · "+esc(c.birthday_day||"?")+"."+esc(c.birthday_month)+".</div>";},"Noch keine Geburtstage eingetragen.");
}
function renderQr(){
 renderTodayStamp();
 el("qrCodes").innerHTML=isStaff()?listHtml(data.children.filter(function(c){return c.clubcard_code;}),function(c){
  return '<button class="secondary" data-qr="'+esc(childClubCode(c))+'">'+esc(childClubCode(c))+" · "+esc(c.first_name)+"</button>";
 },"Noch keine Clubkarten-Codes vorhanden. Die App vergibt sie automatisch fortlaufend (K01, K02 …)."):empty("Clubkarten-Codes sehen nur ehrenamtliche Mitarbeiter/Leitung.");
}
function channelAllowed(ch){
 if(ch==="Alle")return true;
 if(ch==="Eltern")return["eltern","betreuer"].indexOf(role())>=0||isStaff();
 if(ch==="Kinder ab 11")return role()==="kind"||isStaff();
 if(ch==="Mitarbeiter")return isStaff()||role()==="praktikant"; /* Kanal-Wert alt, Anzeige: Ehrenamtliche Mitarbeiter */
 if(ch==="Offene Tür"||ch==="Ausflüge & Ferien")return true;
 if(ch==="Mädchen-Tag"||ch==="Nachhilfe")return["kind","eltern","betreuer"].indexOf(role())>=0||isStaff();
 return false;
}
function renderChat(){
 var ch=el("channel").value;
 if(!channelAllowed(ch)){el("messages").innerHTML=empty("Dieser Kanal ist für deine Rolle nicht freigegeben.");}
 else{
  var rows=data.messages.filter(function(m){return(m.channel||"Alle")===ch&&(m.status==="approved"||isStaff()||m.author_id===uid());})
   .sort(function(a,b){return String(a.created_at).localeCompare(String(b.created_at));});
  el("messages").innerHTML=listHtml(rows,function(m){
   return '<div class="msg'+(m.status!=="approved"?" pending":"")+'"><b>'+esc(profileName(m.author_id)||roleName(m.author_role))+"</b> · "+esc(fmtDate(m.created_at))+
    (m.status==="pending"?" · wartet auf Freigabe":m.status==="rejected"?" · abgelehnt":"")+"<br>"+esc(m.body)+
    (_translations[m.id]?"<br><span class=\"small\">"+esc(_translations[m.id])+"</span>":"")+
    '<br><button type="button" class="secondary" data-faction="speak-msg" data-id="'+esc(m.id)+'">🔊 Vorlesen</button>'+
    '<button type="button" class="secondary" data-faction="translate-msg" data-id="'+esc(m.id)+'">🌍 Übersetzen (Basis)</button></div>';
  },"Noch keine Nachrichten in diesem Kanal.");
 }
 var pending=data.messages.filter(function(m){return m.status==="pending";});
 el("moderation").innerHTML=isStaff()?listHtml(pending,function(m){
  return '<div class="msg pending"><b>'+esc(profileName(m.author_id)||roleName(m.author_role))+"</b> · "+esc(m.channel||"Alle")+"<br>"+esc(m.body)+"<br>"+
   actionBtn("approve-msg",m.id,"Freigeben","green")+actionBtn("reject-msg",m.id,"Ablehnen","grey")+"</div>";
 },"Keine Nachrichten warten auf Freigabe."):empty("Moderation nur für ehrenamtliche Mitarbeiter/Leitung.");
}
function selectedChild(id){var v=el(id)&&el(id).value;return data.children.filter(function(c){return c.id===v;})[0]||null;}
function renderCard(){
 renderTodayStamp();
 var c=selectedChild("cardChild");
 if(!c){el("stampText").textContent="Noch kein Kind eingetragen.";el("stamps").innerHTML="";el("giftBox").innerHTML="";el("giftTasks").innerHTML="";el("giftStatus").innerHTML="";el("giftLog").innerHTML=empty("Noch keine Einträge.");return;}
 var n=stampsOf(c.id);
 setHtml(el("stampText"),"<b>"+esc(c.first_name)+"</b>: "+n+" von 30 Stempeln"+(c.clubcard_code?" · "+esc(childClubCode(c)):""));
 var stampDates=stampDatesOf(c.id,n),stampEmojis=stampEmojisOf(c.id,n);
 var html="";for(var i=1;i<=30;i++)html+='<div class="stamp'+(i<=n?" on":"")+'" title="Stempel '+i+(i<=n&&stampDates[i-1]?" · "+stampDayName(stampDates[i-1])+" "+stampDates[i-1]:"")+'">'+(i<=n?stampEmojis[i-1]:i)+"</div>";
 setHtml(el("stamps"),html);
 setHtml(el("giftBox"),n>=30?'<p class="gift">🎁 30 Stempel erreicht! Geschenk wird vorbereitet.</p>':"");
 var reqs=data.gift_requests.filter(function(g){return g.child_id===c.id;});
 el("giftTasks").innerHTML=isStaff()?listHtml(reqs.filter(function(g){return g.status!=="uebergeben";}),function(g){
  return '<p class="gift">🎁 Aufgabe für Felix: Geschenk für '+esc(c.first_name)+" aussuchen · Status: "+esc(g.status)+(g.gift_name?" · "+esc(g.gift_name):"")+"</p>";
 },"Keine offene Geschenk-Aufgabe."):"";
 el("giftStatus").innerHTML=reqs.some(function(g){return g.status!=="uebergeben";})?'<p class="event">🎁 Geschenk wird vorbereitet.</p>':"";
 el("giftHelp").textContent=isStaff()?"Felix sucht das Geschenk aus. Süßigkeit nur, wenn Eltern/Allergie geprüft ist. Karte startet erst nach Übergabe neu.":"Bei 30 Stempeln bereitet Felix ein Geschenk vor.";
 el("giftLog").innerHTML=listHtml(data.gift_log.filter(function(g){return g.child_id===c.id;}),function(g){
  return '<div class="event">🎁 '+esc(g.gift)+" · "+esc(fmtDate(g.given_at))+"</div>";
 },"Noch keine Geschenke übergeben.");
}
var mediaUrlCache={};
function renderMedia(){
 el("gallery").innerHTML=listHtml(data.media.filter(function(m){return m.status==="approved"&&m.photo_permission_confirmed;}),function(m){
  var media=m.storage_path?'<div class="media-slot" data-media-path="'+esc(m.storage_path)+'" data-media-kind="'+esc(m.kind)+'"></div>':"";
  return '<div class="event">'+(m.kind==="Video"?"🎬":"📷")+" <b>"+esc(m.title)+"</b> · "+esc(fmtDate(m.created_at))+media+"</div>";
 },"Noch keine freigegebenen Fotos/Videos.");
 document.querySelectorAll(".media-slot").forEach(function(slot){
  var path=slot.dataset.mediaPath,kind=slot.dataset.mediaKind;
  var show=function(url){slot.innerHTML=kind==="Video"?'<video src="'+esc(url)+'" controls preload="metadata"></video>':'<img src="'+esc(url)+'" alt="Foto aus dem Felix Kids Club" loading="lazy" style="max-width:100%;border-radius:14px">';};
  if(mediaUrlCache[path]){show(mediaUrlCache[path]);return;}
  if(!session)return;
  api("/storage/v1/object/sign/"+(CFG.storageBucket||"media")+"/"+path.split("/").map(encodeURIComponent).join("/"),
   {method:"POST",body:{expiresIn:3600}})
  .then(function(r){var url=SUPA_URL+"/storage/v1"+(r.signedURL||r.signedUrl||"");
   if(r.signedURL||r.signedUrl){mediaUrlCache[path]=url;if(slot.isConnected)show(url);}})
  .catch(function(){if(slot.isConnected)slot.innerHTML='<span class="small">Datei konnte nicht geladen werden.</span>';});
 });
 el("mediaModeration").innerHTML=isStaff()?listHtml(data.media.filter(function(m){return m.status==="pending";}),function(m){
  return '<div class="event"><b>'+esc(m.title)+"</b> · "+esc(m.kind)+" · Fotoerlaubnis bestätigt: "+(m.photo_permission_confirmed?"ja":"nein")+"<br>"+
   actionBtn("approve-media",m.id,"Freigeben","green")+actionBtn("reject-media",m.id,"Ablehnen","grey")+"</div>";
 },"Keine Medien warten auf Freigabe."):empty("Moderation nur für ehrenamtliche Mitarbeiter/Leitung.");
}

function simpleList(id,rows,fn,emptyText){setHtml(el(id),listHtml(rows,fn,emptyText));}
function renderMore(){
 simpleList("polls",data.polls,function(p){
  var opts=Array.isArray(p.options)?p.options:["Ja","Nein"];
  var votes=data.poll_votes.filter(function(v){return v.poll_id===p.id;});
  return '<div class="event"><b>'+esc(p.question)+"</b><br>"+opts.map(function(o,i){
   return '<button class="secondary" data-action="vote" data-id="'+esc(p.id)+'" data-opt="'+i+'">'+esc(o)+" ("+votes.filter(function(v){return v.option_index===i;}).length+")</button>";}).join("")+"</div>";
 },"Noch keine Umfragen.");
 simpleList("tasks",data.staff_tasks.filter(function(t){return !/^(QUAL:|HOURS:|CLOSE:)/.test(String(t.task||""));}),function(t){
  return '<div class="event">'+(t.done?"✅ ":"⬜ ")+"<b>"+esc(t.task)+"</b>"+(t.category?" · "+esc(t.category):"")+(t.assigned_name?" · zuständig: "+esc(t.assigned_name):"")+
   (isStaff()&&!t.done?actionBtn("done-task",t.id,"Erledigt","green"):"")+"</div>";
 },"Noch keine Aufgaben.");
 simpleList("dutyList",data.duty_roster,function(d){
  return '<div class="event"><b>'+esc(fmtDate(d.starts_at))+"</b>"+(d.task?" · "+esc(d.task):"")+(d.done?" · erledigt":"")+
   (d.swap_status?"<br>🔁 Tausch: "+esc(d.swap_status)+(d.swap_note?" · "+esc(d.swap_note):""):"")+
   '<br><button type="button" class="secondary" data-faction="duty-swap" data-id="'+esc(d.id)+'">🔁 Tausch anfragen</button>'+
   (isStaff()&&d.swap_status==="angefragt"?'<button type="button" class="green" data-faction="duty-swap-accept" data-id="'+esc(d.id)+'">✅ Tausch bestätigen</button>':"")+"</div>";
 },"Noch kein Dienstplan eingetragen.");
 simpleList("shoppingList",data.shopping_items,function(s){
  return '<div class="event">'+(s.done?"✅ ":"⬜ ")+esc(s.item)+(s.quantity?" · "+esc(s.quantity):"")+
   (s.photo_path&&isStaff()?'<div class="shopping-photo-slot" data-path="'+esc(s.photo_path)+'"></div>':"")+
   (isStaff()&&!s.done?actionBtn("done-shopping",s.id,"Erledigt","green"):"")+"</div>";
 },"Noch keine Einträge auf der Einkaufsliste.");
 simpleList("lostList",data.lost_found,function(l){
  return '<div class="event"><b>'+esc(l.item)+"</b>"+(l.found_where?" · "+esc(l.found_where):"")+" · "+esc(l.status)+
   (isStaff()&&l.status!=="abgeholt"?actionBtn("lost-done",l.id,"Abgeholt","green"):"")+"</div>";
 },"Noch keine Fundstücke eingetragen.");
 var docs=data.documents;
 var docReads=data.parent_feedback.filter(function(x){return x.rating==="Dokument";});
 el("documents").innerHTML=(docs.length?docs.map(function(d){
   var mine=docReads.some(function(x){return x.author_id===uid()&&String(x.body||"").indexOf(d.id)>=0;});
   var n=docReads.filter(function(x){return String(x.body||"").indexOf(d.id)>=0;}).length;
   return '<div class="event">📄 <b>'+esc(d.title)+"</b> · "+esc(d.kind)+' · Stand '+esc(fmtDate(d.created_at))+
    (isStaff()?' · ✅ '+n+"× bestätigt":"")+
    (mine?'<br><span class="small">✅ Gelesen & einverstanden (diese Version)</span>':
     '<br><button type="button" class="green" data-doc-agree="'+esc(d.id)+'" data-doc-title="'+esc(d.title)+'">✅ Gelesen & einverstanden</button>')+"</div>";}).join(""):empty("Noch keine Dokumente hochgeladen."))+
  '<p class="small">Vorlagen herunterladen:</p>'+
  ["Anmeldung","Fotoerlaubnis","Regeln"].map(function(t){return '<button class="secondary" data-template="'+t+'">'+t+"-Vorlage</button>";}).join("");
}

/* v65 Spenden-IBAN offiziell · v64 Sybilla kocht (Standard) · v63 Essensplan Hauptspeise/Salat/Nachtisch (v62 Küche 15-17 + Status): strukturierte Angaben im vorhandenen Kochplan
   gespeichert (kein neues SQL nötig, alte Einträge bleiben lesbar). */
var ALLERGENS=["Gluten","Krebstiere","Eier","Fisch","Erdnüsse","Soja","Milch/Laktose","Schalenfrüchte/Nüsse","Sellerie","Senf","Sesam","Schwefeldioxid/Sulfite","Lupinen","Weichtiere"];
function parseFood(c){
 var d={kind:"🍽️ Essen",date:"",time:"",timeFrom:"15:00",timeTo:"17:00",status:"da",statusAt:"",who:"Sybilla",diet:[],allergens:[],ingredients:"",parts:null,bring:"",signup:"",photo:""};
 try{if(String(c.ingredients||"").indexOf("ESSEN1:")===0){var j=JSON.parse(String(c.ingredients).slice(7));Object.keys(d).forEach(function(k){if(j[k]!=null)d[k]=j[k];});}else d.ingredients=c.ingredients||"";}catch(e){d.ingredients=c.ingredients||"";}
 if(!d.allergens.length&&c.allergy_warning)d.allergens=[String(c.allergy_warning).replace(/^Allergene prüfen:\s*/,"")];
 if(!d.parts||typeof d.parts!=="object")d.parts={main:{name:c.title||"",diet:d.diet||[],allergens:d.allergens||[],ingredients:d.ingredients||""},salad:{name:"",diet:[],allergens:[],ingredients:""},dessert:{name:"",diet:[],allergens:[],ingredients:""}};
 ["main","salad","dessert"].forEach(function(k){var p=d.parts[k]||{};d.parts[k]={name:p.name||(k==="main"?(c.title||""):""),diet:p.diet||[],allergens:p.allergens||[],ingredients:p.ingredients||""};});
 if(!d.date&&/^\d{4}-\d{2}-\d{2}/.test(String(c.planned_at||"")))d.date=String(c.planned_at).slice(0,10);
 if(!String(d.who||"").trim()||isSybillaName(d.who))d.who="Sybilla";
 return d;
}
function foodWhen(c,d){
 if(d.date){var p=d.date.split("-");var dt=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));
  var day=["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"][dt.getUTCDay()];
  return day+", "+p[2]+"."+p[1]+"."+p[0]+" · 👩‍🍳 Küche "+(d.timeFrom||"15:00")+"–"+(d.timeTo||"17:00")+" Uhr";}
 return c.planned_at||"Termin folgt";
}
function foodStatusHtml(d){
 if(d.status==="leer")return '<div class="food-status leer">❌ Kein Essen mehr da'+(d.statusAt?"<br><span>Seit "+esc(d.statusAt)+" Uhr ist das Essen alle.</span>":"")+'</div>';
 if(d.status==="wenig")return '<div class="food-status wenig">⚠️ Nur noch wenig Essen da – bitte schnell kommen!</div>';
 return '<div class="food-status da">✅ Essen ist da</div>';
}
function foodStatusBtns(c,d){
 if(!isStaff())return "";
 function b(st,label,cls){return '<button type="button" class="'+cls+'" data-action="food-status" data-id="'+esc(c.id)+'" data-status="'+st+'"'+(d.status===st?' disabled':'')+'>'+label+'</button>';}
 return '<div class="food-status-btns"><span class="small"><b>Status setzen (Team):</b></span><br>'+b("da","✅ Essen da","green")+" "+b("wenig","⚠️ Wenig da","orange")+" "+b("leer","❌ Kein Essen mehr","red")+"</div>";
}
function foodPartsHtml(d,compact){
 var defs=[["main","🍽️","Hauptspeise"],["salad","🥗","Salat"],["dessert","🍮","Nachtisch"]];
 return '<div class="food-parts">'+defs.map(function(x){
  var p=(d.parts&&d.parts[x[0]])||{name:"",diet:[],allergens:[],ingredients:""};
  var badges=(p.diet||[]).map(function(v){return '<span class="badge green">'+esc(v)+'</span>';}).join(" ");
  return '<div class="food-part food-part-'+x[0]+'"><b>'+x[1]+" "+x[2]+':</b> '+(p.name?'<b>'+esc(p.name)+'</b>':'<span class="small">nicht eingetragen</span>')+
   (badges?"<br>"+badges:"")+
   (p.name?(p.allergens&&p.allergens.length?'<br><span class="allergy-warn">⚠️ Allergene: '+esc(p.allergens.join(", "))+'</span>':'<br><span class="small">Allergene: keine angegeben – bei Allergie Team fragen.</span>'):"")+
   (!compact&&p.ingredients?"<br>🧾 Zutaten: "+esc(p.ingredients):"")+'</div>';
 }).join("")+'</div>';
}

/* v77 Allergie-Abgleich: eigenes Kind vs. Essensplan-Allergene */
function allergyClashHtml(d){
 var allergens=[];["main","salad","dessert"].forEach(function(k){((d.parts||{})[k]||{}).allergens&&allergens.push.apply(allergens,d.parts[k].allergens);});
 if(!allergens.length||!data.children)return "";
 var syn={"Gluten":["gluten","weizen","mehl"],"Eier":["ei","eier"],"Milch/Laktose":["milch","laktose","käse","kaese"],"Erdnüsse":["erdnuss","erdnüsse","erdnuesse"],"Schalenfrüchte/Nüsse":["nuss","nüsse","nuesse","haselnuss","mandel"],"Soja":["soja"],"Fisch":["fisch"],"Sesam":["sesam"],"Sellerie":["sellerie"],"Senf":["senf"]};
 var hits=[];
 (data.children||[]).forEach(function(c){
  if(role()==="eltern"&&c.parent_id!==uid())return;
  if(role()==="kind"&&c.child_profile_id!==uid())return;
  if(role()!=="eltern"&&role()!=="kind")return;
  var txt=String(c.illnesses_allergies||c.allergies_medication||"").toLowerCase();if(!txt)return;
  allergens.forEach(function(al){var words=syn[al]||[String(al).toLowerCase()];if(words.some(function(w){return txt.indexOf(w)>=0;}))hits.push(c.first_name+": "+al);});
 });
 return hits.length?'<div class="food-status leer">🚨 <b>Allergie-Achtung für dein Kind:</b> '+esc(hits.join(", "))+' – bitte vor dem Essen Team fragen!</div>':"";
}
function foodHtml(c,compact){
 var d=parseFood(c);
 return '<div class="event food-item">'+foodStatusHtml(d)+allergyClashHtml(d)+(d.photo?'<img class="food-photo" src="'+esc(d.photo)+'" alt="Foto vom Essen">':"")+
  '<b>'+esc(d.kind)+" Menü</b><br>📅 "+esc(foodWhen(c,d))+" · 👩‍🍳 <b>"+esc(d.who||"Sybilla")+" kocht</b>"+(!isSybillaName(d.who||"Sybilla")?" (Vertretung)":"")+
  foodPartsHtml(d,compact)+
  (d.bring?"<br>🎒 Bitte mitbringen: <b>"+esc(d.bring)+"</b>":"<br>🎒 Mitbringen: nichts nötig")+
  (d.signup?"<br>✍️ Anmeldung: "+esc(d.signup):"")+
  "<br>💶 Kosten: <b>kostenlos</b>"+
  foodStatusBtns(c,d)+(isStaff()?actionBtn("delete-cooking",c.id,"Löschen","grey"):"")+"</div>";
}
function sortedFood(){
 return (data.cooking_plans||[]).slice().sort(function(a,b){
  var da=parseFood(a),db=parseFood(b);
  return String(da.date||a.planned_at||"9999").localeCompare(String(db.date||b.planned_at||"9999"));});
}
function renderHomeFood(){
 var box=el("homeFood");if(!box)return;
 var t=today();
 var rows=sortedFood().filter(function(c){var d=parseFood(c);return !d.date||d.date>=t;});
 setHtml(box,rows.length?foodHtml(rows[0],true):empty("Noch kein Essen eingetragen. Sybilla kocht – das Team trägt hier ein, was es gibt."));
 var card=el("foodHomeCard");if(card)card.hidden=!isApproved();
}
var _cookPhotoData="";
function renderClub(){
 simpleList("tutorList",data.tutoring_bookings,function(b){
  return '<div class="event"><b>'+esc(childName(b.child_id))+"</b> · "+esc(b.subject)+" · "+esc(b.desired_at)+" · "+esc(b.status)+
   " · zuständig: "+esc(b.assigned_name||"Monika")+(b.note?"<br>"+esc(b.note):"")+
   (isStaff()&&b.status==="angefragt"?actionBtn("tutor-ok",b.id,"Bestätigen (Monika)","green")+actionBtn("tutor-no",b.id,"Ablehnen","grey"):"")+"</div>";
 },"Noch keine Nachhilfe-Anfragen.");
 simpleList("creativeList",data.creative_offers,function(o){
  var regs=data.creative_registrations.filter(function(r){return r.offer_id===o.id;});
  var mine=regs.filter(function(r){return data.children.some(function(c){return c.id===r.child_id;});})[0];
  return '<div class="event"><b>'+esc(o.title)+"</b> · "+esc(o.starts_at)+" · Plätze: "+regs.filter(function(r){return r.status==="angemeldet";}).length+"/"+o.capacity+
   " · Warteliste: "+regs.filter(function(r){return r.status==="warteliste";}).length+"<br>"+
   actionBtn("join-creative",o.id,"Kind anmelden","green")+(isStaff()?actionBtn("delete-creative",o.id,"Löschen","grey"):"")+"</div>";
 },"Noch keine Kreativangebote eingetragen.");
 setHtml(el("cookingList"),sortedFood().length?sortedFood().map(function(c){return foodHtml(c,false);}).join(""):empty("Noch kein Essen eingetragen. Team kann unten Hauptspeise, Salat, Nachtisch, Datum, Allergene und Mitbringen eintragen."));
 renderHomeFood();
 simpleList("lendingList",data.lending_items,function(l){
  return '<div class="event"><b>'+esc(l.name)+"</b> · "+esc(l.status)+(l.borrower_name?" · "+esc(l.borrower_name):"")+(l.due_at?" · Rückgabe: "+esc(l.due_at):"")+
   (isStaff()?(l.status==="verfügbar"?actionBtn("lend",l.id,"Ausleihen","green"):actionBtn("return-lend",l.id,"Rückgabe","secondary")):"")+"</div>";
 },"Noch keine Gegenstände in der Ausleihliste.");
 simpleList("sprechtagList",data.consultation_days,function(d){
  var slots=data.consultation_slots.filter(function(s){return s.consultation_day_id===d.id;});
  var interests=data.consultation_open_interests.filter(function(s){return s.consultation_day_id===d.id;});
  return '<div class="event"><b>'+esc(d.title)+"</b> · "+esc(d.scheduled_at)+" · "+(d.mode==="offen"?"Offene Tür ohne Termin":"Terminvergabe")+
   (d.note?"<br>"+esc(d.note):"")+"<br>"+
   (d.mode==="offen"?actionBtn("sprechtag-interest",d.id,"Ich komme (Interesse)","green")+' <span class="small">'+interests.length+" Interessierte</span>"
    :slots.map(function(s){return s.booked_name?'<span class="badge grey">'+esc(s.slot_label)+" belegt</span>":'<button class="green" data-action="book-slot" data-id="'+esc(s.id)+'">'+esc(s.slot_label)+" buchen</button>";}).join(""))+
   (isStaff()?actionBtn("delete-sprechtag",d.id,"Löschen","grey"):"")+"</div>";
 },"Noch kein Sprechtag eingetragen.");
 var goals=["Essen","Material","Ausflüge","Geschenke Clubkarte","Feste","Sonstiges"];
 var goalTargets={"Essen":500,"Material":300,"Ausflüge":400,"Geschenke Clubkarte":200,"Feste":300,"Sonstiges":200};
 el("donationGoals").innerHTML=goals.map(function(g){
  var sum=data.donations.filter(function(d){return d.goal===g;}).reduce(function(a,d){return a+(Number(d.amount)||0);},0);
  var target=goalTargets[g]||200,pct=Math.min(100,Math.round(sum/target*100));
  return '<div class="stat"><b>'+esc(g)+"</b>"+sum.toFixed(2)+" € von "+target+" € Ziel ("+pct+"%)"+
   '<div class="bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div>'+
   '<span class="small">Freiwillig – niemand muss spenden.</span></div>';}).join("");
 simpleList("donationList",isAdmin()?data.donations:[],function(d){
  return '<div class="event">💝 <b>'+esc(d.anonymous?"Anonym":d.donor_name)+"</b> · "+esc(d.description)+" · "+esc(d.goal||"")+(Number(d.amount)?" · "+Number(d.amount).toFixed(2)+" €":"")+"</div>";
 },isAdmin()?"Noch keine Spenden eingetragen.":"Spenden-Details sieht nur die Leitung (Felix/Sybilla) und Co-Leitung Dustin.");
 el("donationAdmin").innerHTML=isAdmin()?'<p class="event">Gesamt eingetragen: <b>'+data.donations.reduce(function(a,d){return a+(Number(d.amount)||0);},0).toFixed(2)+" €</b> · "+data.donations.length+" Einträge. Keine Zahlungsabwicklung in der App.</p>":empty("Nur Leitung.");
 simpleList("emergencyList",isStaff()?data.emergency_alerts:[],function(e){
  return '<div class="event">🚨 '+esc(fmtDate(e.created_at))+" · "+esc(e.note||"Notfall gemeldet")+" · "+(e.done?"erledigt":"offen")+
   (!e.done?actionBtn("emergency-done",e.id,"Erledigt","green"):"")+
   (isAdmin()?'<br><button type="button" class="pink" data-action="delete-emergency" data-id="'+esc(e.id)+'">🗑️ Notfallprotokoll löschen</button>':"")+"</div>";
 },isStaff()?"Keine Notfall-Einträge.":"Notfall-Protokoll nur für ehrenamtliche Mitarbeiter/Leitung.");
 var w=data.weather_notes[0];
 el("weatherHint").textContent=w?w.hint:"Noch kein Wetter-Hinweis eingetragen.";
 simpleList("tripChecklist",data.trip_checklist_items,function(t){
  return '<div class="event">'+(t.done?"✅ ":"⬜ ")+esc(t.label)+(isStaff()&&!t.done?actionBtn("trip-done",t.id,"Abhaken","green"):"")+"</div>";
 },"Noch keine Checklisten-Punkte eingetragen.");
 simpleList("wishList",data.wish_box.filter(function(x){return x.status==="approved";}),function(x){
  return '<div class="event">💡 '+esc(x.body)+"</div>";},"Noch keine freigegebenen Wünsche.");
 simpleList("wishModeration",isStaff()?data.wish_box.filter(function(x){return x.status==="pending";}):[],function(x){
  return '<div class="event">💡 '+esc(x.body)+"<br>"+actionBtn("approve-wish",x.id,"Freigeben","green")+actionBtn("reject-wish",x.id,"Ablehnen","grey")+"</div>";
 },isStaff()?"Keine Wünsche warten auf Freigabe.":"Moderation nur für ehrenamtliche Mitarbeiter/Leitung.");
 renderReport();
}
function reportText(){
 var month=el("reportMonth").value||today().slice(0,7);
 var att=data.attendance.filter(function(a){return String(a.visit_date).indexOf(month)===0;});
 return "Monatsbericht Felix Kids Club – "+month+"\nEmpfänger: Felix (Leitung), Sybilla (2. Leitung), Dustin (Co-Leitung, ehrenamtlicher Mitarbeiter)\n"+
 "Kinder eingetragen: "+data.children.length+"\nAnwesenheiten im Monat: "+att.length+"\nTermine: "+data.events.length+
 "\nNachhilfe-Anfragen: "+data.tutoring_bookings.length+" (zuständig: Monika)\nAufgaben offen: "+data.staff_tasks.filter(function(t){return!t.done;}).length+" (Organisation: Micha)"+
 "\nSpenden eingetragen: "+data.donations.length+" ("+data.donations.reduce(function(a,d){return a+(Number(d.amount)||0);},0).toFixed(2)+" €)\nGeschenke übergeben: "+data.gift_log.length;
}
function renderReport(){
 setHtml(el("monthlyReport"),isAdmin()?'<div class="report">'+esc(reportText())+"</div>":empty("Monatsbericht nur für Leitung (Felix, Sybilla) und Co-Leitung Dustin."));
 el("reportDownload").disabled=!isAdmin();
}

var LANG_Q=[["Welches Tier sagt „Wau“?",["Hund","Katze","Vogel"],0],["Wie heißt die Farbe des Himmels?",["Grün","Blau","Rot"],1],["Was trinkt man?",["Stein","Wasser","Sand"],1]];
var RIGHTS_Q=[["Darfst du im Club deine Meinung sagen?",["Ja, respektvoll","Nein, nie","Nur Erwachsene"],0],["Was machst du, wenn dich jemand ärgert?",["Zurückschlagen","Ehrenamtlichen Mitarbeiter holen","Wegrennen und nichts sagen"],1],["Gehören deine Fotos dir?",["Nein","Ja, Fotoerlaubnis ist wichtig","Egal"],1]];
var langIdx=0,rightsIdx=0,mathA=0,mathB=0;
function quizRender(idQ,idO,idInfo,qs,idx,action){
 var q=qs[idx%qs.length];el(idQ).textContent=q[0];
 el(idO).innerHTML=q[1].map(function(o,i){return '<button class="secondary" data-action="'+action+'" data-opt="'+i+'">'+esc(o)+"</button>";}).join("");
}
function newMath(){mathA=2+Math.floor(Math.random()*9);mathB=2+Math.floor(Math.random()*9);
 el("mathQuestion").textContent="Was ist "+mathA+" + "+mathB+"?";el("mathAnswer").value="";el("mathInfo").textContent="";}
function renderDiscover(){
 renderFriends();
 simpleList("tournamentList",data.tournaments,function(t){
  var regs=data.tournament_registrations.filter(function(r){return r.tournament_id===t.id;});
  return '<div class="event">🏆 <b>'+esc(t.kind)+"</b> · "+esc(t.scheduled_label)+" · "+regs.length+" angemeldet"+(t.result?" · Ergebnis: "+esc(t.result):"")+
   "<br>"+actionBtn("join-tournament",t.id,"Kind anmelden","green")+"</div>";
 },"Noch keine Turniere eingetragen.");
 simpleList("musicList",data.music_offers,function(m){
  var regs=data.music_registrations.filter(function(r){return r.offer_id===m.id;});
  return '<div class="event">🎵 <b>'+esc(m.title)+"</b> · "+esc(m.scheduled_label)+" · "+regs.length+" angemeldet<br>"+actionBtn("join-music",m.id,"Kind anmelden","green")+"</div>";
 },"Noch keine Musik-/Tanzangebote eingetragen.");
 el("movementInfo").textContent="Jeden Tag ein bisschen bewegen und entspannen.";
 el("movementList").innerHTML=["🤸 Hampelmänner: 10-mal springen","🧘 Tief atmen: 4 Sekunden ein, 4 aus","🏃 Auf der Stelle laufen: 30 Sekunden","🦋 Schmetterling: Arme langsam bewegen"].map(function(x){return '<div class="event">'+esc(x)+"</div>";}).join("");
 quizRender("languageQuestion","languageOptions","languageInfo",LANG_Q,langIdx,"lang-answer");
 quizRender("rightsQuestion","rightsOptions","rightsInfo",RIGHTS_Q,rightsIdx,"rights-answer");
 if(!mathA)newMath();
 var fbRows=data.parent_feedback.filter(function(f){return /⭐/.test(String(f.rating||""));});
 simpleList("feedbackList",isStaff()?fbRows:[],function(f){return '<div class="event">'+esc(f.rating||"")+"<br>"+esc(f.body||"")+"</div>";},"Noch kein Feedback.");
}
function renderFeedbackIntro(){
 var quick=el("feedbackQuick"),ta=el("feedbackText");if(!quick)return;
 var chips=role()==="kind"?["😊 Es macht Spaß","🍽️ Essen war lecker","⚽ Ich wünsche mir mehr Sport","🎨 Ich wünsche mir mehr Basteln","💡 Ich habe eine Idee","😕 Etwas war nicht gut"]:["Allgemein","Essen","Angebote & Spiele","Termine","App","Team","Idee / Wunsch","Problem"];
 quick.innerHTML=chips.map(function(c){return '<button type="button" class="secondary" data-feedback-quick="'+esc(c)+'">'+esc(c)+"</button>";}).join("");
 quick.querySelectorAll("[data-feedback-quick]").forEach(function(b){b.onclick=function(){
   var clean=b.dataset.feedbackQuick.replace(/^[^A-Za-zÄÖÜäöüß]+/,"");
   if(ta){ta.value=ta.value.trim()?ta.value.trim()+" "+clean+".":clean+".";ta.focus();}
  };});
}
function renderFeedbackStars(){
 var box=el("feedbackStars");if(!box)return;
 var cur=el("feedbackRating").value;
 var n=(cur.match(/⭐/g)||[]).length||5;
 setHtml(box,[1,2,3,4,5].map(function(i){
  return '<button type="button" class="star-btn'+(i<=n?" on":"")+'" data-faction="feedback-star" data-id="'+i+
   '" aria-label="'+i+' Sterne" aria-checked="'+(i===n)+'">'+(i<=n?"⭐":"☆")+"</button>";}).join("")+
  '<span class="small"> '+n+" von 5 Sternen</span>");
}
function renderShoppingPhotoOptions(){
 var sel=el("shoppingPhotoItem");if(!sel)return;
 var cur=sel.value;
 var html=data.shopping_items.length?data.shopping_items.map(function(s){
  return '<option value="'+esc(s.id)+'">'+esc(s.item)+(s.done?" (erledigt)":"")+"</option>";}).join("")
  :'<option value="">Keine Einkaufs-Einträge</option>';
 if(sel.innerHTML!==html)sel.innerHTML=html;
 if(cur)sel.value=cur;
 document.querySelectorAll(".shopping-photo-slot").forEach(function(slot){
  var path=slot.dataset.path;if(!path||slot.dataset.loaded)return;slot.dataset.loaded="1";
  if(mediaUrlCache[path]){slot.innerHTML='<img src="'+esc(mediaUrlCache[path])+'" alt="Einkauf-Foto" loading="lazy">';return;}
  if(!session)return;
  api("/storage/v1/object/sign/"+(CFG.storageBucket||"media")+"/"+path.split("/").map(encodeURIComponent).join("/"),
   {method:"POST",body:{expiresIn:3600}})
  .then(function(r){var url=SUPA_URL+"/storage/v1"+(r.signedURL||r.signedUrl||"");
   if(r.signedURL||r.signedUrl){mediaUrlCache[path]=url;if(slot.isConnected)slot.innerHTML='<img src="'+esc(url)+'" alt="Einkauf-Foto" loading="lazy">';}})
  .catch(function(){if(slot.isConnected)slot.innerHTML='<span class="small">Foto konnte nicht geladen werden.</span>';});
 });
}

function renderPinned(){var box=el("pinnedList");if(!box)return;var rows=data.messages.filter(function(m){return m.status==="approved"&&String(m.body||"").indexOf("📌 MITTEILUNG:")===0;}).slice(-3).reverse();
 var reads=data.parent_feedback.filter(function(x){return x.rating==="Gelesen";});
 setHtml(box,listHtml(rows,function(m){var n=reads.filter(function(x){return String(x.body||"").indexOf(m.id)>=0;}).length;
  var mine=reads.some(function(x){return x.author_id===uid()&&String(x.body||"").indexOf(m.id)>=0;});
  return '<div class="event pinned"><b>'+esc(String(m.body).replace("📌 MITTEILUNG:","").trim())+'</b><br><span class="small">'+esc(fmtDate(m.created_at))+" · "+esc(profileName(m.author_id)||"Team")+(isStaff()?" · 👁️ "+n+"× gelesen":"")+'</span>'+(mine?'<br><span class="small">✅ Gelesen</span>':'<br><button type="button" class="green" data-read-pinned="'+esc(m.id)+'">✅ Gelesen</button>')+"</div>";},"Keine wichtige Mitteilung."));
 if(el("pinnedForm"))el("pinnedForm").hidden=!isStaff();
 var pc=el("pinnedCard");if(pc)pc.hidden=!rows.length&&!isStaff();}
function renderAbsence(){fillChildSelect("absenceChild");var box=el("absenceList");if(!box)return;
 if(!isStaff()){setHtml(box,empty("Meldungen sehen nur ehrenamtliche Mitarbeiter."));return;}
 var rows=data.parent_feedback.filter(function(x){return x.rating==="Abwesenheit";}).slice(0,20);
 setHtml(box,listHtml(rows,function(x){return '<div class="event">🤒 '+esc(x.body)+'<br><span class="small">'+esc(fmtDate(x.created_at))+"</span></div>";},"Keine Abwesenheits-Meldungen."));}
function renderConsent(){var box=el("consentSummary");if(!box)return;var n=data.children.length,foto=data.children.filter(function(c){return c.photo_permission;}).length;
 setHtml(box,'<div class="grid"><div class="stat"><b>'+foto+" / "+n+'</b>Fotoerlaubnis ja</div><div class="stat"><b>'+(n-foto)+'</b>Fotoerlaubnis offen/nein</div></div><p class="small">Ohne Fotoerlaubnis: Kind nicht fotografieren/veröffentlichen. Details im Mitglieder-Filter „Ohne Fotoerlaubnis“.</p>');
 fillChildSelect("consentChild");
 var list=el("consentList");if(list){if(!isStaff())setHtml(list,empty("Entscheidungen sehen nur ehrenamtliche Mitarbeiter. Deine gespeicherte Entscheidung gilt ab dem Absenden."));
  else{var rows=data.parent_feedback.filter(function(x){return x.rating==="Einwilligung";}).slice(0,30);
   setHtml(list,listHtml(rows,function(x){return '<div class="event">✅ '+esc(x.body)+'<br><span class="small">'+esc(fmtDate(x.created_at))+"</span></div>";},"Noch keine Einwilligungs-Entscheidungen über die App."));}}}


function renderWeekPlan(){var box=el("weekPlan");if(!box)return;var days=[["Mi","🚪 Offene Tür","15–18 Uhr · Küche 15–17 · ⭐ Stempel"],["Do","🚪 Offene Tür","15–18 Uhr · Küche 15–17 · ⭐ Stempel"],["Fr","👧 Mädchen-Tag","16–18 Uhr · kein Stempel"]];setHtml(box,'<div class="grid">'+days.map(function(d){return '<div class="stat"><b>'+d[0]+'</b>'+esc(d[1])+'<br><span class="small">'+esc(d[2])+'</span></div>';}).join("")+'</div>');}
function renderHandoverBoard(){var box=el("handoverBoardList");if(!box)return;var ok=isStaff()||role()==="praktikant";var card=el("handoverBoardCard");if(card)card.hidden=!ok;if(!ok)return;var rows=data.messages.filter(function(m){return m.channel==="Mitarbeiter"&&m.status==="approved"&&String(m.body||"").indexOf("📒 ÜBERGABE:")===0;}).slice(-20).reverse();setHtml(box,listHtml(rows,function(m){return '<div class="event">📒 '+esc(String(m.body).replace("📒 ÜBERGABE:","").trim())+'<br><span class="small">'+esc(fmtDate(m.created_at))+" · "+esc(profileName(m.author_id)||"Team")+"</span></div>";},"Noch keine Übergaben."));}
function renderRights(){var box=el("rightsOverview");if(!box)return;var r=role();var rows=[["⭐ Leitung / Co-Leitung","Alle Bereiche, Freigaben, Anmeldungen, Clubkarten, Auswertungen",r==="admin"],["🙋 Ehrenamtliche Mitarbeiter","Anwesenheit/Stempel, Aufgaben, Dienstplan, Übergabe, Notfall/Allergie nur wenn nötig",isStaff()&&r!=="admin"],["🎓 Praktikanten","Eigene Aufgaben/Dienstplan, Übergabe, Einarbeitung, eigene Stunden – keine Mitglieder-/Notfalldaten",r==="praktikant"],["👨‍👩‍👧 Eltern / Betreuer","Nur eigenes/zugeordnetes Kind, Termine, Essen, Abwesenheit/Abholung, Nachrichten ans Team",r==="eltern"||r==="betreuer"],["🧒 Kinder ab 11","Einfache Ansicht, Stempel, Termine, moderierter Chat/Freunde, Hilfe holen",r==="kind"]];setHtml(box,rows.map(function(x){return '<div class="event">'+(x[2]?"✅ ":"")+"<b>"+esc(x[0])+"</b><br><span class=\"small\">"+esc(x[1])+"</span></div>";}).join("")+'<p class="small">Server: Supabase Frankfurt (EU). Fotoerlaubnis steht beim Kind und im Mitglieder-Filter. Notfall/Allergie nur für berechtigtes Team.</p>');}
function renderIncidents(){var box=el("incidentList");if(!box)return;
 if(!isStaff()){setHtml(box,empty("Nur ehrenamtliche Mitarbeiter."));return;}
 var rows=data.emergency_alerts.filter(function(x){return String(x.note||"").indexOf("VORFALL:")===0;}).slice(0,20);
 setHtml(box,listHtml(rows,function(x){return '<div class="event">🩹 '+esc(String(x.note).replace("VORFALL:","").trim())+'<br><span class="small">'+esc(fmtDate(x.created_at))+"</span>"+(isAdmin()?'<br><button type="button" class="pink" data-act="delete-incident" data-id="'+esc(x.id)+'">🗑️ Protokoll löschen</button>':"")+"</div>";},"Noch keine Protokolle."));}

function checkDueReminders(){if(!window.Notification||Notification.permission!=="granted")return;
 if(typeof inQuietTime==="function"&&inQuietTime())return;
 prefs.notified=prefs.notified||{};var changed=false;
 data.reminders.filter(function(r){return !r.done&&new Date(r.remind_at)<=new Date()&&!prefs.notified[r.id];})
 .forEach(function(r){try{new Notification("Felix Kids Club",{body:r.title});}catch(e){}
  prefs.notified[r.id]=1;changed=true;});
 if(changed)savePrefs();}
function renderFeatures(section){
 if(section==="home"){checkDueReminders();renderWeekPlan();renderPinned();renderTodayPresence();renderUpcomingBirthdays();renderMyStamps();}
 if(section==="membersView"){renderRsvp();renderAbsence();renderConsent();renderPresenceToday();renderEmergencyQuick();fillChildSelect("ausweisChild");prefillClubcard(selectedChild("ausweisChild"),false);}
 if(section==="moreView"){renderHandoverBoard();renderIncidents();renderShoppingPhotoOptions();renderQual();renderHours();renderClose();}
 if(section==="discoverView"){renderFeedbackIntro();renderFeedbackStars();}
 if(section==="settingsView"){renderRights();renderHelp();renderOffline();renderEasyPrefs();renderPrivacy();}
}
/* --- Chat Auto-Refresh ohne Scroll-Sprung --- */
var _chatPending=null,_chatTimer=null;
function chatSignature(rows){return rows.map(function(m){return m.id+":"+m.status;}).join("|");}
function refreshChat(manual){
 if(!role()||!session)return Promise.resolve();
 var active=document.querySelector("main section.active");
 if(!manual&&(!active||active.id!=="chatView"||document.hidden))return Promise.resolve();
 return rest("messages","select=*&order=created_at.asc&limit=500").then(function(rows){
  rows=Array.isArray(rows)?rows:[];
  if(chatSignature(rows)===chatSignature(data.messages)){
   if(manual&&el("chatRefreshInfo"))el("chatRefreshInfo").textContent="Chat ist aktuell. Stand: "+new Date().toLocaleTimeString("de-DE");
   return;
  }
  var typing=document.activeElement===el("msgText");
  var nearBottom=window.innerHeight+window.scrollY>=document.body.scrollHeight-240;
  if(!manual&&(typing||!nearBottom)){
   _chatPending=rows;
   setHtml(el("chatNewBadge"),'<button type="button" class="purple" data-faction="chat-show-new">💬 Neue Nachrichten anzeigen</button>');
   return;
  }
  data.messages=rows;_chatPending=null;setHtml(el("chatNewBadge"),"");
  renderChat();
  if(el("chatRefreshInfo"))el("chatRefreshInfo").textContent="Chat automatisch aktualisiert: "+new Date().toLocaleTimeString("de-DE");
 }).catch(function(){
  if(manual&&el("chatRefreshInfo"))el("chatRefreshInfo").textContent="Chat konnte nicht aktualisiert werden (Internet/Berechtigung prüfen).";
 });
}
function startChatAutoRefresh(){
 if(_chatTimer)return;
 _chatTimer=setInterval(function(){refreshChat(false);},20000);
}
/* --- Wetter Solingen (Open-Meteo, kostenlos, ohne Schlüssel) --- */
function loadWeather(){
 var box=el("weatherLive"),info=el("weatherInfo");
 if(info)info.textContent="Wetter für Solingen wird geladen …";
 fetch("https://api.open-meteo.com/v1/forecast?latitude=51.1657&longitude=7.0908&current=temperature_2m,precipitation,wind_speed_10m,weather_code&hourly=precipitation_probability,temperature_2m&forecast_days=2&timezone=Europe%2FBerlin")
 .then(function(r){if(!r.ok)throw new Error("Wetterdienst nicht erreichbar");return r.json();})
 .then(function(j){
  var c=j.current||{};
  var probs=(j.hourly&&j.hourly.precipitation_probability||[]).slice(0,12);
  var maxProb=probs.length?Math.max.apply(null,probs):0;
  var warn=[];
  if(Number(c.precipitation)>0||maxProb>=60)warn.push("🌧️ Regen möglich: Jacke, feste Schuhe, ggf. Wechselkleidung.");
  if(Number(c.wind_speed_10m)>=40)warn.push("💨 Starker Wind: Vorsicht draußen, lose Sachen sichern.");
  if(Number(c.temperature_2m)>=28)warn.push("☀️ Heiß: Wasser, Sonnenschutz und Schattenpausen.");
  if(Number(c.temperature_2m)<=2)warn.push("🧣 Kalt: warm anziehen, Mütze/Handschuhe.");
  if(!warn.length)warn.push("✅ Keine besondere Wetter-Warnung für den Ausflug.");
  if(box)box.innerHTML='<div class="event"><b>Wetter Solingen jetzt:</b> '+esc(c.temperature_2m)+" °C · Regen: "+
   esc(c.precipitation)+" mm · Wind: "+esc(c.wind_speed_10m)+" km/h · Regenwahrscheinlichkeit nächste Stunden bis "+esc(maxProb)+"%<br>"+
   warn.map(esc).join("<br>")+'<br><span class="small">Quelle: Open-Meteo, Stand '+esc(fmtDate(c.time))+"</span></div>";
  if(info)info.textContent="Wetter geladen.";
 })
 .catch(function(){if(info)info.textContent="Wetter konnte nicht geladen werden (Internet prüfen). Eingetragener Hinweis oben gilt weiter.";});
}
/* --- Feature-Aktionen (eigener Listener, Freigabe unberührt) --- */
var _featureBusy={};
document.addEventListener("click",function(ev){
 var t=ev.target&&ev.target.closest?ev.target:(ev.target&&ev.target.parentElement);
 if(!t||!t.closest)return;
 var b=t.closest("[data-faction]");if(!b)return;
 var a=b.dataset.faction,id=b.dataset.id;
 var key=a+":"+id+":"+(b.dataset.kind||"");
 if(_featureBusy[key])return;
 function busy(p){_featureBusy[key]=true;var done=function(){delete _featureBusy[key];};
  if(p&&p.then)p.then(done).catch(done);else done();}
 if(a==="checkout"){
  if(!isStaff())return;
  var person=b.dataset.kind==="abgeholt"?(prompt("Abgeholt von (Name, optional):")||null):null;
  busy(doUpdate("attendance",id,{checked_out_at:new Date().toISOString(),checkout_type:b.dataset.kind,
   checked_out_by:uid(),pickup_person:person},"presenceInfo",
   b.dataset.kind==="abgeholt"?"Als abgeholt markiert.":"Als allein gegangen markiert."));
 }else if(a==="checkout-undo"){
  if(!isStaff())return;
  busy(doUpdate("attendance",id,{checked_out_at:null,checkout_type:null,checked_out_by:null,pickup_person:null},
   "presenceInfo","Wieder als da markiert."));
 }else if(a==="birthday-reminder"){
  var c=data.children.filter(function(x){return x.id===id;})[0];var d=c&&nextBirthday(c);
  if(d){var at=new Date(d);at.setDate(at.getDate()-1);at.setHours(9,0,0,0);
   if(at<=new Date())at=new Date(Date.now()+3600000);
   busy(Promise.resolve(createReminders("Geburtstag "+c.first_name+" am "+d.toLocaleDateString("de-DE"),
    new Date(at.getTime()+86400000+3600000),null)));
   alert("Geburtstags-Erinnerung wird gespeichert (Einstellungen → Erinnerungen).");}
 }else if(a==="event-ics"){
  var evr=data.events.filter(function(x){return x.id===id;})[0];
  if(evr){downloadIcs([evr],"felix-termin.ics");if(el("icsInfo"))el("icsInfo").textContent="Kalender-Datei heruntergeladen (mit Erinnerung 1 Tag + 1 Stunde vorher).";}
 }else if(a==="event-reminder"){
  var evr2=data.events.filter(function(x){return x.id===id;})[0];
  if(evr2)createReminders(evr2.title,new Date(evr2.starts_at),"icsInfo");
 }else if(a==="speak-msg"){
  var m=data.messages.filter(function(x){return x.id===id;})[0];if(m)speakText(m.body,"msgInfo");
 }else if(a==="translate-msg"){
  var m2=data.messages.filter(function(x){return x.id===id;})[0];if(!m2)return;
  var target=el("chatTranslateLang")?el("chatTranslateLang").value:prefs.language;
  var tr=translateBasis(m2.body,target);
  _translations[id]=tr?("🌍 "+tr):"🌍 Basis-Übersetzung: Diese Nachricht enthält Wörter, die nicht im Wörterbuch stehen. Bitte ehrenamtliche Mitarbeiter/Eltern fragen.";
  renderChat();
 }else if(a==="chat-show-new"){
  if(_chatPending){data.messages=_chatPending;_chatPending=null;}
  setHtml(el("chatNewBadge"),"");renderChat();
 }else if(a==="duty-swap"){
  if(!needApproved("dutyInfo"))return;
  var duty=data.duty_roster.filter(function(x){return x.id===id;})[0];if(!duty)return;
  var note="Diensttausch-Wunsch: "+(duty.task||"Dienst")+" · "+fmtDate(duty.starts_at)+" · von "+profile.display_name;
  busy(insert("staff_tasks",{task:note,category:"Organisation",assigned_name:"Micha"})
   .then(function(){
    return update("duty_roster",id,{swap_status:"angefragt",swap_requested_by:uid(),swap_note:note}).catch(function(){});
   })
   .then(function(){el("dutyInfo").textContent="Tausch angefragt. Micha/Leitung bestätigt.";return loadAll();})
   .catch(function(e){el("dutyInfo").textContent=e.message;}));
 }else if(a==="duty-swap-accept"){
  if(!isStaff())return el("dutyInfo").textContent="Tausch bestätigen nur ehrenamtliche Mitarbeiter/Leitung (Micha).";
  var duty2=data.duty_roster.filter(function(x){return x.id===id;})[0];if(!duty2)return;
  var name=val("dutySwapName");
  if(!name)return el("dutyInfo").textContent="Bitte oben Ersatzperson eintragen, dann bestätigen.";
  busy(doUpdate("duty_roster",id,{task:(duty2.task||"Dienst")+" → "+name,swap_status:"bestätigt",swap_note:"Ersatz: "+name},
   "dutyInfo","Diensttausch bestätigt: "+name));
 }else if(a==="feedback-star"){
  var n=Number(id);
  var labels={5:"⭐⭐⭐⭐⭐ sehr gut",4:"⭐⭐⭐⭐ gut",3:"⭐⭐⭐ okay",2:"⭐⭐ verbessern",1:"⭐ nicht gut"};
  el("feedbackRating").value=labels[n]||labels[5];
  renderFeedbackStars();
 }
});
function bindFeatures(){
 on("icsAllBtn","click",function(){
  if(!data.events.length)return el("icsInfo").textContent="Noch keine Termine eingetragen.";
  downloadIcs(data.events,"felix-termine.ics");
  el("icsInfo").textContent="Alle Termine als Kalender-Datei heruntergeladen.";
 });
 on("chatRefreshBtn","click",function(){refreshChat(true);});
 on("ausweisChild","change",function(){prefillClubcard(selectedChild("ausweisChild"),true);drawQrAusweis(selectedChild("ausweisChild"));});
 on("cardType","change",function(){prefillClubcard(selectedChild("ausweisChild"),true);drawQrAusweis(selectedChild("ausweisChild"));});
 ["cardFirstName","cardLastName","cardBirthDate","cardParentPhone","cardDesign","cardColorOverride","cardStaffRole","cardArea","cardOwnCode","cardContactMobile","cardContactPhone","cardContactWhatsApp","cardContactEmail","cardContactEmail2","cardContactWebsite","cardContactLanguages","cardContactAvailability","cardContactAddress","cardContactNote"].forEach(function(id){
  on(id,"input",function(){drawQrAusweis(selectedChild("ausweisChild"));});
  on(id,"change",function(){drawQrAusweis(selectedChild("ausweisChild"));});
 });
 on("cardPhoto","change",function(){
  compressPhoto(this.files&&this.files[0],function(data){
   if(data===null){el("cardPrintInfo").textContent="⚠️ Foto konnte nicht gelesen werden. Bitte anderes Bild wählen oder ohne Foto drucken.";return;}
   cardPhotoData=data||"";
   el("cardPhotoPreview").innerHTML=cardPhotoData?'<img class="photo-preview-img" alt="Vorschau Clubkarten-Foto" src="'+cardPhotoData+'"><p class="small">Foto nur für diese Clubkarte, nicht öffentlich. Bei deiner eigenen Karte wird es fest im Konto gespeichert (Kinder: nur auf diesem Gerät). Bitte Einwilligungs-Häkchen setzen.</p>':"";
   el("cardPhotoRemove").hidden=!cardPhotoData;
   drawQrAusweis(selectedChild("ausweisChild"));
  });
 });
 on("cardPhotoRemove","click",function(){
  var type=cardType(),own=val("cardOwnCode");
  cardPhotoData="";el("cardPhoto").value="";el("cardPhotoPreview").innerHTML="";
  el("cardPhotoConsent").checked=false;this.hidden=true;
  saveLocalCardPhoto(cardPhotoKey(type,selectedChild("ausweisChild"),own),"");
  if(isOwnProfileCard(type,own)){
   saveOwnProfilePhoto("").then(function(){
    el("cardPrintInfo").textContent="Foto entfernt – auch aus deinem Konto gelöscht.";
   }).catch(function(e){el("cardPrintInfo").textContent="Foto hier entfernt. Im Konto löschen ging nicht: "+e.message;});
  }
  drawQrAusweis(selectedChild("ausweisChild"));
 });
 on("ausweisBtn","click",function(){drawQrAusweis(selectedChild("ausweisChild"));});
 on("myCardHomeBtn","click",openMyCard);
 on("myCardAccountBtn","click",openMyCard);
 on("myCardPrintBtn","click",function(){
  var child=setupOwnClubcard();
  drawQrAusweis(child,"myCardBox","myAusweisCanvas");
  var btn=el("ausweisPrintBtn");if(btn)btn.click();
 });
 on("myCardEditBtn","click",function(){
  setupOwnClubcard();
  showView("membersView",true,"clubcardDesigner");
  drawQrAusweis(selectedChild("ausweisChild"));
 });
 on("cardSaveBtn","click",function(){
  var c=selectedChild("ausweisChild"),type=cardType();
  if(cardPhotoData&&!el("cardPhotoConsent").checked)
   return el("cardPrintInfo").textContent="Foto ist freiwillig: Bitte Einwilligung für das Clubkarten-Foto bestätigen oder Foto entfernen.";
  saveLocalCardPhoto(cardPhotoKey(type,c,val("cardOwnCode")),cardPhotoData);
  saveCurrentCardContact(type,c,val("cardOwnCode"));
  if(type!=="kind"){
   if(isOwnProfileCard(type,val("cardOwnCode"))){
    el("cardPrintInfo").textContent="Foto wird fest bei deiner Clubkarte gespeichert …";
    saveOwnProfilePhoto(cardPhotoData).then(function(){
     el("cardPrintInfo").textContent=cardPhotoData?"Gespeichert: Dein Foto steht jetzt fest bei deiner Clubkarte und ist auf jedem Gerät da. Kontaktangaben bleiben nur auf diesem Gerät.":"Gespeichert auf diesem Gerät (ohne Foto). Kontaktangaben werden nicht hochgeladen.";
     drawQrAusweis(c);
    }).catch(function(e){
     el("cardPrintInfo").textContent="Foto nur auf diesem Gerät gespeichert. Fest im Konto ging noch nicht ("+e.message+") – bitte Leitung/Co-Leitung Bescheid geben.";
     drawQrAusweis(c);
    });
    return;
   }
   el("cardPrintInfo").textContent="Gespeichert auf diesem Gerät"+(cardPhotoData?" (inkl. Foto nur für diese Karte)":"")+". Kontaktangaben werden nicht hochgeladen. Wer den QR scannt, sieht alle eingetragenen Angaben. Code wird automatisch bei der Registrierung vergeben.";
   drawQrAusweis(c);return;
  }
  if(!c)return el("cardPrintInfo").textContent="Bitte zuerst ein Kind wählen.";
  if(!isStaff())return el("cardPrintInfo").textContent="Nur ehrenamtliche Mitarbeiter/Leitung dürfen die Kinder-Clubkarten-Angaben speichern.";
  var bd=parseBirthDate(el("cardBirthDate").value);
  var patch={first_name:val("cardFirstName")||c.first_name,last_name:val("cardLastName")||null,
   card_design:el("cardDesign").value,
   birth_year:bd?bd.year:null,birthday_month:bd?bd.month:null,birthday_day:bd?bd.day:null,
   parent_phone:val("cardParentPhone")||null,emergency_contact:val("cardParentPhone")||c.emergency_contact||null};
  if(!needApproved("cardPrintInfo"))return;
  (function tryUpdate(){
   return update("children",c.id,patch).catch(function(e){
    var col=["parent_phone","last_name","card_design"].filter(function(x){return String(e.message||"").indexOf(x)>=0&&patch[x]!==undefined;})[0];
    if(!col)throw e;
    delete patch[col];return tryUpdate();
   });
  })().then(function(){
   el("cardPrintInfo").textContent="Gespeichert: Vor- und Nachname, Geburtsdatum, Telefon der Eltern und Kartenfarbe stehen jetzt auf der Clubkarte."+(cardPhotoData?" Foto nur auf diesem Gerät gespeichert.":"");
   return loadAll();
  }).then(function(){prefillClubcard(selectedChild("ausweisChild"),true);drawQrAusweis(selectedChild("ausweisChild"));})
  .catch(function(e){el("cardPrintInfo").textContent="⚠️ "+e.message;});
 });
 on("ausweisPrintBtn","click",function(){
  var c=(currentViewId==="myCardView"&&window._myCardChild!==undefined)?window._myCardChild:selectedChild("ausweisChild");
  var d=drawQrAusweis(c);
  var cv=el("ausweisCanvas");
  if(!d||!cv)return;
  if(cardPhotoData&&!el("cardPhotoConsent").checked)
   return el("cardPrintInfo").textContent="Foto ist freiwillig: Bitte Einwilligung für das Clubkarten-Foto bestätigen oder Foto entfernen.";
  saveLocalCardPhoto(cardPhotoKey(d.type,c,d.ownCode),cardPhotoData);
  saveCurrentCardContact(d.type,c,d.ownCode);
  if(d.type==="kind"&&(!d.birthDate||!d.parentPhone))
   el("cardPrintInfo").textContent="Hinweis: Geburtsdatum und Telefonnummer der Eltern stehen vorne auf der Kinder-Clubkarte – bitte eintragen oder von Hand ausfüllen.";
  var w=window.open("","_blank");
  if(!w)return alert("Druckfenster wurde blockiert. Bitte Pop-ups erlauben.");
  var col=d.color;
  /* Viele Kontaktangaben auf der Rueckseite: QR etwas kleiner,
     damit alles auf die 100x60-mm-Karte passt. */
  var backDensity=clubcardBackDensity(d),backStaff=(d.type==="mitarbeiter"||d.type==="leitung");
  var qrMm=backStaff?(backDensity==="xdense"?34:backDensity==="dense"?35:36)
   :(d.backLines.length>7?24:d.backLines.length>5?27:d.backLines.length>3?30:33);
  var backFontPt=backDensity==="xdense"?7.4:backDensity==="dense"?7.9:backDensity==="compact"?8.4:8.8;
  /* v48: Angaben immer als eine Zeilenliste rechts neben dem QR,
     keine zwei Spalten und keine großen Lücken. */
  var backCols=1;
  var cardCss="@page{size:A4;margin:12mm}"+
   "body{font-family:Arial,sans-serif;margin:0;color:#263238;-webkit-print-color-adjust:exact;print-color-adjust:exact}"+
   /* Kein 100vh: das ist im Druck groesser als der bedruckbare
      Bereich und schnitt oben Kopfbalken/Text ab. Karte mit
      sicherem Abstand zum Seitenrand, je Seite eine Karte. */
   ".page{display:flex;flex-direction:column;align-items:center;padding-top:14mm;page-break-after:always;page-break-inside:avoid}"+
   ".page:last-child{page-break-after:auto}"+
   ".hint{font-size:12px;color:#666;margin-bottom:8mm;text-align:center}"+
   ".card{width:100mm;height:60mm;border:1.1mm solid "+col.border+";border-radius:5mm;overflow:hidden;display:flex;flex-direction:column;background:#fff;box-sizing:border-box}"+
   /* Kopfbalken 15mm hoch (25% der 60mm-Karte wie Vorschau),
      Logo vollstaendig darin, Text mit Luft oben/unten. */
   ".head{background:"+col.head+";color:"+col.headFg+";display:flex;align-items:center;gap:2.5mm;padding:2mm 3mm;height:15mm;flex:0 0 15mm;box-sizing:border-box;overflow:hidden}"+
   ".logo{width:20mm;height:11mm;object-fit:contain;background:#fff;border-radius:2mm;padding:.8mm;box-sizing:border-box;flex:0 0 auto}"+
   ".head-text{min-width:0;flex:1}"+
   ".club{font-weight:900;font-size:14pt;line-height:1.18;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.subtitle{font-size:8.5pt;line-height:1.25;margin-top:.6mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
   ".chip{margin-left:auto;font-weight:900;font-size:7.5pt;border:.45mm solid "+col.headFg+";border-radius:999px;padding:.8mm 2mm;white-space:nowrap;flex:0 0 auto}"+
   ".body{flex:1;min-height:0;display:flex;align-items:stretch;gap:3.5mm;padding:1.5mm 3.5mm;box-sizing:border-box;overflow:hidden}"+
   ".main{flex:1;min-width:0;align-self:center}.name{font-weight:900;font-size:17pt;line-height:1.12;word-break:break-word;margin-bottom:.8mm}"+
   ".role{font-weight:800;font-size:11pt;margin-bottom:1.5mm}"+
   ".field{margin-top:1.2mm}.field span{display:block;font-size:8pt;font-weight:700;color:#607d8b}.field b{font-size:11.5pt;line-height:1.15}"+
   ".photo{width:33mm;height:40mm;align-self:center;border-radius:3mm;object-fit:cover;object-position:center 18%;border:.7mm solid "+col.border+";box-sizing:border-box}"+
   ".emoji{width:33mm;height:40mm;align-self:center;border-radius:3mm;background:#eceff1;display:flex;align-items:center;justify-content:center;font-size:42pt;box-sizing:border-box}"+
   ".body-back{flex-direction:column;justify-content:center;gap:.8mm;padding:1.5mm 5mm;text-align:center}"+
   ".body-back-staff{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:stretch;gap:3.5mm;padding:1.4mm 4mm;text-align:left}"+
   ".qr-box{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5mm;min-width:0}"+
   ".qr{width:"+qrMm+"mm;height:"+qrMm+"mm;image-rendering:pixelated;background:#fff}"+
   ".qr{display:block}.code{font-weight:900;font-size:"+(backStaff?"12":backDensity==="xdense"?"11":"13")+"pt;letter-spacing:.5px;line-height:1.1;white-space:nowrap}"+
   ".small{font-size:"+backFontPt+"pt;color:#455a64;line-height:1.25;display:grid;grid-template-columns:repeat("+backCols+",minmax(0,1fr));align-content:center;row-gap:"+(backDensity==="xdense"?"0.9":backDensity==="dense"?"1.2":"1.6")+"mm;text-align:"+(backStaff?"left":"center")+"}"+
   ".small span{display:block;min-width:0;overflow-wrap:anywhere;word-break:break-word}";
  var backCode=(d.type==="mitarbeiter"||d.type==="leitung"||d.type==="praktikant")?(d.ownCode||"Felix Kids Club App"):d.childCode;
  var headPrint=function(subtitle){
   return "<div class='head'><img class='logo' src='https://felix-kids-club.github.io/felix-logo.png' alt='Felix Kids Club Logo'>"+
    "<div class='head-text'><div class='club'>Felix Kids Club</div><div class='subtitle'>"+esc(subtitle)+"</div></div>"+
    (d.ownCode?"<div class='chip'>"+esc(d.ownCode)+"</div>":"")+"</div>";};
  w.document.write("<html><head><title>Felix Clubkarte "+esc(d.ownCode||d.childCode)+"</title><style>"+cardCss+"</style></head><body>"+
   "<div class='page'><div class='hint'>Seite 1: Vorderseite, länglich 100×60 mm quer ("+esc(col.label)+") ausschneiden / beidseitig drucken (an langer Kante wenden). Druck auf 100% / tatsächliche Größe, nicht an Seite anpassen – sonst wird der QR kleiner.</div>"+
   "<div class='card'>"+headPrint(d.cardSubtitle||("Clubkarte · "+d.roleLabel))+
   "<div class='body'><div class='main'><div class='name'>"+esc(d.fullName||"Vorname Nachname")+"</div>"+
   (d.type==="kind"?"<div class='role'>"+esc(d.roleLabel)+"</div>":"")+
   (d.frontFields||[]).map(function(f){return "<div class='field'><span>"+esc(f[0])+"</span><b>"+esc(f[1])+"</b></div>";}).join("")+
   "</div>"+(d.photo?"<img class='photo' src='"+d.photo+"'>":"<div class='emoji'>"+(d.type==="kind"?"🧒":d.type==="eltern"?"👨‍👩‍👧":d.type==="betreuer"?"🏠":d.type==="praktikant"?"🎓":"🙋")+"</div>")+
   "</div></div></div>"+
   "<div class='page'><div class='hint'>Seite 2: Rückseite, länglich 100×60 mm quer – "+esc(d.qrLabel)+"</div>"+
   "<div class='card'>"+headPrint(d.backTitle||"Anwesenheit & Stempel")+
   "<div class='body body-back"+(backStaff?" body-back-staff":"")+"'><div class='qr-box'><img class='qr' src='"+cv.toDataURL("image/png")+"'>"+
   "<div class='code'>"+esc(backCode)+"</div></div>"+
   "<div class='small'>"+d.backLines.map(function(l){return "<span>"+esc(l)+"</span>";}).join("")+"</div></div></div></div>"+
   "<script>window.onload=function(){window.print()}<\/script></body></html>");
  w.document.close();
 });
 on("shoppingPhotoBtn","click",function(){
  if(!needApproved("shoppingInfo"))return;
  if(!isStaff())return el("shoppingInfo").textContent="Einkauf-Foto nur ehrenamtliche Mitarbeiter/Leitung.";
  var itemId=el("shoppingPhotoItem").value,f=el("shoppingPhotoFile").files[0];
  if(!itemId)return el("shoppingInfo").textContent="Bitte Einkaufs-Eintrag wählen.";
  if(!f)return el("shoppingInfo").textContent="Bitte Foto auswählen.";
  if(f.size>10*1024*1024)return el("shoppingInfo").textContent="Foto zu groß (max. 10 MB).";
  if(f.type.indexOf("image/")!==0)return el("shoppingInfo").textContent="Bitte ein Foto (Bild) auswählen.";
  var path="shopping/"+uid()+"/"+Date.now()+"-"+f.name.replace(/[^\w.\-]+/g,"_");
  el("shoppingInfo").textContent="Foto wird hochgeladen …";
  fetch(SUPA_URL+"/storage/v1/object/"+(CFG.storageBucket||"media")+"/"+path,{method:"POST",
   headers:{"apikey":SUPA_KEY,"Authorization":"Bearer "+session.access_token,"Content-Type":f.type},body:f})
  .then(function(r){if(!r.ok)return r.text().then(function(t){throw new Error(errText(r.status,{message:t}));});
   return update("shopping_items",itemId,{photo_path:path,done:true,done_by:uid(),done_at:new Date().toISOString()});})
  .then(function(){el("shoppingInfo").textContent="Foto gespeichert, Einkauf als erledigt markiert.";return loadAll();})
  .catch(function(e){el("shoppingInfo").textContent=e.message+" (Falls Spalte fehlt: SQL-Block Features 22.12. ausführen.)";});
 });
 on("weatherFetchBtn","click",loadWeather);
 on("reportPrint","click",function(){
  if(!isAdmin())return alert("Monatsbericht nur für Leitung (Felix, Sybilla) und Co-Leitung Dustin.");
  var w=window.open("","_blank");
  if(!w)return alert("Druckfenster wurde blockiert. Bitte Pop-ups erlauben.");
  w.document.write("<html><head><title>Felix Monatsbericht</title><style>body{font-family:sans-serif;margin:40px}pre{white-space:pre-wrap;font-size:16px;line-height:1.6}</style></head><body>"+
   "<h1>⭐ Felix Kids Club – Monatsbericht</h1><pre>"+esc(reportText())+"</pre>"+
   "<p>Breidbacher Tor 9, 42651 Solingen</p><script>window.onload=function(){window.print()}<\/script></body></html>");
  w.document.close();
 });
 on("helpReadBtn","click",function(){
  speakText("Hilfe Felix Kids Club. "+helpHtml().replace(/<[^>]+>/g," "),null);});
 on("helpStopBtn","click",function(){if(window.speechSynthesis)speechSynthesis.cancel();});
 on("offlineRetryBtn","click",function(){
  renderOffline();
  if(navigator.onLine)loadAll().then(function(){el("offlineInfo").textContent="🟢 Online – Daten neu geladen.";});
  else el("offlineInfo").textContent="🔴 Weiter offline. App-Oberfläche bleibt nutzbar, Daten brauchen Internet.";
 });
 window.addEventListener("online",renderOffline);
 window.addEventListener("offline",renderOffline);
 startChatAutoRefresh();
}


function init(){
 bind();addStaffForms();bindFeatures();
 el("onlineBadge").textContent=navigator.onLine?"🟢 Online":"🔴 Offline";
 if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0){
  var hadController=!!navigator.serviceWorker.controller,swReloaded=false;
  navigator.serviceWorker.addEventListener("controllerchange",function(){
   if(hadController&&!swReloaded){swReloaded=true;location.reload();}
  });
  navigator.serviceWorker.register("sw.js?v=88").then(function(reg){
   if(reg&&reg.update)reg.update().catch(function(){});
  }).catch(function(){});
 }
 handleAuthRedirect();
 if(session&&session.access_token){
  api("/auth/v1/user").then(function(u){session.user=u;setSession(session);return loadProfile();})
  .catch(function(){return refreshSession().then(function(ok){
    if(ok)return api("/auth/v1/user").then(function(u){session.user=u;setSession(session);return loadProfile();});
    render();authInfo("Sitzung abgelaufen. Bitte erneut einloggen.");});});
 }else render();
}
document.addEventListener("DOMContentLoaded",init);

/* ---------- Excel/CSV-Export Anmeldungen (nur Leitung) ---------- */
function exportSheets(){
 var evTitle=function(id){var e=data.events.filter(function(x){return x.id===id;})[0];return e?e.title:"";};
 var evType=function(id){var e=data.events.filter(function(x){return x.id===id;})[0];return e?(e.event_type||"termin"):"";};
 var dayTitle=function(id){var d=data.consultation_days.filter(function(x){return x.id===id;})[0];return d?d.title+" · "+d.scheduled_at:"";};
 return [
  {name:"Profile",rows:[["Name","Rolle","Status","Clubkarten-Code","Registriert","Freigegeben am"]].concat(
   data.profiles.map(function(p){return[p.display_name,displayRoleName(p),p.status,displayClubCode(p),fmtDate(p.created_at),fmtDate(p.approved_at)];}))},
  {name:"Kinder",rows:[["Vorname","Geburtsjahr","Clubkarten-Code","Fotoerlaubnis","Stempel","Eltern-Profil","Abholberechtigte","Notfallkontakt"]].concat(
   data.children.map(function(c){return[c.first_name,c.birth_year||"",childClubCode(c),c.photo_permission?"ja":"nein",stampsOf(c.id),profileName(c.parent_id),c.pickup_persons||"",c.emergency_contact||""];}))},
  {name:"Termin-Anmeldungen",rows:[["Termin","Art","Kind","Angemeldet von","Status","Datum"]].concat(
   data.registrations.map(function(r){return[evTitle(r.event_id),evType(r.event_id),childName(r.child_id),profileName(r.profile_id),r.status,fmtDate(r.created_at)];}))},
  {name:"Nachhilfe",rows:[["Kind","Fach","Wunschtermin","Status","Zuständig","Notiz","Angefragt von","Datum"]].concat(
   data.tutoring_bookings.map(function(b){return[childName(b.child_id),b.subject,b.desired_at,b.status,b.assigned_name||"Monika",b.note||"",profileName(b.requested_by),fmtDate(b.created_at)];}))},
  {name:"Ausfluege-Ferien",rows:[["Angebot","Kind","Status","Datum"]].concat(
   data.registrations.filter(function(r){return["ausflug","ferienprogramm"].indexOf(evType(r.event_id))>=0;})
    .map(function(r){return[evTitle(r.event_id),childName(r.child_id),r.status,fmtDate(r.created_at)];})
   .concat(data.creative_registrations.map(function(r){
    var o=data.creative_offers.filter(function(x){return x.id===r.offer_id;})[0];
    return[(o?o.title:"Kreativangebot")+" (Kreativ)",childName(r.child_id),r.status,fmtDate(r.created_at)];})))},
  {name:"Sprechtag",rows:[["Sprechtag","Zeitfenster/Art","Name","Rolle","Datum"]].concat(
   data.consultation_slots.filter(function(s){return s.booked_name;}).map(function(s){
    return[dayTitle(s.consultation_day_id),s.slot_label,s.booked_name,roleName(s.booked_role),fmtDate(s.created_at)];})
   .concat(data.consultation_open_interests.map(function(s){
    return[dayTitle(s.consultation_day_id),"Offene Tür (Interesse)",s.display_name,roleName(s.role),fmtDate(s.created_at)];})))}
 ];
}
function csvCell(v){var t=String(v==null?"":v);if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function exportCsvAll(){
 if(!isAdmin())return el("backupInfo").textContent="Excel/CSV-Export nur für Leitung (Felix/Sybilla) und Co-Leitung Dustin.";
 var out=[];
 exportSheets().forEach(function(sh){out.push(csvCell(sh.name));
  sh.rows.forEach(function(r){out.push(r.map(csvCell).join(";"));});out.push("");});
 download("felix-anmeldungen-"+today()+".csv","﻿"+out.join("\r\n"),"text/csv;charset=utf-8");
 el("backupInfo").textContent="CSV für Excel exportiert (Semikolon, ohne Passwörter).";
}
/* Minimales XLSX ohne Library: ZIP (Store) + SpreadsheetML */
var CRC_TABLE=null;
function crc32(bytes){
 if(!CRC_TABLE){CRC_TABLE=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRC_TABLE[n]=c>>>0;}}
 var crc=0xFFFFFFFF;for(var i=0;i<bytes.length;i++)crc=CRC_TABLE[(crc^bytes[i])&0xFF]^(crc>>>8);
 return(crc^0xFFFFFFFF)>>>0;
}
function zipStore(files){
 var enc=new TextEncoder(),chunks=[],central=[],offset=0;
 function u16(v){return new Uint8Array([v&255,(v>>8)&255]);}
 function u32(v){return new Uint8Array([v&255,(v>>8)&255,(v>>16)&255,(v>>24)&255]);}
 files.forEach(function(f){
  var name=enc.encode(f.name),body=enc.encode(f.content),crc=crc32(body);
  var local=[u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(crc),u32(body.length),u32(body.length),u16(name.length),u16(0),name,body];
  local.forEach(function(c){chunks.push(c);});
  var localSize=local.reduce(function(a,c){return a+c.length;},0);
  central.push([u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(crc),u32(body.length),u32(body.length),
   u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),name]);
  offset+=localSize;
 });
 var centralSize=0;
 central.forEach(function(parts){parts.forEach(function(c){chunks.push(c);centralSize+=c.length;});});
 [u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(centralSize),u32(offset),u16(0)]
  .forEach(function(c){chunks.push(c);});
 return new Blob(chunks,{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function xmlEsc(s){return String(s==null?"":s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function colName(i){var s="";i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}
function sheetXml(rows){
 var body=rows.map(function(r,ri){
  return '<row r="'+(ri+1)+'">'+r.map(function(v,ci){
   var ref=colName(ci)+(ri+1);
   return typeof v==="number"?'<c r="'+ref+'"><v>'+v+"</v></c>"
    :'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEsc(v)+"</t></is></c>";
  }).join("")+"</row>";}).join("");
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+body+"</sheetData></worksheet>";
}
function exportXlsx(){
 if(!isAdmin())return el("backupInfo").textContent="Excel-Export nur für Leitung (Felix/Sybilla) und Co-Leitung Dustin.";
 var sheets=exportSheets(),files=[];
 files.push({name:"[Content_Types].xml",content:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
  sheets.map(function(s,i){return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';}).join("")+"</Types>"});
 files.push({name:"_rels/.rels",content:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'});
 files.push({name:"xl/workbook.xml",content:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+
  sheets.map(function(s,i){return '<sheet name="'+xmlEsc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';}).join("")+"</sheets></workbook>"});
 files.push({name:"xl/_rels/workbook.xml.rels",content:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
  sheets.map(function(s,i){return '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>';}).join("")+"</Relationships>"});
 sheets.forEach(function(s,i){files.push({name:"xl/worksheets/sheet"+(i+1)+".xml",content:sheetXml(s.rows)});});
 var a=document.createElement("a");a.href=URL.createObjectURL(zipStore(files));
 a.download="felix-anmeldungen-"+today()+".xlsx";document.body.appendChild(a);a.click();a.remove();
 el("backupInfo").textContent="Excel-Datei (.xlsx) exportiert: "+sheets.map(function(s){return s.name+" ("+Math.max(0,s.rows.length-1)+")";}).join(", ")+". Ohne Passwörter.";
}
document.addEventListener("click",function(ev){
 var xb=ev.target.closest("#exportXlsx");if(xb)exportXlsx();
 var cb=ev.target.closest("#exportCsvAll");if(cb)exportCsvAll();
});

/* Mitteilung / Abwesenheit / Vorfall 28.12.2026 */
document.addEventListener("click",function(ev){
 var b=ev.target&&ev.target.closest?ev.target.closest("button"):null;if(!b)return;
 if(b.id==="pinnedBtn"){if(!isStaff())return;var t=el("pinnedText").value.trim();if(!t)return el("pinnedInfo").textContent="Bitte Text eingeben.";
  b.disabled=true;insert("messages",{author_id:uid(),author_role:role(),channel:"Alle",body:"📌 MITTEILUNG: "+t,status:"approved"})
  .then(function(){el("pinnedText").value="";el("pinnedInfo").textContent="Mitteilung angeheftet.";return loadAll();})
  .catch(function(e){el("pinnedInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
 if(b.id==="absenceBtn"){if(!needApproved("absenceInfo"))return;var c=el("absenceChild");var name=c&&c.selectedIndex>=0?c.options[c.selectedIndex].text:"Kind";
  var body=name+" · "+el("absenceKind").value+(el("absenceNote").value.trim()?" · "+el("absenceNote").value.trim():"")+" · gemeldet von "+profile.display_name;
  b.disabled=true;insert("parent_feedback",{author_id:uid(),rating:"Abwesenheit",body:body})
  .then(function(){el("absenceNote").value="";el("absenceInfo").textContent="Danke, Meldung gesendet.";return loadAll();})
  .catch(function(e){el("absenceInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
 if(b.id==="incidentBtn"){if(!isStaff())return;var tx=el("incidentText").value.trim();if(!tx)return el("incidentInfo").textContent="Bitte Beschreibung eingeben.";
  b.disabled=true;insert("emergency_alerts",{reported_by:uid(),note:"VORFALL: "+el("incidentKind").value+" · "+tx+" · eingetragen von "+profile.display_name,done:true})
  .then(function(){el("incidentText").value="";el("incidentInfo").textContent="Protokoll gespeichert.";return loadAll();})
  .catch(function(e){el("incidentInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
});


/* Lücken ergänzt 28.12.2026 (Google-Vergleich Club-Apps):
   Kommt/kommt nicht, Einwilligungen, Team-Nachweise/Fristen,
   Stunden, Tagesabschluss, Lesebestätigung, Leichte Sprache.
   Keine neuen DB-Tabellen: parent_feedback + staff_tasks mit Präfix. */
function nextClubDays(){var out=[],d=new Date(today()+"T12:00:00");
 for(var i=0;i<14&&out.length<6;i++){var day=d.getDay();
  if(day===3||day===4||day===5){var iso=d.toISOString().slice(0,10);
   out.push({iso:iso,label:["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"][day]+" "+iso.slice(8,10)+"."+iso.slice(5,7)+"."+(day===5?" (Mädchen-Tag 16–18)":" (Offene Tür 15–18)")});}
  d.setDate(d.getDate()+1);}
 return out;}
function renderRsvp(){fillChildSelect("rsvpChild");var sel=el("rsvpDay");
 if(sel&&!sel.options.length)sel.innerHTML=nextClubDays().map(function(x){return '<option value="'+x.iso+'">'+esc(x.label)+"</option>";}).join("");
 var box=el("rsvpList");if(!box)return;
 if(!isStaff()){setHtml(box,empty("Anmeldungen sehen nur ehrenamtliche Mitarbeiter."));return;}
 var rows=data.parent_feedback.filter(function(x){return x.rating==="Kommt";});
 var days=nextClubDays().slice(0,3);
 var head=days.map(function(d){var yes=rows.filter(function(x){return String(x.body).indexOf(d.iso)>=0&&String(x.body).indexOf("✅ Kommt")>=0;}).length;
  var no=rows.filter(function(x){return String(x.body).indexOf(d.iso)>=0&&String(x.body).indexOf("❌ Kommt nicht")>=0;}).length;
  return '<div class="stat"><b>'+yes+" ✅ / "+no+' ❌</b>'+esc(d.label)+"</div>";}).join("");
 setHtml(box,'<div class="grid">'+head+"</div>"+listHtml(rows.slice(0,30),function(x){
  return '<div class="event">🙋 '+esc(x.body)+'<br><span class="small">'+esc(fmtDate(x.created_at))+"</span></div>";},"Noch keine Kommt-Meldungen."));}
function staffPrefixRows(prefix){return data.staff_tasks.filter(function(t){return String(t.task||"").indexOf(prefix)===0;});}
function parsePrefixed(t,prefix){try{return JSON.parse(String(t.task).slice(prefix.length))||{};}catch(e){return{};}}
function renderQual(){var card=el("qualCard");if(card)card.hidden=!isStaff();var box=el("qualList");if(!box||!isStaff())return;
 var rows=staffPrefixRows("QUAL:").map(function(t){return parsePrefixed(t,"QUAL:");})
  .sort(function(x,y){return String(x.until).localeCompare(String(y.until));});
 var now=new Date(today()+"T12:00:00");
 setHtml(box,listHtml(rows,function(x){var days=Math.round((new Date(x.until+"T12:00:00")-now)/86400000);
  var warn=days<0?"🔴 ABGELAUFEN":days<=30?"🟠 läuft in "+days+" Tagen ab":"🟢 gültig";
  return '<div class="event">'+warn+" · <b>"+esc(x.name)+"</b> · "+esc(x.kind)+" · gültig bis "+esc(x.until)+"</div>";},
  "Noch keine Nachweise eingetragen. Leitung trägt Führungszeugnis, Erste Hilfe usw. mit Ablaufdatum ein."));}
function renderHours(){var box=el("hoursList");if(!box)return;
 var rows=staffPrefixRows("HOURS:").map(function(t){return parsePrefixed(t,"HOURS:");});
 if(!isStaff()&&role()!=="ehrenamt"&&role()!=="praktikant"){setHtml(box,empty("Stunden sehen Team und Leitung."));return;}
 var mine=isStaff()?rows:rows.filter(function(x){return profile&&String(x.name).toLowerCase()===String(profile.display_name).toLowerCase();});
 var sums={};mine.forEach(function(x){sums[x.name]=(sums[x.name]||0)+Number(x.amount||0);});
 var head=Object.keys(sums).sort().map(function(n){return '<div class="stat"><b>'+sums[n].toFixed(2).replace(".",",")+' Std.</b>'+esc(n)+"</div>";}).join("");
 setHtml(box,(head?'<div class="grid">'+head+"</div>":"")+listHtml(mine.slice(0,30),function(x){
  return '<div class="event">⏱️ <b>'+esc(x.name)+"</b> · "+esc(x.date)+" · "+esc(x.amount)+" Std. · "+esc(x.what||"")+"</div>";},
  "Noch keine Stunden eingetragen."));}
var CLOSE_ITEMS=["Alle Kinder abgeholt / gegangen (Anwesenheit geprüft)","Räume kontrolliert (niemand mehr da)","Küche sauber, Essen weggeräumt","Fenster und Türen geschlossen","Licht aus, Geräte aus","Fundstücke ins Fundbüro gelegt","Besonderheiten als Vorfall/Notiz eingetragen"];
function renderClose(){var card=el("closeCard");if(card)card.hidden=!isStaff();
 var box=el("closeChecks");if(box&&!box.children.length)
  box.innerHTML=CLOSE_ITEMS.map(function(t,i){return '<label class="check"><input type="checkbox" class="close-check" value="'+esc(t)+'"> '+esc(t)+"</label>";}).join("");
 var list=el("closeList");if(!list||!isStaff())return;
 var rows=staffPrefixRows("CLOSE:").slice(0,14);
 setHtml(list,listHtml(rows,function(t){var x=parsePrefixed(t,"CLOSE:");
  return '<div class="event">🌙 <b>'+esc(x.date)+"</b> · "+esc(x.done)+"/"+CLOSE_ITEMS.length+" erledigt · "+esc(x.by)+(x.note?"<br>"+esc(x.note):"")+"</div>";},
  "Noch kein Tagesabschluss gespeichert."));}
function renderEasyPrefs(){var e=el("easyToggle");if(e)e.checked=!!prefs.easy;
 var f=el("quietFrom"),t=el("quietTo");if(f)f.value=prefs.quietFrom||"21:00";if(t)t.value=prefs.quietTo||"07:00";}
function inQuietTime(){var now=new Date(),hm=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
 var f=prefs.quietFrom||"21:00",t=prefs.quietTo||"07:00";
 return f<=t?(hm>=f&&hm<t):(hm>=f||hm<t);}
document.addEventListener("change",function(ev){var id=ev.target&&ev.target.id;
 if(id==="easyToggle"){prefs.easy=ev.target.checked;savePrefs();render();}
 if(id==="quietFrom"||id==="quietTo"){prefs[id]=ev.target.value;savePrefs();}});
document.addEventListener("click",function(ev){
 var rb=ev.target&&ev.target.closest?ev.target.closest("[data-read-pinned]"):null;
 if(rb){if(!needApproved("pinnedInfo"))return;rb.disabled=true;
  insert("parent_feedback",{author_id:uid(),rating:"Gelesen",body:"Mitteilung "+rb.dataset.readPinned+" gelesen von "+profile.display_name})
  .then(function(){return loadAll();}).catch(function(e){rb.disabled=false;if(el("pinnedInfo"))el("pinnedInfo").textContent=e.message;});return;}
 var b=ev.target&&ev.target.closest?ev.target.closest("button"):null;if(!b)return;
 function childLabel(selId){var c=el(selId);return c&&c.selectedIndex>=0?c.options[c.selectedIndex].text:"Kind";}
 if(b.id==="rsvpYes"||b.id==="rsvpNo"){if(!needApproved("rsvpInfo"))return;
  var day=el("rsvpDay").value,body=childLabel("rsvpChild")+" · "+day+" · "+(b.id==="rsvpYes"?"✅ Kommt":"❌ Kommt nicht")+" · gemeldet von "+profile.display_name;
  b.disabled=true;insert("parent_feedback",{author_id:uid(),rating:"Kommt",body:body})
  .then(function(){el("rsvpInfo").textContent="Danke, gespeichert: "+body;return loadAll();})
  .catch(function(e){el("rsvpInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
 if(b.id==="consentBtn"){if(!needApproved("consentInfo"))return;
  var cbody=childLabel("consentChild")+" · "+el("consentKind").value+": "+el("consentDecision").value+" · von "+profile.display_name+" ("+displayRoleName(profile)+")";
  b.disabled=true;insert("parent_feedback",{author_id:uid(),rating:"Einwilligung",body:cbody})
  .then(function(){el("consentInfo").textContent="Gespeichert: "+cbody;return loadAll();})
  .catch(function(e){el("consentInfo").textContent=e.message;}).then(function(){b.disabled=false;});}


 if(b.id==="pinnedDraftBtn"){try{localStorage.setItem("felix-pinned-draft",el("pinnedText").value);el("pinnedInfo").textContent="Entwurf auf diesem Gerät gespeichert.";}catch(e){el("pinnedInfo").textContent="Entwurf konnte nicht gespeichert werden.";}}
 if(b.id==="pinnedDraftLoadBtn"){try{el("pinnedText").value=localStorage.getItem("felix-pinned-draft")||"";el("pinnedInfo").textContent=el("pinnedText").value?"Entwurf geladen.":"Kein Entwurf gespeichert.";}catch(e){}}
 if(b.id==="handoverBoardBtn"){if(!(isStaff()||role()==="praktikant"))return;var ht=el("handoverBoardText").value.trim();if(!ht)return el("handoverBoardInfo").textContent="Bitte Übergabe schreiben.";if(/(\d[\s\/-]?){7,}|@|https?:|passwort/i.test(ht))return el("handoverBoardInfo").textContent="Bitte keine Telefonnummer, E-Mail, Links oder Passwörter schreiben.";b.disabled=true;insert("messages",{author_id:uid(),author_role:role(),channel:"Mitarbeiter",body:"📒 ÜBERGABE: "+ht,status:"approved"},"handoverBoardInfo","Übergabe gespeichert.").then(function(){el("handoverBoardText").value="";return loadAll();}).catch(function(e){el("handoverBoardInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
 if(b.id==="hoursDownloadBtn"){var rows=staffPrefixRows("HOURS:").map(function(t){return parsePrefixed(t,"HOURS:");});if(!isStaff())rows=rows.filter(function(x){return profile&&String(x.name).toLowerCase()===String(profile.display_name).toLowerCase();});var total=rows.reduce(function(a,x){return a+Number(x.amount||0);},0);var txt="Felix Kids Club – Stunden-Nachweis\nName: "+(isStaff()?"Team (alle Einträge)":profile.display_name)+"\nGesamt: "+total.toFixed(2).replace(".",",")+" Stunden\n\n"+rows.map(function(x){return x.date+" · "+x.name+" · "+x.amount+" Std. · "+(x.what||"");}).join("\n")+"\n\nUnterschrift Leitung: ____________________\n";download("felix-stunden-nachweis.txt",txt);el("hoursInfo").textContent="Stunden-Nachweis heruntergeladen.";}
 if(b.id==="qualBtn"){if(!isStaff())return;var qn=el("qualName").value.trim(),qu=el("qualUntil").value;
  if(!qn||!qu)return el("qualInfo").textContent="Bitte Person und Ablaufdatum eintragen.";
  b.disabled=true;insert("staff_tasks",{task:"QUAL:"+JSON.stringify({name:qn,kind:el("qualKind").value,until:qu}),category:"Nachweise",assigned_name:"Leitung",done:true})
  .then(function(){el("qualInfo").textContent="Nachweis gespeichert.";return loadAll();})
  .catch(function(e){el("qualInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
 if(b.id==="hoursBtn"){if(!needApproved("hoursInfo"))return;var hn=el("hoursName").value.trim()||profile.display_name;
  var ha=Number(el("hoursAmount").value);if(!ha||ha<=0)return el("hoursInfo").textContent="Bitte Stunden eintragen, z. B. 3.";
  b.disabled=true;insert("staff_tasks",{task:"HOURS:"+JSON.stringify({name:hn,date:el("hoursDate").value||today(),amount:ha,what:el("hoursWhat").value.trim()}),category:"Stunden",assigned_name:hn,done:true})
  .then(function(){el("hoursInfo").textContent="Stunden gespeichert. Danke!";el("hoursAmount").value="";el("hoursWhat").value="";return loadAll();})
  .catch(function(e){el("hoursInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
 if(b.id==="closeBtn"){if(!isStaff())return;
  var checks=Array.prototype.slice.call(document.querySelectorAll(".close-check"));
  var done=checks.filter(function(c){return c.checked;}).length;
  if(done<CLOSE_ITEMS.length&&!window.confirm("Nur "+done+" von "+CLOSE_ITEMS.length+" Punkten erledigt. Trotzdem speichern?"))return;
  b.disabled=true;insert("staff_tasks",{task:"CLOSE:"+JSON.stringify({date:today(),done:done,by:profile.display_name,note:el("closeNote").value.trim(),open:checks.filter(function(c){return !c.checked;}).map(function(c){return c.value;})}),category:"Tagesabschluss",assigned_name:profile.display_name,done:true})
  .then(function(){el("closeInfo").textContent="Tagesabschluss gespeichert ("+done+"/"+CLOSE_ITEMS.length+").";checks.forEach(function(c){c.checked=false;});el("closeNote").value="";return loadAll();})
  .catch(function(e){el("closeInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
});

/* Datenschutz-Anfragen + Dokumenten-Zustimmung 28.12.2026 (v23):
   Auskunft/Berichtigung/Löschung anfragen, Leitung sieht Liste.
   Keine neuen DB-Tabellen: parent_feedback mit Präfix-Rating. */
function renderPrivacy(){var box=el("privacyList");if(!box)return;
 if(!isStaff()){setHtml(box,empty("Anfragen sieht nur die Leitung. Du bekommst Antwort über den Club / die Leitung."));return;}
 var rows=data.parent_feedback.filter(function(x){return x.rating==="Datenschutz";}).slice(0,30);
 setHtml(box,listHtml(rows,function(x){return '<div class="event">🔐 '+esc(x.body)+'<br><span class="small">'+esc(fmtDate(x.created_at))+"</span></div>";},
  "Keine Datenschutz-Anfragen."));}
document.addEventListener("click",function(ev){
 var db=ev.target&&ev.target.closest?ev.target.closest("[data-doc-agree]"):null;
 if(db){if(!needApproved("documents"))return;db.disabled=true;
  insert("parent_feedback",{author_id:uid(),rating:"Dokument",body:"Dokument "+db.dataset.docAgree+" ("+db.dataset.docTitle+") gelesen & einverstanden von "+profile.display_name+" ("+displayRoleName(profile)+")"})
  .then(function(){return loadAll();}).catch(function(e){db.disabled=false;alert(e.message);});return;}
 var b=ev.target&&ev.target.closest?ev.target.closest("button"):null;if(!b)return;
 if(b.id==="privacyBtn"){if(!needApproved("privacyInfo"))return;
  var body=el("privacyKind").value+" · "+profile.display_name+" ("+displayRoleName(profile)+")"+(el("privacyNote").value.trim()?" · "+el("privacyNote").value.trim():"");
  b.disabled=true;insert("parent_feedback",{author_id:uid(),rating:"Datenschutz",body:body})
  .then(function(){el("privacyNote").value="";el("privacyInfo").textContent="Anfrage gesendet. Die Leitung meldet sich. Nichts wird ohne Prüfung gelöscht.";return loadAll();})
  .catch(function(e){el("privacyInfo").textContent=e.message;}).then(function(){b.disabled=false;});}
});

/* ---------- Felix-Freunde: Folgen & Nachrichten, altersgerecht ----------
   28.12.2026. Wie Instagram/Facebook, aber sicher fuer den Club:
   - Kinder ab 11 sehen nur Kinder ab 11 + Team. Erwachsene sehen
     keine Kinderprofile und koennen Kindern nicht folgen/schreiben.
   - Ehrenamtliche Mitarbeiter koennen Kindern nicht sozial folgen (Moderation),
     aber eine Team-Nachricht schreiben, die ein anderer ehrenamtlicher Mitarbeiter
     vorher freigibt.
   - Keine privaten/unmoderierten Nachrichten: Profilkarte, Folgen,
     Nachricht, Beitrag, Herz und Meldung gehen erst an ehrenamtliche Mitarbeiter
     (Status pending in friend_posts, kein neues DB-Table noetig).
   - Daten stehen als Praefix+JSON in friend_posts.body:
     PROFIL:/FOLGEN:/ENTFOLGEN:/NACHRICHT:/REAKTION:/MELDUNG:
     Normaler Text ohne Praefix = Pinnwand-Beitrag (wie bisher). */
function friendParse(p){
 var body=String((p&&p.body)||"");
 var kinds=["PROFIL","FOLGEN","ENTFOLGEN","NACHRICHT","REAKTION","MELDUNG"];
 for(var i=0;i<kinds.length;i++){
  var pre=kinds[i]+":";
  if(body.indexOf(pre)===0){
   try{return{kind:kinds[i].toLowerCase(),data:JSON.parse(body.slice(pre.length))||{}};}
   catch(e){return{kind:kinds[i].toLowerCase(),data:{}};}
  }
 }
 return{kind:"beitrag",data:{text:body}};
}
function friendTextProblem(t){
 var s=String(t||"");
 if(/[\w.+-]+@[\w-]+\.[\w.]+/.test(s))return"Bitte keine E-Mail-Adresse schreiben. Persönliche Daten bleiben privat.";
 if(/https?:\/\/|www\./i.test(s))return"Bitte keinen Link schreiben. Nur Text im Club, keine fremden Seiten.";
 if((s.replace(/\D/g,"").length>=7))return"Bitte keine Telefonnummer oder lange Zahl schreiben. Persönliche Daten bleiben privat.";
 if(/whatsapp|instagram|snapchat|tiktok|telegram|discord/i.test(s))return"Bitte keine anderen Apps oder Kontakte nennen. Schreiben geht nur hier im Club, mit Freigabe durch ehrenamtliche Mitarbeiter.";
 if(/passwort|geheimtreffen|allein treffen|adresse ist|ich wohne in/i.test(s))return"Das gehört nicht hierher. Keine Passwörter, Adressen oder heimlichen Treffen – sprich im Club mit einem ehrenamtlichen Mitarbeiter.";
 return null;
}
function isStaffRole(r){return["mitarbeiter","ehrenamt","monika","micha","admin"].indexOf(r)>=0;}
function isAdultRole(r){return["eltern","betreuer","praktikant"].indexOf(r)>=0;} /* ehrenamt = Mitarbeiter = Team, kein Erwachsenen-Sozialkonto */
function friendCanSee(viewer,target){
 if(isStaffRole(viewer))return true;
 if(viewer==="kind")return target==="kind"||isStaffRole(target);
 if(isAdultRole(viewer))return isAdultRole(target)||isStaffRole(target);
 return false;
}
function friendCanFollow(viewer,target){
 if(viewer==="kind")return target==="kind"||isStaffRole(target);
 if(isStaffRole(viewer))return isStaffRole(target)||isAdultRole(target);
 if(isAdultRole(viewer))return isAdultRole(target)||isStaffRole(target);
 return false;
}
function friendCanMessage(viewer,target){
 if(isStaffRole(viewer)&&target==="kind")return true; /* Team-Nachricht, anderer ehrenamtlicher Mitarbeiter gibt frei */
 return friendCanFollow(viewer,target);
}
/* Chat wie ein Messenger (Chatliste + Sprechblasen), aber moderiert:
   Kinder schreiben nur, wenn sie sich GEGENSEITIG folgen (beide
   Folgen-Freigaben da) - oder ans Team, dem sie folgen. Team darf
   Kindern schreiben (anderer ehrenamtlicher Mitarbeiter gibt frei). Erwachsene
   sehen/schreiben weiterhin keine Kinder. Jede Nachricht bleibt
   pending, bis ein ehrenamtlicher Mitarbeiter sie freigibt. */
var _waChatId=null,_waRenderedChat=null,_waRenderedCount=-1;
function friendMutual(follows,me,other){return !!(follows[me+">"+other]&&follows[other+">"+me]);}
function friendChatEligible(r,me,card,follows){
 if(!r||!card||card.id===me)return false;
 if(!friendCanMessage(r,card.role))return false;
 if(isStaffRole(r)&&card.role==="kind")return true;
 if(r==="kind"&&card.role==="kind")return friendMutual(follows,me,card.id);
 return !!follows[me+">"+card.id];
}
function friendChatWaitReason(r,me,card,follows){
 if(r==="kind"&&card&&card.role==="kind"&&follows[me+">"+card.id]&&!follows[card.id+">"+me])
  return "⏳ Du folgst schon. Chat geht, wenn "+card.nick+" dir auch folgt (Ehrenamtliche Mitarbeiter geben frei).";
 return "";
}
function waTime(v){var d=new Date(v);return isNaN(d)?"":d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});}
function waDayKey(v){var d=new Date(v);return isNaN(d)?"":d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}
function waDayLabel(v){
 var d=new Date(v);if(isNaN(d))return "";
 var now=new Date(),y=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1);
 if(waDayKey(v)===waDayKey(now))return "Heute";
 if(waDayKey(v)===waDayKey(y))return "Gestern";
 return d.toLocaleDateString("de-DE",{weekday:"short",day:"2-digit",month:"2-digit",year:"numeric"});
}
function waListTime(v){
 var d=new Date(v);if(isNaN(d))return "";
 if(waDayKey(v)===waDayKey(new Date()))return waTime(v);
 var y=new Date();y.setDate(y.getDate()-1);
 if(waDayKey(v)===waDayKey(y))return "Gestern";
 return d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit",year:"2-digit"});
}
function waSeenMap(){if(!prefs.waSeen||typeof prefs.waSeen!=="object")prefs.waSeen={};return prefs.waSeen;}
function waMarkSeen(id){if(!id)return;waSeenMap()[id]=new Date().toISOString();savePrefs();}
function friendVisibleMessages(r,me){
 return data.friend_posts.filter(function(p){
  var f=friendParse(p);if(f.kind!=="nachricht")return false;
  var mine=p.author_id===me,toMe=f.data.to===me;
  if(!(p.status==="approved"&&(mine||toMe||isStaff()))&&!(mine&&(p.status==="pending"||p.status==="rejected")))return false;
  if(r==="kind"&&isAdultRole(p.author_role))return false;
  if(isAdultRole(r)&&p.author_role==="kind")return false;
  if(!isStaff()&&!mine&&isBlocked(p.author_id))return false;
  return true;
 }).sort(function(a,b){return String(a.created_at).localeCompare(String(b.created_at));});
}
function renderWaChats(cards,follows,r,me){
 var listEl=el("waChatList"),shell=el("waShell");if(!listEl||!shell)return;
 var msgs=friendVisibleMessages(r,me);
 /* Chat-Partner: chatberechtigt ODER schon Verlauf vorhanden */
 var partners={};
 Object.keys(cards).forEach(function(id){
  var c=cards[id];
  if(id!==me&&!isBlocked(id)&&friendChatEligible(r,me,c,follows))partners[id]=c;
 });
 msgs.forEach(function(p){
  var f=friendParse(p),other=p.author_id===me?f.data.to:p.author_id;
  if(other&&other!==me&&cards[other]&&!isBlocked(other)&&friendCanSee(r,cards[other].role))partners[other]=cards[other];
 });
 if(_waChatId&&!partners[_waChatId])_waChatId=null;
 var q=el("waSearch")?el("waSearch").value.trim().toLowerCase():"";
 var rows=Object.keys(partners).map(function(id){
  var c=partners[id];
  var thread=msgs.filter(function(p){var f=friendParse(p);
   return (p.author_id===me&&f.data.to===id)||(p.author_id===id&&f.data.to===me);});
  var last=thread.length?thread[thread.length-1]:null;
  var seenAt=waSeenMap()[id]||"";
  var unread=thread.filter(function(p){return p.author_id===id&&p.status==="approved"&&String(p.created_at)>seenAt&&_waChatId!==id;}).length;
  var pendingMine=thread.filter(function(p){return p.author_id===me&&p.status==="pending";}).length;
  return{c:c,last:last,unread:unread,pendingMine:pendingMine,eligible:friendChatEligible(r,me,c,follows)};
 }).filter(function(x){return !q||(x.c.nick+" "+x.c.interests).toLowerCase().indexOf(q)>=0;})
 .sort(function(a,b){
  var ta=a.last?String(a.last.created_at):"",tb=b.last?String(b.last.created_at):"";
  if(ta!==tb)return tb.localeCompare(ta);
  return a.c.nick.localeCompare(b.c.nick);});
 if(el("waChatCount"))el("waChatCount").textContent=rows.length?rows.length+(rows.length===1?" Chat":" Chats"):"";
 if(!r){
  setHtml(listEl,empty("Nach Login und Freigabe erscheinen hier deine Chats."));
 }else if(!rows.length){
  setHtml(listEl,'<div class="wa-empty">💬<br><b>Noch keine Chats.</b><br>'+
   (r==="kind"?"Folge oben einem Kind oder dem Team. Kinder-Chat geht, wenn ihr euch <b>gegenseitig</b> folgt – ehrenamtliche Mitarbeiter geben alles vorher frei. 🛡️":
    "Folge oben einer Person (Freigabe abwarten), dann kannst du hier schreiben. Ehrenamtliche Mitarbeiter prüfen jede Nachricht vorher. 🛡️")+"</div>");
 }else{
  setHtml(listEl,rows.map(function(x){
   var c=x.c,last=x.last,preview,time="";
   if(last){
    var lf=friendParse(last);
    preview=(last.author_id===me?"Du: ":"")+String(lf.data.text||"");
    if(last.status==="pending")preview="🕐 "+preview+" (wird geprüft)";
    if(last.status==="rejected")preview="✖ "+preview+" (nicht freigegeben)";
    time=waListTime(last.created_at);
   }else preview=x.eligible?"Noch keine Nachrichten – schreib 👋 Hi!":"Chat gerade nicht möglich";
   return '<button type="button" role="listitem" class="wa-chat-row'+(_waChatId===c.id?" active":"")+
    '" data-faction="friend-chat-open" data-id="'+esc(c.id)+'">'+
    '<span class="wa-avatar" aria-hidden="true">'+esc(c.avatar)+"</span>"+
    '<span class="wa-chat-main"><span class="wa-chat-top"><b>'+esc(c.nick)+'</b>'+
    '<span class="wa-chat-time'+(x.unread?" unread":"")+'">'+esc(time)+"</span></span>"+
    '<span class="wa-chat-preview">'+esc(preview)+"</span>"+
    '<span class="wa-chat-sub">'+esc(displayRoleFor(c.nick,c.role))+(c.interests?" · "+esc(c.interests):"")+"</span></span>"+
    (x.unread?'<span class="wa-unread" aria-label="'+x.unread+' neue Nachrichten">'+x.unread+"</span>":"")+
    (x.pendingMine&&!x.unread?'<span class="wa-pending-dot" title="Wartet auf Freigabe durch ehrenamtliche Mitarbeiter">🕐</span>':"")+
    "</button>";
  }).join(""));
 }
 /* Verlauf */
 var pane=el("waThreadPane");
 shell.classList.toggle("wa-open",!!_waChatId);
 if(!_waChatId){if(pane)pane.hidden=true;_waRenderedChat=null;_waRenderedCount=-1;return;}
 var card=partners[_waChatId];
 if(pane)pane.hidden=false;
 if(el("waThreadAvatar"))el("waThreadAvatar").textContent=card.avatar;
 if(el("waThreadName"))el("waThreadName").textContent=card.nick;
 if(el("waThreadSub"))el("waThreadSub").textContent=displayRoleFor(card.nick,card.role)+
  (card.role==="kind"?" · Chat mit Prüfung durch ehrenamtliche Mitarbeiter 🛡️":" · Ehrenamtliche Mitarbeiter prüfen Nachrichten 🛡️");
 var thread=msgs.filter(function(p){var f=friendParse(p);
  return (p.author_id===me&&f.data.to===_waChatId)||(p.author_id===_waChatId&&f.data.to===me);});
 var html="",lastDay="";
 if(!thread.length)html='<div class="wa-empty-thread">👋<br><b>Schreib die erste Nachricht an '+esc(card.nick)+'.</b><br>Ein ehrenamtlicher Mitarbeiter prüft sie vorher – erst dann sieht '+esc(card.nick)+' sie. 🛡️</div>';
 thread.forEach(function(p){
  var f=friendParse(p),mine=p.author_id===me,day=waDayKey(p.created_at);
  if(day!==lastDay){lastDay=day;html+='<div class="wa-day"><span>'+esc(waDayLabel(p.created_at))+"</span></div>";}
  var status=mine?(p.status==="pending"?'<span class="wa-status pending">🕐 wird geprüft</span>':
   p.status==="rejected"?'<span class="wa-status rejected">✖ nicht freigegeben</span>':
   '<span class="wa-status ok" title="Von ehrenamtlichen Mitarbeitern freigegeben">✓✓</span>'):"";
  html+='<div class="wa-row '+(mine?"mine":"theirs")+'"><div class="wa-bubble'+
   (p.status==="pending"?" pending":"")+(p.status==="rejected"?" rejected":"")+'">'+
   '<span class="wa-text">'+esc(f.data.text||"")+'</span>'+
   '<span class="wa-meta">'+esc(waTime(p.created_at))+" "+status+"</span></div></div>";
 });
 var msgEl=el("waMessages");
 if(msgEl){
  var nearBottom=msgEl.scrollHeight-msgEl.scrollTop-msgEl.clientHeight<140;
  setHtml(msgEl,html);
  if(_waRenderedChat!==_waChatId||thread.length!==_waRenderedCount||nearBottom)
   msgEl.scrollTop=msgEl.scrollHeight;
 }
 _waRenderedChat=_waChatId;_waRenderedCount=thread.length;
 waMarkSeen(_waChatId);
 var eligible=friendChatEligible(r,me,card,follows);
 var sendBtn=el("kidMsgBtn"),input=el("kidMsgText");
 if(sendBtn)sendBtn.disabled=!eligible;
 if(input){input.disabled=!eligible;
  input.placeholder=eligible?"Nachricht schreiben …":"Chat gerade nicht möglich";}
 if(!eligible&&el("kidMsgInfo")&&!el("kidMsgInfo").textContent)
  el("kidMsgInfo").textContent=friendChatWaitReason(r,me,card,follows)||
   "Schreiben geht erst nach gegenseitigem Folgen und Freigabe durch ehrenamtliche Mitarbeiter.";
}
function friendCards(){
 var cards={};
 data.friend_posts.slice().sort(function(a,b){return String(a.created_at).localeCompare(String(b.created_at));})
 .forEach(function(p){
  var f=friendParse(p);
  if(f.kind==="profil"&&p.status==="approved"&&p.author_id)
   cards[p.author_id]={id:p.author_id,role:p.author_role,avatar:f.data.avatar||"🌈",
    nick:String(f.data.nick||"Felix-Mitglied").slice(0,20),interests:String(f.data.interests||"").slice(0,60),
    postId:p.id,created_at:p.created_at};
 });
 return cards;
}
function friendName(id,cards){
 cards=cards||friendCards();
 if(cards[id])return cards[id].nick;
 return profileName(id)||"Felix-Mitglied";
}
function friendAvatar(id,cards){cards=cards||friendCards();return cards[id]?cards[id].avatar:"🌈";}
function friendFollows(){
 var set={};
 data.friend_posts.slice().sort(function(a,b){return String(a.created_at).localeCompare(String(b.created_at));})
 .forEach(function(p){
  if(p.status!=="approved"||!p.author_id)return;
  var f=friendParse(p);
  if(f.kind==="folgen"&&f.data.to)set[p.author_id+">"+f.data.to]=true;
  if(f.kind==="entfolgen"&&f.data.to)delete set[p.author_id+">"+f.data.to];
 });
 return set;
}
function friendPending(kind,authorId,targetId){
 return data.friend_posts.some(function(p){
  if(p.status!=="pending"||p.author_id!==authorId)return false;
  var f=friendParse(p);return f.kind===kind&&f.data.to===targetId;
 });
}
function friendDescribe(p,cards){
 var f=friendParse(p),who=friendAvatar(p.author_id,cards)+" "+friendName(p.author_id,cards)+" ("+roleName(p.author_role)+")";
 if(f.kind==="profil")return"🪪 Profilkarte von "+who+": "+esc(f.data.avatar||"🌈")+" <b>"+esc(f.data.nick||"")+"</b>"+(f.data.interests?" · "+esc(f.data.interests):"");
 if(f.kind==="folgen")return"➕ <b>"+esc(who)+"</b> möchte <b>"+esc(friendName(f.data.to,cards))+"</b> folgen.";
 if(f.kind==="entfolgen")return"➖ <b>"+esc(who)+"</b> möchte <b>"+esc(friendName(f.data.to,cards))+"</b> nicht mehr folgen.";
 if(f.kind==="nachricht")return"💬 Nachricht von <b>"+esc(who)+"</b> an <b>"+esc(friendName(f.data.to,cards))+"</b>:<br>"+esc(f.data.text||"");
 if(f.kind==="reaktion")return"❤️ <b>"+esc(who)+"</b> gibt ein Herz für einen Beitrag.";
 if(f.kind==="meldung")return"🆘 <b>Meldung von "+esc(who)+":</b><br>"+esc(f.data.text||"");
 return"✏️ Beitrag von <b>"+esc(who)+"</b>:<br>"+esc(f.data.text||"");
}
var _profileApplied=null;
function blockedFriends(){if(!Array.isArray(prefs.blockedFriends))prefs.blockedFriends=[];return prefs.blockedFriends;}
function isBlocked(id){return blockedFriends().indexOf(id)>=0;}
function renderFriends(){
 var card=el("friendsCard");if(!card)return;
 var r=role(),cards=friendCards(),follows=friendFollows(),me=uid();
 var rules=el("friendsRules");
 if(rules)setHtml(rules,!r?empty("Bitte einloggen. Nach Freigabe durch die Leitung kannst du hier Leute entdecken, folgen und Nachrichten einreichen."):
  r==="kind"?'<p class="event">🌈 <b>Für dich (ab 11):</b> Du siehst nur Kinder ab 11 und das Team. Chat geht, wenn ihr euch gegenseitig folgt. Folgen und Nachrichten prüfen ehrenamtliche Mitarbeiter vorher – nichts ist privat oder geheim. Keine Adresse, Schule, Nummer oder Passwörter schreiben. Sei freundlich. 💛</p>':
  isStaff()?'<p class="event">🛡️ <b>Team:</b> Profilkarten, Folgen, Nachrichten, Beiträge, Herzen und Meldungen unten freigeben oder ablehnen. Eigene Einträge gibt ein anderer ehrenamtlicher Mitarbeiter frei. Erwachsene sehen keine Kinderprofile; Ehrenamtliche Mitarbeiter folgen Kindern nicht sozial, Team-Nachrichten an Kinder sind moderiert.</p>':
  '<p class="event">👨‍👩‍👧 <b>Für Erwachsene:</b> Du siehst Erwachsene und das Team – <b>keine Kinderprofile</b>, kein Folgen/Schreiben an Kinder. Folgen und Nachrichten werden von ehrenamtlichen Mitarbeitern freigegeben, es gibt keine privaten Nachrichten.</p>');
 if(el("parentPauseBox"))el("parentPauseBox").hidden=!(r==="eltern"||r==="betreuer");
 /* Meine Profilkarte */
 var myCard=me?cards[me]:null;
 var myPending=data.friend_posts.filter(function(p){return p.author_id===me&&p.status==="pending"&&friendParse(p).kind==="profil";})[0];
 setHtml(el("myProfileStatus"),!r?"":myPending?'<p class="event">⏳ Deine Profilkarte wartet auf Freigabe durch ehrenamtliche Mitarbeiter.</p>':
  myCard?'<p class="event">'+esc(myCard.avatar)+" <b>"+esc(myCard.nick)+"</b>"+(myCard.interests?" · "+esc(myCard.interests):"")+'<br><span class="small">✅ Sichtbar für erlaubte Leute im Club. Ändern geht jederzeit, neue Karte wird wieder geprüft.</span></p>':
  '<p class="event">Noch keine Profilkarte. Ohne Karte können andere dich nicht entdecken oder dir folgen.</p>');
 if(r&&me){var _fol=Object.keys(follows).filter(function(k){return k.split(">")[0]===me;}).length;
  var _fer=Object.keys(follows).filter(function(k){return k.split(">")[1]===me;}).length;
  el("myProfileStatus").innerHTML+='<p class="small">➕ Du folgst '+_fol+" · ❤️ "+_fer+" Follower</p>";}
 if(myCard&&_profileApplied!==myCard.postId&&document.activeElement!==el("profileNickname")){
  _profileApplied=myCard.postId;
  if(el("profileAvatar"))el("profileAvatar").value=myCard.avatar;
  if(el("profileNickname"))el("profileNickname").value=myCard.nick;
  if(el("profileInterests"))el("profileInterests").value=myCard.interests;
 }
 if(r&&profile&&el("profileNickname")&&!el("profileNickname").value&&document.activeElement!==el("profileNickname"))
  el("profileNickname").value=String(profile.display_name||"").split(" ")[0].slice(0,20);
 /* Verzeichnis */
 var groups=[["🧒 Kinder ab 11",function(c){return c.role==="kind";}],
             ["🧑‍🏫 Team & ehrenamtliche Mitarbeiter",function(c){return isStaffRole(c.role);}],
             ["👨‍👩‍👧 Erwachsene",function(c){return isAdultRole(c.role);}]];
 var dirHtml=!r?empty("Nach Login und Freigabe erscheinen hier Profilkarten."):groups.map(function(g){
  var _q=el("friendsSearch")?el("friendsSearch").value.trim().toLowerCase():"";
  var rows=Object.keys(cards).map(function(id){return cards[id];})
   .filter(function(c){return c.id!==me&&g[1](c)&&friendCanSee(r,c.role)&&!isBlocked(c.id)&&
    (!_q||(c.nick+" "+c.interests).toLowerCase().indexOf(_q)>=0);})
   .sort(function(a,b){return a.nick.localeCompare(b.nick);});
  if(!rows.length)return "";
  return '<h4 class="area-group">'+g[0]+'</h4><div class="friend-grid">'+rows.map(function(c){
   var followers=Object.keys(follows).filter(function(k){return k.split(">")[1]===c.id;}).length;
   var following=!!follows[me+">"+c.id];
   var pendF=friendPending("folgen",me,c.id),pendU=friendPending("entfolgen",me,c.id);
   var btn="";
   if(friendCanFollow(r,c.role)){
    if(following)btn=pendU?'<span class="badge grey">Entfolgen wartet ⏳</span>':
     '<span class="badge green">Du folgst ✓</span><button type="button" class="grey" data-faction="friend-unfollow" data-id="'+esc(c.id)+'">Nicht mehr folgen</button>';
    else if(pendF)btn='<span class="badge grey">Folgen-Anfrage wartet ⏳</span>';
    else btn='<button type="button" class="purple" data-faction="friend-follow" data-id="'+esc(c.id)+'">➕ Folgen</button>';
   }
   var msgBtn=friendChatEligible(r,me,c,follows)?
    '<button type="button" class="green" data-faction="friend-message-to" data-id="'+esc(c.id)+'">💬 Chat öffnen</button>':
    (friendChatWaitReason(r,me,c,follows)?'<span class="badge grey">💬 Chat: '+esc(c.nick)+' muss dir auch folgen</span>':"");
   return '<div class="friend-card"><div class="friend-avatar" aria-hidden="true">'+esc(c.avatar)+'</div>'+
    '<b>'+esc(c.nick)+'</b><br><span class="small">'+esc(displayRoleFor(c.nick,c.role))+(c.interests?" · "+esc(c.interests):"")+
    "<br>"+followers+" Follower</span><div class=\"friend-actions\">"+btn+msgBtn+
    '<button type="button" class="grey" data-faction="friend-block" data-id="'+esc(c.id)+'">🚫 Blockieren</button></div></div>';
  }).join("")+"</div>";
 }).join("");
 setHtml(el("friendsDirectory"),dirHtml||empty("Noch keine Profilkarten sichtbar. Erst eigene Profilkarte einreichen – ehrenamtliche Mitarbeiter geben Karten frei, dann erscheinen Leute hier."));
 setHtml(el("blockedList"),blockedFriends().length?
  '<h4 class="area-group">🚫 Blockiert (auf diesem Gerät)</h4>'+blockedFriends().map(function(id){
   return '<div class="event">'+esc(friendAvatar(id,cards))+" <b>"+esc(friendName(id,cards))+"</b> "+
    '<button type="button" class="secondary" data-faction="friend-unblock" data-id="'+esc(id)+'">Blockierung aufheben</button></div>';}).join(""):"");
 /* Chats: Chatliste + Verlauf wie ein Messenger, moderiert */
 renderWaChats(cards,follows,r,me);
 /* Pinnwand-Beitraege */
 var posts=data.friend_posts.filter(function(p){
  if(p.status!=="approved"||friendParse(p).kind!=="beitrag")return false;
  if(!isStaff()&&isBlocked(p.author_id))return false;
  if(isStaff())return true;
  if(r==="kind")return p.author_role==="kind"||isStaffRole(p.author_role);
  if(isAdultRole(r))return p.author_role!=="kind";
  return false;
 }).sort(function(a,b){return String(b.created_at).localeCompare(String(a.created_at));});
 var myFollowing=Object.keys(follows).filter(function(k){return k.split(">")[0]===me;})
  .map(function(k){return k.split(">")[1];});
 var feed=myFollowing.length?posts.filter(function(p){
  return p.author_id===me||myFollowing.indexOf(p.author_id)>=0||isStaffRole(p.author_role);}):posts;
 setHtml(el("friendList"),!r?empty("Nach Login und Freigabe."):
  (myFollowing.length?"":'<p class="small">Du folgst noch niemandem – hier sind alle erlaubten Beiträge. Folge Leuten oben, dann zeigt die Pinnwand zuerst ihre Beiträge.</p>')+
  listHtml(feed,function(p){
   var hearts=data.friend_posts.filter(function(x){
    var f=friendParse(x);return f.kind==="reaktion"&&f.data.post===p.id&&x.status==="approved";}).length;
   var reacted=data.friend_posts.some(function(x){
    var f=friendParse(x);return f.kind==="reaktion"&&f.data.post===p.id&&x.author_id===me&&x.status!=="rejected";});
   return '<div class="msg"><span class="friend-avatar-inline" aria-hidden="true">'+esc(friendAvatar(p.author_id,cards))+"</span> <b>"+
    esc(friendName(p.author_id,cards))+"</b> <span class=\"small\">"+esc(displayRoleFor(friendName(p.author_id,cards),p.author_role))+" · "+esc(fmtDate(p.created_at))+"</span><br>"+
    esc(friendParse(p).data.text||"")+'<div class="friend-actions"><span class="badge pink">❤️ '+hearts+"</span>"+
    (p.author_id!==me&&!reacted?'<button type="button" class="pink" data-faction="friend-heart" data-id="'+esc(p.id)+'">❤️ Herz geben</button>':"")+
    (p.author_id!==me?'<button type="button" class="grey" data-faction="friend-report-post" data-id="'+esc(p.id)+'">🆘 Melden</button>':"")+
    "</div></div>";
  },"Noch keine freigegebenen Beiträge. Schreib den ersten Beitrag – ehrenamtliche Mitarbeiter geben ihn frei."));
 /* Moderation / eigene Meldungen */
 if(isStaff()){
  var _prio={meldung:0,nachricht:1,profil:2,folgen:3,entfolgen:3,beitrag:4,reaktion:5};
  var pending=data.friend_posts.filter(function(p){return p.status==="pending";})
   .sort(function(a,b){return (_prio[friendParse(a).kind]-_prio[friendParse(b).kind])||
    String(a.created_at).localeCompare(String(b.created_at));});
  var _cnt=function(k){return pending.filter(function(p){return friendParse(p).kind===k;}).length;};
  setHtml(el("friendModeration"),(pending.length?'<p class="event">🛡️ <b>'+pending.length+" warten:</b> 🆘 "+_cnt("meldung")+
   " Meldungen · 💬 "+_cnt("nachricht")+" Nachrichten · 🪪 "+_cnt("profil")+" Profilkarten · ➕ "+(_cnt("folgen")+_cnt("entfolgen"))+
   " Folgen · ✏️ "+_cnt("beitrag")+" Beiträge · ❤️ "+_cnt("reaktion")+" Herzen. Meldungen stehen oben.</p>":"")+
   listHtml(pending,function(p){
   return '<div class="msg pending">'+friendDescribe(p,cards)+'<br><span class="small">'+esc(fmtDate(p.created_at))+"</span><br>"+
    (p.author_id===me?'<span class="small">Dein eigener Eintrag – bitte einen anderen ehrenamtlichen Mitarbeiter prüfen lassen.</span>':
     actionBtn("approve-friend",p.id,"✅ Freigeben","green")+actionBtn("reject-friend",p.id,"Ablehnen","grey"))+"</div>";
  },"Keine Einträge warten auf Freigabe. 🎉"));
 }else{
  var myReports=data.friend_posts.filter(function(p){
   return p.author_id===me&&friendParse(p).kind==="meldung";});
  setHtml(el("friendModeration"),empty("Moderation nur für ehrenamtliche Mitarbeiter/Leitung.")+
   (myReports.length?listHtml(myReports,function(p){
    return '<div class="msg'+(p.status==="pending"?" pending":"")+'">🆘 Deine Meldung · '+
     (p.status==="pending"?"⏳ Ehrenamtliche Mitarbeiter schauen sie an":p.status==="approved"?"✅ Ehrenamtliche Mitarbeiter haben sie gesehen":"geschlossen")+
     "<br>"+esc(friendParse(p).data.text||"")+"</div>";},""):""));
 }
}
function friendInsert(kind,dataObj,infoId,okText,forcePending){
 if(!needApproved(infoId))return Promise.resolve(false);
 return doInsert("friend_posts",{author_id:uid(),author_role:role(),
  body:kind+":"+JSON.stringify(dataObj),
  status:(forcePending||!isStaff())?"pending":"approved"},infoId,okText);
}
document.addEventListener("click",function(ev){
 var t=ev.target&&ev.target.closest?ev.target:(ev.target&&ev.target.parentElement);
 if(!t||!t.closest)return;
 var b=t.closest("button");if(!b)return;
 if(b.id==="profileCardBtn"){
  if(!needApproved("profileCardInfo"))return;
  var nick=val("profileNickname"),interests=val("profileInterests");
  if(nick.length<2)return el("profileCardInfo").textContent="Bitte Spitznamen/Vornamen eintragen (mind. 2 Zeichen).";
  var bad=friendTextProblem(nick+" "+interests);if(bad)return el("profileCardInfo").textContent=bad;
  b.disabled=true;
  friendInsert("PROFIL",{avatar:el("profileAvatar").value,nick:nick.slice(0,20),interests:interests.slice(0,60)},
   "profileCardInfo",isStaff()?"Profilkarte sichtbar.":"Profilkarte eingereicht. Ehrenamtliche Mitarbeiter geben sie frei.")
  .then(function(){b.disabled=false;});
  return;
 }
 if(b.id==="kidMsgBtn"){
  if(!needApproved("kidMsgInfo"))return;
  var target=_waChatId;
  var text=val("kidMsgText").trim();
  if(!target)return el("kidMsgInfo").textContent="Erst links einen Chat antippen, dann schreiben.";
  if(!text)return el("kidMsgInfo").textContent="Bitte Nachricht schreiben.";
  var bad2=friendTextProblem(text);if(bad2)return el("kidMsgInfo").textContent=bad2;
  var cards=friendCards(),tc=cards[target];
  if(!tc||!friendCanMessage(role(),tc.role))return el("kidMsgInfo").textContent="An diese Person darfst du hier nicht schreiben. Kinder schreiben nur an Kinder ab 11 und ans Team; Erwachsene nicht an Kinder.";
  if(!friendChatEligible(role(),uid(),tc,friendFollows()))
   return el("kidMsgInfo").textContent=friendChatWaitReason(role(),uid(),tc,friendFollows())||
    "Chat geht erst nach gegenseitigem Folgen und Freigabe durch ehrenamtliche Mitarbeiter.";
  b.disabled=true;
  friendInsert("NACHRICHT",{to:target,text:text.slice(0,200)},"kidMsgInfo",
   "Nachricht eingereicht. Ein ehrenamtlicher Mitarbeiter prüft sie vorher – keine private Nachricht.",true)
  .then(function(ok){b.disabled=false;if(ok){el("kidMsgText").value="";waCharCount();}});
  return;
 }
 if(b.id==="reportBtn"){
  if(!needApproved("reportInfo"))return;
  var rt=val("reportText");
  if(!rt)return el("reportInfo").textContent="Bitte kurz beschreiben, was passiert ist.";
  b.disabled=true;
  friendInsert("MELDUNG",{text:rt.slice(0,300)},"reportInfo",
   "Danke, Meldung ist bei den ehrenamtlichen Mitarbeitern. Sprich im Club auch direkt mit einem ehrenamtlichen Mitarbeiter.",true)
  .then(function(ok){b.disabled=false;if(ok)el("reportText").value="";});
  return;
 }
 if(b.id==="parentPauseBtn"){
  if(!needApproved("reportInfo"))return;
  b.disabled=true;
  friendInsert("MELDUNG",{text:"Eltern/Betreuer "+profile.display_name+" bittet um Prüfung/Pause der Freunde-Aktivität des eigenen Kindes."},
   "reportInfo","Anfrage ist bei den ehrenamtlichen Mitarbeitern. Sie melden sich im Club.",true)
  .then(function(){b.disabled=false;});
  return;
 }
 var a=b.dataset&&b.dataset.faction,id=b.dataset&&b.dataset.id;
 if(!a||a.indexOf("friend-")!==0)return;
 if(a==="friend-quick"){
  if(!_waChatId){el("kidMsgInfo").textContent="Erst einen Chat antippen.";return;}
  el("kidMsgText").value=id;waCharCount();el("kidMsgText").focus();return;}
 if(a==="friend-emoji"){
  if(!_waChatId){el("kidMsgInfo").textContent="Erst einen Chat antippen.";return;}
  var _inp=el("kidMsgText");
  if((_inp.value+id).length<=200)_inp.value+=id;
  waCharCount();_inp.focus();return;}
 if(a==="friend-chat-open"){
  _waChatId=id;el("kidMsgInfo").textContent="";renderFriends();
  var _t=el("kidMsgText");if(_t&&window.innerWidth>=720)_t.focus();
  return;}
 if(a==="friend-chat-back"){_waChatId=null;renderFriends();return;}
 if(a==="friend-chat-report"){
  var _c=friendCards()[_waChatId];
  el("reportText").value="Chat melden"+(_c?" mit "+_c.nick:"")+": ";
  scrollToAnchor("reportText");el("reportText").focus();return;}
 if(a==="friend-block"){
  if(!isBlocked(id)){blockedFriends().push(id);savePrefs();}
  el("profileCardInfo").textContent="🚫 Blockiert: Du siehst diese Person hier nicht mehr. Sag im Club einem ehrenamtlichen Mitarbeiter Bescheid, wenn etwas war.";
  renderFriends();return;
 }
 if(a==="friend-unblock"){
  prefs.blockedFriends=blockedFriends().filter(function(x){return x!==id;});savePrefs();
  el("profileCardInfo").textContent="Blockierung aufgehoben.";
  renderFriends();return;
 }
 if(a==="friend-follow"||a==="friend-unfollow"){
  if(!needApproved("profileCardInfo"))return;
  var c2=friendCards()[id];
  if(!c2||!friendCanFollow(role(),c2.role))
   return el("profileCardInfo").textContent="Folgen geht hier nur in erlaubten Gruppen: Kinder → Kinder/Team, Erwachsene → Erwachsene/Team, Team → Erwachsene/Team.";
  b.disabled=true;
  friendInsert(a==="friend-follow"?"FOLGEN":"ENTFOLGEN",{to:id},"profileCardInfo",
   isStaff()?(a==="friend-follow"?"Du folgst jetzt.":"Nicht mehr gefolgt."):
   (a==="friend-follow"?"Folgen-Anfrage eingereicht. Ehrenamtliche Mitarbeiter geben sie frei.":"Entfolgen eingereicht. Ehrenamtliche Mitarbeiter geben es frei."))
  .then(function(){b.disabled=false;});
 }else if(a==="friend-heart"){
  if(!needApproved("friendInfo"))return;
  b.disabled=true;
  friendInsert("REAKTION",{post:id},"friendInfo",
   isStaff()?"Herz gegeben. ❤️":"Herz eingereicht. Ehrenamtliche Mitarbeiter geben es frei. ❤️")
  .then(function(){b.disabled=false;});
 }else if(a==="friend-message-to"){
  _waChatId=id;el("kidMsgInfo").textContent="";renderFriends();
  scrollToAnchor("waShell");
  var _inp2=el("kidMsgText");if(_inp2)_inp2.focus();
 }else if(a==="friend-report-post"){
  var p=data.friend_posts.filter(function(x){return x.id===id;})[0];
  el("reportText").value="Beitrag melden von "+friendName(p?p.author_id:"")+": "+(p?friendParse(p).data.text||"":"");
  scrollToAnchor("reportText");el("reportText").focus();
 }
});

function waCharCount(){
 var i=el("kidMsgText"),c=el("waCharCount");
 if(i&&c)c.textContent=i.value.length+" / 200";
}
document.addEventListener("input",function(ev){
 if(!ev.target)return;
 if(ev.target.id==="friendsSearch"||ev.target.id==="waSearch")renderFriends();
 if(ev.target.id==="kidMsgText")waCharCount();
});
document.addEventListener("keydown",function(ev){
 if(ev.target&&ev.target.id==="kidMsgText"&&ev.key==="Enter"&&!ev.shiftKey){
  ev.preventDefault();
  var b=el("kidMsgBtn");if(b&&!b.disabled)b.click();
 }
});

/* v75 Sortierung + v74 Zielgruppen: Hilfe, Eltern, Übergabe, Verfügbarkeit, Leitung, Lerntagebuch */
function renderTargetGroups(){
 /* v75: Startseite feste Reihenfolge, Wichtiges oben */
 var home=el("home");
 if(home){["pinnedCard","roleHomeCard","todayCard","foodHomeCard","myCardHomeCard","printCardsHomeCard","paperRegsHomeCard","targetCard","feedbackHomeCard"].forEach(function(id){var n=el(id);if(n&&n.parentNode===home)home.appendChild(n);});
  document.querySelectorAll(".home-more").forEach(function(n){home.appendChild(n);});}
 /* Nur eigener Zielgruppen-Bereich sichtbar */
 var r=role(),mine=r==="kind"?"kind":r==="eltern"?"eltern":r==="betreuer"?"betreuer":r==="praktikant"?"praktikant":r==="admin"?"leitung":"mitarbeiter";
 document.querySelectorAll(".target-group").forEach(function(d){var show=d.dataset.target===mine;d.hidden=!show;if(show)d.open=true;});
 if(el("targetCard"))el("targetCard").hidden=!isApproved();
 var lo=el("leadershipOverview");if(!lo)return;
 var pending=data.profiles.filter(function(p){return p.status==="pending";}).length;
 var fb=data.parent_feedback.filter(function(f){return /⭐/.test(String(f.rating||""));}).length;
 var help=data.parent_feedback.filter(function(f){return f.rating==="Hilfe";}).length;
 lo.innerHTML="<p class='event'>Wartende Konten: <b>"+pending+"</b> · Feedback: <b>"+fb+"</b> · Hilfe-Nachrichten: <b>"+help+"</b></p>";
 var tl=el("targetList");if(!tl)return;
 var team=profile&&["admin","mitarbeiter"].indexOf(profile.role)>=0;
 if(!team){tl.innerHTML="";return;}
 var rows=data.parent_feedback.filter(function(f){return ["Hilfe","Eltern","Übergabe","Verfügbarkeit","Lerntagebuch"].indexOf(f.rating)>=0;}).slice(0,30);
 tl.innerHTML="<h3>Neue Zielgruppen-Nachrichten (nur Team)</h3>"+(rows.length?rows.map(function(f){return "<div class='event'><b>"+esc(f.rating)+"</b> "+esc(String(f.created_at||"").slice(0,10))+"<br>"+esc(f.body||"")+"</div>";}).join(""):"<p class='small'>Noch keine Nachrichten.</p>");
}
document.addEventListener("click",function(e){
 var b=e.target.closest(".target-send");if(!b)return;
 var txt=val(b.dataset.text),extra=b.dataset.extra?el(b.dataset.extra).value:"";
 var info=el(b.dataset.info);
 if(!txt&&b.dataset.rating!=="Verfügbarkeit"){info.textContent="Bitte kurz etwas schreiben.";return;}
 if(/https?:\/\/|www\.|[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+?\d[\s\/-]*){7,}|passwort/i.test(txt)){info.textContent="🔒 Bitte keine Links, E-Mail, Telefonnummer oder Passwörter schreiben.";return;}
 var who=profile?displayRoleName(profile):"Unbekannt";
 doInsert("parent_feedback",{author_id:uid(),rating:b.dataset.rating,body:"["+b.dataset.rating+" · "+who+(extra?" · "+extra:"")+"] "+txt},b.dataset.info,"Danke! Das Team liest es.");
 el(b.dataset.text).value="";
});


/* v77 Benachrichtigungs-Wünsche lokal speichern */
(function(){var ids=["notifyNews","notifyEvents","notifyFood","notifyChat"];
 function load(){try{var p=JSON.parse(localStorage.getItem("felixNotifyPrefs")||"{}");ids.forEach(function(id){if(el(id)&&p[id]!=null)el(id).checked=!!p[id];});}catch(e){}}
 function save(){var p={};ids.forEach(function(id){if(el(id))p[id]=el(id).checked;});try{localStorage.setItem("felixNotifyPrefs",JSON.stringify(p));}catch(e){}if(el("pushInfo"))el("pushInfo").textContent="Auswahl auf diesem Gerät gespeichert.";}
 document.addEventListener("DOMContentLoaded",function(){load();ids.forEach(function(id){if(el(id))el(id).addEventListener("change",save);});});
})();

/* ===== v85: Anmeldung A4 wie Papierformular (v84) (Junge blau / Mädchen rot) =====
   Startseite vor Login: Blatt ausdrucken/herunterladen oder direkt
   abschicken (Unterschrift + Pflichtfelder werden geprüft).
   Ausgefüllte Anmeldungen: nur Leitung/Mitarbeiter, sortiert
   Jungen/Mädchen, alphabetisch Vorname Nachname, mit Einscannen.
   Tabelle: paper_registrations (SQL: supabase-v84-anmeldungen.sql). */
var _sigDrawn=false,_sigStrokes=0,_sigInit=false;
function openPaperForm(gender){
 if(el("pfGender")&&(gender==="junge"||gender==="maedchen"))el("pfGender").value=gender;
 updatePaperFormTitle();
 showView("paperFormView",true,"paperFormCard");
}
function updatePaperFormTitle(){
 var g=el("pfGender")?el("pfGender").value:"junge";
 var girl=g==="maedchen";
 var t=el("paperFormTitle");
 if(t)t.textContent=girl?"Kostenlose Anmeldung für mein Kind (MÄDCHEN)":"Kostenlose Anmeldung für mein Kind (JUNGE)";
 var card=el("paperFormCard");
 if(card){card.classList.toggle("paper-girl-card",girl);card.classList.toggle("paper-boy-card",!girl);}
 if(el("paperJMLetter"))el("paperJMLetter").textContent=girl?"M":"J";
 if(el("paperJMWord"))el("paperJMWord").textContent=girl?"ädchen":"unge";
 if(el("pfBoxJunge"))el("pfBoxJunge").textContent=girl?"☐":"☑";
 if(el("pfBoxMaedchen"))el("pfBoxMaedchen").textContent=girl?"☑":"☐";
 if(el("pfToday"))el("pfToday").textContent=new Date().toLocaleDateString("de-DE");
}
function initSignaturePad(){
 var cv=el("pfSignature");if(!cv||_sigInit)return;_sigInit=true;
 var ctx=cv.getContext("2d");
 ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
 ctx.strokeStyle="#263238";ctx.lineWidth=4;ctx.lineCap="round";ctx.lineJoin="round";
 var drawing=false,last=null;
 function pos(e){var r=cv.getBoundingClientRect();
  return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};}
 cv.addEventListener("pointerdown",function(e){e.preventDefault();drawing=true;last=pos(e);
  try{cv.setPointerCapture(e.pointerId);}catch(err){}});
 cv.addEventListener("pointermove",function(e){if(!drawing)return;e.preventDefault();
  var p=pos(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
  _sigStrokes+=Math.abs(p.x-last.x)+Math.abs(p.y-last.y);last=p;
  if(_sigStrokes>60&&!_sigDrawn){_sigDrawn=true;
   if(el("pfSignatureInfo"))el("pfSignatureInfo").textContent="✅ Unterschrift vorhanden.";}});
 function end(){drawing=false;}
 cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
}
function clearSignature(){
 var cv=el("pfSignature");if(!cv)return;
 var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
 _sigDrawn=false;_sigStrokes=0;
 if(el("pfSignatureInfo"))el("pfSignatureInfo").textContent="Noch keine Unterschrift gezeichnet.";
}
function paperFormData(){
 return {
  gender:el("pfGender")?el("pfGender").value:"junge",
  first_name:val("pfFirstName"),last_name:val("pfLastName"),
  birth_date:val("pfBirthDate")||null,street:val("pfStreet"),
  postal_code:val("pfPostalCode"),city:val("pfCity"),school:val("pfSchool"),
  parent_phone:val("pfParentPhone"),child_phone:val("pfChildPhone"),
  email:val("pfEmail"),father_name:val("pfFatherName"),mother_name:val("pfMotherName"),
  nationality:val("pfNationality"),religion:val("pfReligion"),
  illnesses:val("pfIllnesses"),medication:val("pfMedication"),notes:val("pfNotes"),
  volunteer_interest:!!(el("pfVolunteer")&&el("pfVolunteer").checked),
  donation_interest:!!(el("pfDonation")&&el("pfDonation").checked),
  rules_consent:!!(el("pfRules")&&el("pfRules").checked),
  photo_publication:!!(el("pfPhotoPub")&&el("pfPhotoPub").checked),
  signer_name:val("pfSignerName")};
}
function validatePaperForm(d,needSignature){
 var missing=[];
 if(!d.first_name)missing.push("Vorname des Kindes");
 if(!d.last_name)missing.push("Familienname des Kindes");
 if(!d.birth_date)missing.push("Geburtsdatum");
 if(!d.street)missing.push("Straße und Hausnummer");
 if(!/^\d{5}$/.test(d.postal_code||""))missing.push("PLZ (5 Zahlen)");
 if(!d.city)missing.push("Ort");
 if(!d.parent_phone)missing.push("Handy Eltern");
 if(!validEmail(d.email))missing.push("gültige E-Mail");
 if(!d.rules_consent)missing.push("Regeln gelesen und einverstanden (Häkchen)");
 if(needSignature){
  if(!d.signer_name)missing.push("Name der/des Sorgeberechtigten");
  if(!_sigDrawn)missing.push("Unterschrift (im Feld zeichnen)");
 }
 return missing;
}
/* A4-Blatt wie Papierformular zeichnen (1240x1754 = A4 bei 150 dpi) */
function renderPaperCanvas(d){
 var W=1240,H=1754,cv=document.createElement("canvas");cv.width=W;cv.height=H;
 var x=cv.getContext("2d");
 var girl=d.gender==="maedchen";
 var main=girl?"#c62828":"#1565c0",light=girl?"#fce4ec":"#e3f2fd";
 x.fillStyle="#ffffff";x.fillRect(0,0,W,H);
 x.strokeStyle=main;x.lineWidth=4;x.strokeRect(26,26,W-52,H-52);
 x.lineWidth=1.5;x.strokeRect(38,38,W-76,H-76);
 /* Kopf: J/M-Kasten, E-Mail, Logo, Webseite */
 x.fillStyle=main;x.fillRect(58,48,150,84);
 x.fillStyle="#ffffff";x.textAlign="left";
 x.font="bold 56px Arial";x.fillText(girl?"M":"J",72,114);
 x.font="bold 22px Arial";x.fillText(girl?"ädchen":"unge",girl?124:112,114);
 x.fillStyle=main;x.font="bold 24px Arial";
 x.fillText("info@felixkidsclub.de",224,104);
 x.textAlign="right";x.fillText("www.felixkidsclub.de",W-58,104);x.textAlign="left";
 var logo=document.querySelector(".paper-logo")||document.querySelector(".guest-logo")||document.querySelector("img.logo");
 if(logo&&logo.complete&&logo.naturalWidth){
  try{x.drawImage(logo,545,42,220,105);}catch(e){}
 }else{
  x.fillStyle="#e65100";x.font="bold 42px Arial";x.textAlign="center";
  x.fillText("FELIX",655,102);x.textAlign="left";
 }
 x.fillStyle="#37474f";x.font="23px Arial";x.textAlign="center";
 x.fillText("Kids- + Youth-Club · Breidbacher Tor 9 · 42651 Solingen · Tel. 0160 / 360 6 360",W/2,168,W-140);
 /* Titelbalken */
 x.fillStyle=light;x.fillRect(58,182,W-116,54);
 x.strokeStyle=main;x.lineWidth=2.5;
 x.beginPath();x.moveTo(58,182);x.lineTo(W-58,182);x.moveTo(58,236);x.lineTo(W-58,236);x.stroke();
 x.fillStyle="#263238";x.font="bold 37px Arial";
 x.fillText(girl?"Kostenlose Anmeldung für mein Kind (MÄDCHEN)":"Kostenlose Anmeldung für mein Kind (JUNGE)",W/2,220,W-140);
 x.font="20px Arial";
 x.fillText("Die angegebenen Daten stehen teilweise (Name / Geb.-Dat. / Tel.) auf der Club-Karte,",W/2,262,W-140);
 x.fillText("werden aber NICHT an Dritte weitergegeben. (Daten dienen dazu, die Eltern bei Bedarf zu erreichen.)",W/2,288,W-140);
 x.textAlign="left";
 /* Roter Pfeil */
 x.fillStyle="#c62828";x.beginPath();
 x.moveTo(58,302);x.lineTo(186,302);x.lineTo(214,320);x.lineTo(186,338);x.lineTo(58,338);x.closePath();x.fill();
 x.fillStyle="#263238";x.font="bold 26px Arial";
 x.fillText("Bitte deutlich (Druckschrift) ausfüllen – und unten unterschreiben",230,330,W-300);
 /* Felder links, FELIX-Box rechts */
 var FX=58,FW=800,y=378;
 x.strokeStyle=main;x.lineWidth=3;x.strokeRect(892,352,290,566);
 x.lineWidth=1.5;x.strokeRect(900,360,274,550);
 x.fillStyle=light;x.fillRect(904,364,266,542);
 x.fillStyle="#263238";x.font="22px Arial";x.textAlign="center";
 x.fillText("Bitte nicht beschreiben",1037,402);
 x.font="bold 24px Arial";x.fillText("Bemerkungen",1037,434);x.fillText("FELIX",1037,466);
 x.font="22px Arial";x.textAlign="left";
 x.fillText("Club-Karte",922,796);x.fillText("ausgehändigt  ☐",922,828);
 x.font="19px Arial";
 x.fillText("Eltern pers. angemeldet ☐",922,860);
 x.fillText("Kind pers. angemeldet ☐",922,886);
 x.fillText("Club-Karte ausgehändigt ☐",922,912);
 function dotted(x1,x2,yy){
  x.strokeStyle="#78909c";x.lineWidth=2;x.setLineDash([2,6]);
  x.beginPath();x.moveTo(x1,yy);x.lineTo(x2,yy);x.stroke();x.setLineDash([]);
 }
 function row(label,value){
  x.fillStyle="#263238";x.font="25px Arial";x.fillText(label,FX,y);
  var lw=x.measureText(label).width+14;
  dotted(FX+lw,FX+FW,y+7);
  x.font="bold 27px Arial";
  x.fillText(String(value||""),FX+lw+8,y,FW-lw-16);
  y+=42;
 }
 function row2(l1,v1,w1,l2,v2){
  x.fillStyle="#263238";x.font="25px Arial";x.fillText(l1,FX,y);
  var lw1=x.measureText(l1).width+12;
  dotted(FX+lw1,FX+w1,y+7);
  x.font="bold 27px Arial";x.fillText(String(v1||""),FX+lw1+8,y,w1-lw1-16);
  x.font="25px Arial";x.fillText(l2,FX+w1+24,y);
  var lw2=x.measureText(l2).width+12;
  dotted(FX+w1+24+lw2,FX+FW,y+7);
  x.font="bold 27px Arial";x.fillText(String(v2||""),FX+w1+32+lw2,y,FW-w1-32-lw2);
  y+=42;
 }
 x.fillStyle="#263238";x.font="26px Arial";
 x.fillText((girl?"☐":"☑")+" Junge    "+(girl?"☑":"☐")+" Mädchen  (bitte ankreuzen)",FX,y);y+=42;
 row("Vorname (Kind):",d.first_name);
 row("Familienname:",d.last_name);
 row("Straße:",d.street);
 row2("Postleitzahl:",d.postal_code,300,"Ort:",d.city);
 row("Geburts-Datum: Tag / Monat / Jahr:",d.birth_date?d.birth_date.split("-").reverse().join("."):"");
 row("In welche Schule / Kita geht das Kind?",d.school);
 row("Handy / Eltern:",d.parent_phone);
 row("Handy Kind:",d.child_phone);
 row("E-Mail:",d.email);
 row("Vorname Vater:",d.father_name);
 row("Vorname Mutter:",d.mother_name);
 row2("Nationalität:",d.nationality,380,"Religion:",d.religion);
 /* Regeln mit Bitte-lesen-Pfeil */
 y+=16;
 x.fillStyle="#c62828";x.beginPath();
 x.moveTo(58,y-26);x.lineTo(196,y-26);x.lineTo(226,y-8);x.lineTo(196,y+10);x.lineTo(58,y+10);x.closePath();x.fill();
 x.fillStyle="#ffffff";x.font="bold 24px Arial";x.fillText("Bitte lesen",72,y+1);
 y+=34;
 x.fillStyle="#263238";x.font="24px Arial";
 var rules=[
  "•  Ich erlaube meinem Kind, den „FELIX Kids-Club“ zu besuchen.",
  "•  Der „FELIX Kids-Club“ übernimmt keinerlei Haftung für mein Kind.",
  "•  Ich erkläre mich damit einverstanden, dass gegebenenfalls Bilder meines Kindes",
  "    veröffentlicht werden (TV, Film, Presse, Internet, Flyer, Broschüren, Bücher etc.).",
  "•  Ich ermächtige den FELIX Kids-Club, dass die gegebenen Daten im Rahmen der",
  "    FELIX Kids-Club-Arbeit verwandt werden dürfen.",
  "•  Den Eltern + Kids entstehen keinerlei Kosten!",
  "•  Kostenlose Essensausgabe für Kinder, nur mit mitgebrachter und gültiger Clubkarte.",
  "•  Es dürfen keine eigenen Getränke, kein eigenes Essen und keine Süßigkeiten",
  "    in den Club mitgebracht werden!"];
 rules.forEach(function(l){x.fillText(l,58,y,W-116);y+=29;});
 y+=8;
 x.font="24px Arial";
 x.fillText((d.rules_consent?"☑":"☐")+" Regeln gelesen und einverstanden    "+(d.photo_publication?"☑":"☐")+" Bilder dürfen veröffentlicht werden",58,y,W-116);y+=42;
 /* Unterschrift */
 x.font="26px Arial";
 x.fillText("Solingen, den "+new Date().toLocaleDateString("de-DE"),58,y);
 x.font="bold 26px Arial";x.fillText("Name: "+(d.signer_name||""),470,y,W-528);y+=40;
 x.fillStyle="#fff176";x.fillRect(98,y-28,196,38);
 x.fillStyle="#263238";x.font="bold 28px Arial";
 x.fillText("✕  Unterschrift",58,y);
 x.font="26px Arial";x.fillText("eines Erziehungsberechtigten",322,y);y+=14;
 dotted(58,W-58,y+96);
 var sig=el("pfSignature");
 if(sig&&_sigDrawn)x.drawImage(sig,320,y,600,92);
 y+=128;
 /* Krankheiten / Medikamente / Bemerkungen */
 function health(label,value){
  x.fillStyle="#263238";x.font="25px Arial";x.fillText(label,58,y);
  var lw=x.measureText(label).width+14;
  dotted(58+lw,W-58,y+7);
  x.font="bold 25px Arial";x.fillText(String(value||""),66+lw,y,W-140-lw);
  y+=40;
 }
 health("Krankheiten / Allergien:",d.illnesses);
 health("Medikamente:",d.medication);
 health("Bemerkungen / Anregungen:",d.notes);
 /* Grüner Kasten unten */
 y+=4;
 x.fillStyle="#e8f5e9";x.fillRect(58,y,W-116,92);
 x.strokeStyle="#66bb6a";x.lineWidth=2.5;x.strokeRect(58,y,W-116,92);
 x.fillStyle="#263238";x.font="24px Arial";
 x.fillText((d.volunteer_interest?"☑":"☐")+" Interesse an ehrenamtlicher Mitarbeit im FELIX Kids-Club? Ja – bei Felix melden",76,y+34,W-152);
 x.fillText((d.donation_interest?"☑":"☐")+" Ich möchte den FELIX Kids-Club mit einer Spende unterstützen. Freiwillig!",76,y+64,W-152);
 x.font="21px Arial";
 x.fillText("Spenden-Konto: Stadt-Sparkasse Solingen · IBAN: DE07 3425 0000 0000 2067 06",76,y+86,W-152);
 return cv;
}
function makeA4Pdf(cv){
 var enc=new TextEncoder(),parts=[],offsets=[],len=0;
 function add(v){var b=typeof v==="string"?enc.encode(v):v;parts.push(b);len+=b.length;}
 function obj(n,body){offsets[n]=len;add(n+" 0 obj\n");add(body);add("\nendobj\n");}
 add("%PDF-1.4\n");
 var pageW=595.28,pageH=841.89;
 obj(1,"<< /Type /Catalog /Pages 2 0 R >>");
 obj(2,"<< /Type /Pages /Kids [4 0 R] /Count 1 >>");
 obj(3,"<< /Title (Felix Kids Club Anmeldung A4) >>");
 obj(4,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+pageW+" "+pageH+
  "] /Resources << /XObject << /Im0 6 0 R >> >> /Contents 5 0 R >>");
 var stream="q "+pageW+" 0 0 "+pageH+" 0 0 cm /Im0 Do Q";
 obj(5,"<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream");
 var b64=cv.toDataURL("image/jpeg",0.92).split(",")[1],bin=atob(b64);
 var bytes=new Uint8Array(bin.length);
 for(var j=0;j<bin.length;j++)bytes[j]=bin.charCodeAt(j);
 offsets[6]=len;
 add("6 0 obj\n<< /Type /XObject /Subtype /Image /Width "+cv.width+
  " /Height "+cv.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 "+
  "/Filter /DCTDecode /Length "+bytes.length+" >>\nstream\n");
 add(bytes);add("\nendstream\nendobj\n");
 var xref=len;
 add("xref\n0 7\n0000000000 65535 f \n");
 for(var k=1;k<7;k++)add(String(offsets[k]).padStart(10,"0")+" 00000 n \n");
 add("trailer\n<< /Size 7 /Root 1 0 R /Info 3 0 R >>\nstartxref\n"+xref+"\n%%EOF");
 return new Blob(parts,{type:"application/pdf"});
}
function paperFileName(d){
 var n=((d.first_name||"")+"-"+(d.last_name||"")).replace(/[^A-Za-zÄÖÜäöüß0-9-]+/g,"-").replace(/^-+|-+$/g,"");
 return "Anmeldung-"+(d.gender==="maedchen"?"Maedchen":"Junge")+(n?"-"+n:"")+".pdf";
}
function submitPaperForm(btn){
 var d=paperFormData(),info=el("pfInfo");
 var missing=validatePaperForm(d,true);
 if(missing.length){
  info.textContent="⚠️ Bitte noch ausfüllen: "+missing.join(", ")+".";
  return;
 }
 var sig=el("pfSignature");
 var row=Object.assign({},d,{source:"online",status:"neu",
  signature:sig?sig.toDataURL("image/png"):""});
 btn.disabled=true;info.textContent="Anmeldung wird abgeschickt …";
 api("/rest/v1/paper_registrations",{method:"POST",body:row,prefer:"return=minimal"})
 .then(function(){
  info.textContent="✅ Danke! Die Anmeldung ist abgeschickt und liegt bei Leitung und Mitarbeitern. Bitte zusätzlich im Club vorbeikommen – die Clubkarte gibt es dort.";
  btn.disabled=false;
 }).catch(function(e){
  btn.disabled=false;
  info.textContent="⚠️ Abschicken geht gerade nicht ("+e.message+"). Bitte A4-Blatt herunterladen, ausdrucken, unterschreiben und im Club abgeben.";
 });
}
/* --- Ausgefüllte Anmeldungen (nur Leitung/Mitarbeiter) --- */
var _paperRegs=null,_paperRegsError="";
function loadPaperRegs(){
 return rest("paper_registrations","select=*&order=created_at.desc&limit=1000")
 .then(function(r){_paperRegs=Array.isArray(r)?r:[];_paperRegsError="";})
 .catch(function(e){_paperRegs=[];_paperRegsError=e.message;});
}
function paperRegSort(a,b){
 var fa=String(a.first_name||""),fb=String(b.first_name||"");
 var c=fa.localeCompare(fb,"de",{sensitivity:"base"});
 if(c)return c;
 return String(a.last_name||"").localeCompare(String(b.last_name||""),"de",{sensitivity:"base"});
}
function paperRegHtml(r){
 var name=esc((r.first_name||"")+" "+(r.last_name||"")).trim();
 var rows=[];
 function add(l,v){if(v)rows.push("<div><b>"+esc(l)+":</b> "+esc(v)+"</div>");}
 add("Geburtsdatum",r.birth_date?String(r.birth_date).split("-").reverse().join("."):"");
 add("Adresse",[r.street,[r.postal_code,r.city].filter(Boolean).join(" ")].filter(Boolean).join(", "));
 add("Schule / Kita",r.school);
 add("Handy Eltern",r.parent_phone);add("Handy Kind",r.child_phone);
 add("E-Mail",r.email);
 add("Vater",r.father_name);add("Mutter",r.mother_name);
 add("Nationalität",r.nationality);add("Religion",r.religion);
 add("Krankheiten / Allergien",r.illnesses);add("Medikamente",r.medication);
 add("Bemerkungen",r.notes);
 if(r.volunteer_interest)add("Ehrenamt","Interesse – bitte melden");
 if(r.donation_interest)add("Spende","freiwillig möglich");
 add("Foto-Veröffentlichung",r.photo_publication?"erlaubt":"nicht erlaubt");
 add("Unterschrift von",r.signer_name);
 var img="";
 if(r.scan_image&&/^data:image\//.test(r.scan_image))
  img='<div><b>📷 Eingescanntes Blatt:</b><br><img class="paper-scan-img" src="'+r.scan_image+'" alt="Eingescannte Anmeldung von '+name+'"></div>';
 else if(r.signature&&/^data:image\//.test(r.signature))
  img='<div><b>✍️ Unterschrift:</b><br><img class="paper-sig-img" src="'+r.signature+'" alt="Unterschrift"></div>';
 return '<details class="paper-reg"><summary><b>'+name+'</b> <span class="small">('+
  (r.source==="scan"?"📷 eingescannt":"📨 direkt abgeschickt")+" · "+esc(fmtDate(r.created_at))+')</span></summary>'+
  '<div class="paper-reg-body">'+rows.join("")+img+
  '<div class="row"><button type="button" class="secondary" data-paper-delete="'+esc(r.id)+'">🗑️ Anmeldung löschen</button></div>'+
  "</div></details>";
}
function renderPaperRegs(){
 var box=el("paperRegsList");if(!box)return;
 if(!isStaff()){setHtml(box,empty("Ausgefüllte Anmeldungen sehen nur Leitung und Mitarbeiter."));return;}
 if(_paperRegs===null){
  setHtml(box,empty("Anmeldungen werden geladen …"));
  loadPaperRegs().then(function(){if(currentViewId==="paperRegsView")renderPaperRegs();});
  return;
 }
 var info=el("paperRegsInfo");
 if(info)info.textContent=_paperRegsError?
  "⚠️ Anmeldungen konnten nicht geladen werden: "+_paperRegsError+" (SQL v84 muss in Supabase ausgeführt sein.)":
  _paperRegs.length+" Anmeldung(en) gesammelt – Jungen und Mädchen getrennt, alphabetisch nach Vorname Nachname.";
 var q=(el("paperRegsSearch")?el("paperRegsSearch").value:"").trim().toLowerCase();
 var rows=_paperRegs.filter(function(r){
  return !q||((r.first_name||"")+" "+(r.last_name||"")).toLowerCase().indexOf(q)>=0;});
 function group(gender,title,cls){
  var list=rows.filter(function(r){return r.gender===gender;}).sort(paperRegSort);
  return '<div class="paper-group '+cls+'"><h3>'+title+" ("+list.length+")</h3>"+
   (list.length?list.map(paperRegHtml).join(""):empty("Noch keine Anmeldungen."))+"</div>";
 }
 setHtml(box,group("junge","👦 Jungen","paper-group-boy")+group("maedchen","👧 Mädchen","paper-group-girl"));
}
function compressImageFile(file,maxW,quality){
 return new Promise(function(resolve,reject){
  var img=new Image(),url=URL.createObjectURL(file);
  img.onload=function(){
   var scale=Math.min(1,maxW/img.width);
   var cv=document.createElement("canvas");
   cv.width=Math.round(img.width*scale);cv.height=Math.round(img.height*scale);
   cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
   URL.revokeObjectURL(url);
   resolve(cv.toDataURL("image/jpeg",quality||0.82));
  };
  img.onerror=function(){URL.revokeObjectURL(url);reject(new Error("Bild konnte nicht gelesen werden."));};
  img.src=url;
 });
}
var _scanImageData="";
function saveScan(btn){
 var info=el("scanInfo");
 if(!isStaff()){info.textContent="Nur Leitung und Mitarbeiter können einscannen.";return;}
 var first=val("scanFirstName"),last=val("scanLastName");
 if(!first||!last){info.textContent="⚠️ Bitte Vorname und Familienname eintragen.";return;}
 if(!_scanImageData){info.textContent="⚠️ Bitte zuerst das ausgefüllte Blatt fotografieren / Bild auswählen.";return;}
 btn.disabled=true;info.textContent="Eingescannte Anmeldung wird gespeichert …";
 insert("paper_registrations",{gender:el("scanGender").value,first_name:first,last_name:last,
  source:"scan",status:"neu",scan_image:_scanImageData,rules_consent:true})
 .then(function(){
  info.textContent="✅ Gespeichert: "+first+" "+last+" steht jetzt in der sortierten Liste.";
  el("scanFirstName").value="";el("scanLastName").value="";
  el("scanFile").value="";_scanImageData="";
  if(el("scanPreview"))el("scanPreview").innerHTML="";
  btn.disabled=false;_paperRegs=null;renderPaperRegs();
 }).catch(function(e){
  btn.disabled=false;
  info.textContent="⚠️ Nicht gespeichert: "+e.message;
 });
}
document.addEventListener("click",function(ev){
 var b=ev.target&&ev.target.closest?ev.target.closest(
  "#pfDownloadBtn,#pfPrintBtn,#pfSubmitBtn,#pfSignatureClear,#scanSaveBtn,[data-paper-delete],[data-pf-gender]"):null;
 if(!b||b.disabled)return;
 if(b.dataset&&b.dataset.pfGender){if(el("pfGender"))el("pfGender").value=b.dataset.pfGender;updatePaperFormTitle();return;}
 if(b.id==="pfSignatureClear"){clearSignature();return;}
 if(b.id==="pfDownloadBtn"||b.id==="pfPrintBtn"){
  var d=paperFormData();
  var blob=makeA4Pdf(renderPaperCanvas(d));
  if(b.id==="pfDownloadBtn"){saveBlob(blob,paperFileName(d));
   if(el("pfInfo"))el("pfInfo").textContent="⬇️ A4-Blatt heruntergeladen. Ausdrucken, unterschreiben und im Club abgeben – oder hier direkt abschicken.";}
  else{
   var url=URL.createObjectURL(blob);
   var w=window.open(url,"_blank");
   if(!w)saveBlob(blob,paperFileName(d));
   if(el("pfInfo"))el("pfInfo").textContent="🖨️ A4-Blatt geöffnet: Drucker wählen, DIN A4, 100 % tatsächliche Größe. Danach unterschreiben und im Club abgeben.";
  }
  return;
 }
 if(b.id==="pfSubmitBtn"){submitPaperForm(b);return;}
 if(b.id==="scanSaveBtn"){saveScan(b);return;}
 if(b.dataset&&b.dataset.paperDelete){
  if(!isStaff())return;
  if(!window.confirm("Diese Anmeldung wirklich löschen?"))return;
  b.disabled=true;
  removeRow("paper_registrations",b.dataset.paperDelete)
  .then(function(){_paperRegs=null;renderPaperRegs();})
  .catch(function(e){b.disabled=false;
   if(el("paperRegsInfo"))el("paperRegsInfo").textContent="⚠️ Nicht gelöscht: "+e.message;});
 }
});
document.addEventListener("change",function(ev){
 if(ev.target&&ev.target.id==="pfGender")updatePaperFormTitle();
 if(ev.target&&ev.target.id==="scanFile"&&ev.target.files&&ev.target.files[0]){
  compressImageFile(ev.target.files[0],1400,0.82).then(function(dataUrl){
   _scanImageData=dataUrl;
   if(el("scanPreview"))el("scanPreview").innerHTML=
    '<img class="paper-scan-img" src="'+dataUrl+'" alt="Vorschau eingescanntes Blatt">';
   if(el("scanInfo"))el("scanInfo").textContent="📷 Blatt bereit – Name prüfen und speichern.";
  }).catch(function(e){
   if(el("scanInfo"))el("scanInfo").textContent="⚠️ "+e.message;});
 }
});
document.addEventListener("input",function(ev){
 if(ev.target&&ev.target.id==="paperRegsSearch")renderPaperRegs();
});
