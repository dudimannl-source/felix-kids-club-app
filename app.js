(function(){
"use strict";
var KEY="felixKidsClubAppV3";
function today(){return new Date().toISOString().slice(0,10);}
function dateOffset(days){var d=new Date();d.setDate(d.getDate()-days);return d.toISOString().slice(0,10);}
function demoMembers(){
 var names=["Mia","Ben","Lena","Paul","Emma","Finn","Hanna","Jonas","Lea","Noah","Mila","Elias","Sophia","Liam","Marie","Luca","Ella","Felix","Lina","Max","Nora","Tim","Ida","Oskar","Frieda","Anton","Clara","Emil","Greta","Hugo","Alma","Leo","Rosa","Theo","Maja","Karl","Lotte","Otto","Paula","Bruno","Wilma","Fritz","Selma","Georg","Marta","Ludwig","Klara","August","Hedwig","Ernst","Minna","Walter","Agnes","Rudolf","Bertha","Heinrich","Luise","Wilhelm","Johanna","Friedrich"];
 return names.map(function(n,i){
  var age=5+(i%14);
  return {id:"demo-"+(i+1),code:"FELIX-"+String(i+1).padStart(3,"0"),name:n+" (Demo)",age:age,parent:"Elternteil von "+n+" (Demo)",own:i===0,ownKind:i===6,betreuer:(i===1||i===2),photo:i%3!==0,stamps:i===0?12:(i*7)%31,gifts:0,present:false,lastStampDate:"",presentDate:"",
   birthdayMonth:(i%12)+1,birthdayDay:(i%28)+1,interests:["Basteln","Sport","Lesen","Musik","Spiele","Natur"][i%6]+", "+["Fußball","Malen","Tiere","Autos","Tanzen","Bauen"][(i+2)%6],sweetAllowed:i%4!==0,pickup:"Abholberechtigt: Elternteil von "+n+" (Demo)",emergency:"Notfallkontakt im Club hinterlegt (Demo, keine Nummer)",allergy:i%9===0?"Demo-Hinweis: Allergie/Medikament im Club prüfen":"Keine Angabe (Demo)"};
 });
}
function seedAttendance(members){
 var log=[];
 for(var d=0;d<35;d++){
  var count=d===0?0:8+((d*5)%18);
  for(var i=0;i<count;i++)log.push({childId:members[(i+d)%members.length].id,date:dateOffset(d),source:"Demo"});
 }
 return log;
}
var membersSeed=demoMembers();
var seed={
 role:"eltern",points:0,rsvp:{},waitlist:{},members:membersSeed,attendanceLog:seedAttendance(membersSeed),giftLog:[],giftRequests:[],
 accounts:[],sessionUserId:"",sessionExpires:0,
 holidayRegs:[{id:1,child:"Mia (Demo)",offer:"Ferien Bastelwoche",note:"Demo-Anmeldung",status:"angemeldet"}],
 duty:[{id:1,when:"Mittwoch 15–18 Uhr",who:"Dustin – Offene Tür",done:false},{id:2,when:"Donnerstag 15–18 Uhr",who:"Team – Offene Tür",done:false},{id:3,when:"Freitag 16–18 Uhr",who:"Team – Mädchen-Tag",done:false}],
 shopping:[{id:1,text:"Tonpapier",qty:"2 Packungen",done:false},{id:2,text:"Kleber",qty:"10 Stück",done:true}],
 lost:[{id:1,text:"Blaue Mütze (Demo)",where:"Garderobe",status:"gefunden"},{id:2,text:"Trinkflasche (Demo)",where:"Küche",status:"abgeholt"}],
 media:[{id:1,title:"Bastelaktion (Demo)",kind:"Foto",status:"approved",permission:true},{id:2,title:"Ausflug (Demo, wartet)",kind:"Video",status:"pending",permission:true}],
 messages:[{id:1,role:"mitarbeiter",channel:"Alle",text:"Willkommen im Felix Kids Club! Offene Tür Mi & Do 15–18 Uhr.",status:"approved"},{id:2,role:"eltern",channel:"Eltern",text:"Danke für die Infos zum Lichterfest.",status:"approved"}],
 polls:[{id:1,q:"Was machen wir beim nächsten Ausflug?",options:["Spielplatz","Basteln","Sport"],votes:[2,1,0],voted:false}],
 tasks:[{id:1,text:"Raum vorbereiten",done:false,category:"Organisation",assignedTo:"Micha"},{id:2,text:"Anwesenheit und Termine organisieren",done:false,category:"Termine",assignedTo:"Micha"},{id:3,text:"Geschenke bei 30 Stempeln prüfen",done:false,category:"Geschenk",assignedTo:"Felix"}],
 tutorBookings:[{id:1,child:"Mia (Demo)",subject:"Mathe",when:"Mittwoch 16:00 Uhr",note:"Demo",status:"angefragt",createdBy:"Eltern",date:today(),assignedTo:"Monika"}],
 creativeOffers:[{id:1,title:"Basteln mit Tonpapier",when:"Donnerstag 15:30 Uhr",capacity:12,regs:[{name:"Mia (Demo)",status:"angemeldet"}]},{id:2,title:"Malen & Zeichnen",when:"Freitag 16:30 Uhr",capacity:2,regs:[{name:"Ben (Demo)",status:"angemeldet"},{name:"Lena (Demo)",status:"angemeldet"}]}],
 cookingPlans:[{id:1,title:"Gemüsepfanne (Demo)",when:"Mittwoch 16:00 Uhr",ingredients:"Gemüse, Reis, Öl",date:today()},{id:2,title:"Kuchen backen (Demo)",when:"Donnerstag 16:00 Uhr",ingredients:"Mehl (Gluten), Milch, Ei",date:today()}],
 lendingItems:[{id:1,name:"Fußball",status:"verfügbar",borrower:"",due:""},{id:2,name:"Brettspiel",status:"ausgeliehen",borrower:"Ben (Demo)",due:"heute 18:00 Uhr"},{id:3,name:"Tischtennis-Schläger",status:"verfügbar",borrower:"",due:""},{id:4,name:"Kamera (Gerät)",status:"verfügbar",borrower:"",due:""}],
 donations:[{id:1,name:"Anonym",kind:"Sachspende",goal:"Material",what:"Bastelmaterial (Demo)",amount:0,date:today(),usage:"Für Kreativangebote"},{id:2,name:"Familie Demo",kind:"Geldspende (freiwillig)",goal:"Essen",what:"Freiwilliger Beitrag (Demo)",amount:20,date:today(),usage:"Für Essen im Club"}],
 emergencyAlerts:[],weatherHint:"Bitte vor Ausflügen Wetter prüfen: passende Kleidung, Wasser und Sonnenschutz/Regenjacke mitbringen.",tripChecks:{},
 wishes:[{id:1,text:"Mehr Fußball spielen (Demo)",status:"approved",by:"Kind"},{id:2,text:"Neues Bastelmaterial (Demo)",status:"pending",by:"Kind"}],
 consultationDays:[{id:1,title:"Sprechtag im Felix (Demo)",when:"15.01.2027, 15:00–18:00 Uhr",mode:"termin",slots:["15:00","15:20","15:40","16:00"],note:"Ansprechpartner: Felix und Sybila",bookings:[{slot:"15:00",name:"Eltern Demo",role:"eltern"}],openInterests:[]},{id:2,title:"Sprechtag – offene Tür (Demo)",when:"22.01.2027, 15:00–18:00 Uhr",mode:"offen",slots:[],note:"Ohne Termin kommen und sprechen.",bookings:[],openInterests:["Familie Demo"]}],

 friendPosts:[{id:1,text:"Heute haben wir zusammen gebastelt! (Demo)",by:"Kind",status:"approved",date:today()},{id:2,text:"Wer spielt morgen Kicker? (Demo, wartet)",by:"Kind",status:"pending",date:today()}],
 tournaments:[{id:1,type:"Tischtennis",when:"Mittwoch 16:30 Uhr",players:["Mia (Demo)","Ben (Demo)"],result:""},{id:2,type:"Kicker",when:"Donnerstag 16:30 Uhr",players:["Lena (Demo)"],result:""},{id:3,type:"Fußball",when:"Freitag 16:30 Uhr",players:[],result:""}],
 musicOffers:[{id:1,title:"Musik machen",when:"Mittwoch 16:00 Uhr",regs:[]},{id:2,title:"Tanzen",when:"Freitag 16:30 Uhr (Mädchen-Tag)",regs:[]}],
 movementDone:{},languageIndex:0,mathTask:null,rightsIndex:0,feedback:[],
 volunteerRequests:[{id:1,name:"Demo Ehrenamt",task:"Kreativ",times:"Donnerstag 15–18 Uhr",note:"Demo-Anfrage",status:"prüfen",date:today()}],
 internRequests:[],schoolRequests:[{id:1,name:"Demo Schule",topic:"Besuch im Club",status:"angefragt"}],sponsorRequests:[],
 helpBadges:[{id:1,child:"Mia (Demo)",badge:"🤝 Helfer",by:"Mitarbeiter",date:today()}],
 cleaningTasks:[{id:1,text:"Spielraum aufräumen",done:false},{id:2,text:"Küche wischen",done:false},{id:3,text:"Garderobe ordnen",done:true}],
 repairs:[{id:1,text:"Kicker-Griff prüfen (Demo)",status:"offen",date:today()}],firstAidChecks:{},
 festivals:[{id:1,title:"Lichterfest – Lichter der Vielfalt",when:"29.12.2026"},{id:2,title:"Neustart Offene Tür",when:"06.01.2027"},{id:3,title:"Sommerfest (Planung)",when:"Sommer 2027"}],
 careInfo:{},
 loginMethod:"email",loginValue:"",push:false,supabaseUrl:"",supabaseKey:"",selectedChild:"demo-1",language:"de",dark:false,large:false
};
var TEAM=[
 {name:"Felix",role:"Leitung",area:"Leitung & Geschenke",tasks:"Gesamtleitung, Entscheidungen und Geschenk bei 30 Stempeln aussuchen",permissions:"Admin/Leitung: alle Bereiche, Freigaben und Monatsbericht",badge:"purple"},
 {name:"Sybila",role:"2. Leitung",area:"Leitung",tasks:"Vertretung der Leitung, Entscheidungen und Freigaben",permissions:"Admin/Leitung: alle Bereiche, Freigaben und Monatsbericht",badge:"pink"},
 {name:"Dustin",role:"Co-Leitung",area:"Leitung & App",tasks:"Co-Leitung, App einrichten und Team unterstützen",permissions:"Admin/Leitung: alle Bereiche, Freigaben und Monatsbericht",badge:"blue"},
 {name:"Monika",role:"Mitarbeiterin Nachhilfe",area:"Nachhilfe",tasks:"Hausaufgabenhilfe und Nachhilfe-Anfragen bearbeiten",permissions:"Mitarbeiterin: Nachhilfe-Bereich zuständig, Termine bestätigen oder ablehnen",badge:"green"},
 {name:"Micha",role:"Organisation",area:"Organisation",tasks:"Alles rund um Organisation, Termine und Aufgaben koordinieren",permissions:"Mitarbeiter: Organisation, Termine und Aufgaben zuständig",badge:"orange"}
];
function teamMember(name){return TEAM.filter(function(x){return x.name===name;})[0]||null;}
function defaultAssignee(category){return {Nachhilfe:"Monika",Organisation:"Micha",Termine:"Micha",Geschenk:"Felix",Leitung:"Felix"}[category]||"Micha";}
var events=[
 {id:"lichterfest",title:"Lichterfest – Lichter der Vielfalt",when:"29.12.2026, 15:00–18:00",desc:"Winterfest der Freundschaft im Felix Kids Club.",capacity:80,taken:35},
 {id:"ausflug",title:"Ausflug (Demo)",when:"Samstag, 10:00–14:00",desc:"Demo-Ausflug mit begrenzten Plätzen und Warteliste.",capacity:20,taken:20},
 {id:"neustart",title:"Neustart Offene Tür",when:"06.01.2027, 15:00–18:00",desc:"Nach den Ferien geht es wieder los.",capacity:60,taken:12},
 {id:"offene-tuer",title:"Offene Tür",when:"Mittwoch & Donnerstag, 15:00–18:00",desc:"Spielen, basteln, Freunde treffen.",capacity:60,taken:25},
 {id:"maedchen-tag",title:"Mädchen-Tag",when:"Freitag, 16:00–18:00",desc:"Zeit nur für Mädchen.",capacity:40,taken:18}
];
var documents=[
 {id:"anmeldung",title:"Anmeldung Felix Kids Club",desc:"Vorlage für neue Kinder und Eltern.",text:"Felix Kids Club – Anmeldung\n\nName des Kindes:\nGeburtsdatum:\nElternteil:\nTelefon:\nAbholberechtigte Personen:\nNotfallkontakt:\nAllergien/Medikamente:\nFotoerlaubnis: Ja / Nein\nUnterschrift:"},
 {id:"foto",title:"Fotoerlaubnis",desc:"Einwilligung für Fotos/Videos.",text:"Felix Kids Club – Fotoerlaubnis\n\nIch erlaube Fotos/Videos meines Kindes in der geschlossenen Club-App.\nName des Kindes:\nElternteil:\nDatum/Unterschrift:"},
 {id:"regeln",title:"Club-Regeln",desc:"Regeln für Kinder, Eltern und Mitarbeiter.",text:"Felix Kids Club – Regeln\n\n- Freundlich miteinander umgehen\n- Anmeldung zuerst persönlich im Club\n- Kinderkonto ab 11, jüngere über Eltern\n- Keine privaten Kinderchats\n- Fotos nur mit Erlaubnis"}
];
var i18n={
 de:{subtitle:"Eltern · Kinder ab 11 · Mitarbeiter",role:"Demo-Rolle",search:"Suche",searchPh:"Global suchen: Kind, Termin, Aufgabe, Dokument…",switchRole:"Demo-Rolle wechseln",demoNote:"Nur Test auf diesem Gerät. Keine echten Kinderdaten. Eigenes Kinderkonto ab 11 Jahren, jüngere Kinder nur über Eltern. Eltern sehen nur ihr eigenes Kind.",parents:"Eltern",child11:"Kind ab 11",staff:"Mitarbeiter",badges:"Abzeichen",spondGoal:"Ziel: Spond ersetzen, wenn diese App im Alltag besser ist.",visitorStats:"Besucher-Statistik",quizQ:"Wann ist Offene Tür?",check:"Antwort prüfen",events:"Termine",holiday:"Ferienprogramm-Anmeldung",members:"Mitglieder & Anwesenheit",membersShort:"Mitglieder",birthdays:"Geburtstagskalender",chat:"Gruppen-Chat",send:"Senden",clubcard:"Clubkarte",media:"Fotos & Videos",polls:"Umfragen",tasks:"Aufgaben für Mitarbeiter",home:"Start",more:"Mehr",settings:"Einstellungen"},
 en:{subtitle:"Parents · Children 11+ · Staff",role:"Demo role",search:"Search",searchPh:"Global search: child, event, task, document…",switchRole:"Switch demo role",demoNote:"Test only on this device. No real child data. Own child account from age 11, younger children via parents only. Parents see only their own child.",parents:"Parents",child11:"Child 11+",staff:"Staff",badges:"Badges",spondGoal:"Goal: replace Spond if this app works better day to day.",visitorStats:"Visitor statistics",quizQ:"When is Open Door?",check:"Check answer",events:"Events",holiday:"Holiday programme registration",members:"Members & attendance",membersShort:"Members",birthdays:"Birthday calendar",chat:"Group chat",send:"Send",clubcard:"Club card",media:"Photos & videos",polls:"Polls",tasks:"Staff tasks",home:"Home",more:"More",settings:"Settings"},
 tr:{subtitle:"Ebeveynler · 11+ Çocuklar · Çalışanlar",role:"Demo rolü",search:"Ara",searchPh:"Genel arama: çocuk, etkinlik, görev, belge…",switchRole:"Demo rolünü değiştir",demoNote:"Sadece bu cihazda test. Gerçek çocuk verisi yok. 11 yaşından itibaren kendi hesabı, küçükler sadece ebeveyn üzerinden. Ebeveynler sadece kendi çocuğunu görür.",parents:"Ebeveynler",child11:"11+ Çocuk",staff:"Çalışanlar",badges:"Rozetler",spondGoal:"Hedef: Bu uygulama günlük hayatta daha iyiyse Spond'un yerini almak.",visitorStats:"Ziyaretçi istatistiği",quizQ:"Açık Kapı ne zaman?",check:"Cevabı kontrol et",events:"Etkinlikler",holiday:"Tatil programı kaydı",members:"Üyeler ve katılım",membersShort:"Üyeler",birthdays:"Doğum günü takvimi",chat:"Grup sohbeti",send:"Gönder",clubcard:"Kulüp kartı",media:"Fotoğraf ve videolar",polls:"Anketler",tasks:"Çalışan görevleri",home:"Ana sayfa",more:"Daha fazla",settings:"Ayarlar"},
 ar:{subtitle:"الأهل · الأطفال من 11 سنة · الموظفون",role:"دور تجريبي",search:"بحث",searchPh:"بحث شامل: طفل، موعد، مهمة، مستند…",switchRole:"تغيير الدور التجريبي",demoNote:"اختبار على هذا الجهاز فقط. لا بيانات حقيقية للأطفال. حساب خاص من عمر 11، والأصغر عبر الأهل فقط. الأهل يرون طفلهم فقط.",parents:"الأهل",child11:"طفل 11+",staff:"الموظفون",badges:"الشارات",spondGoal:"الهدف: استبدال Spond إذا كان هذا التطبيق أفضل في اليومي.",visitorStats:"إحصائيات الزوار",quizQ:"متى الباب المفتوح؟",check:"تحقق من الإجابة",events:"المواعيد",holiday:"تسجيل برنامج العطلة",members:"الأعضاء والحضور",membersShort:"الأعضاء",birthdays:"تقويم أعياد الميلاد",chat:"محادثة جماعية",send:"إرسال",clubcard:"بطاقة النادي",media:"صور وفيديو",polls:"استطلاعات",tasks:"مهام الموظفين",home:"الرئيسية",more:"المزيد",settings:"الإعدادات"}
};
function clone(x){return JSON.parse(JSON.stringify(x));}
function load(){try{var raw=localStorage.getItem(KEY);if(!raw)return clone(seed);var s=JSON.parse(raw);for(var k in seed){if(!(k in s))s[k]=clone(seed[k]);}return s;}catch(e){return clone(seed);}}
var state=load();
if(!state.giftRequests)state.giftRequests=[];
state.members.forEach(function(m,i){if(m.betreuer===undefined)m.betreuer=(i===1||i===2);if(!m.interests)m.interests=["Basteln","Sport","Lesen","Musik","Spiele","Natur"][i%6];if(m.sweetAllowed===undefined)m.sweetAllowed=false;});
["tutorBookings","creativeOffers","cookingPlans","lendingItems","donations","emergencyAlerts","wishes","consultationDays","friendPosts","tournaments","musicOffers","feedback","volunteerRequests","internRequests","schoolRequests","sponsorRequests","helpBadges","cleaningTasks","repairs","festivals"].forEach(function(k){if(!Array.isArray(state[k]))state[k]=clone(seed[k]||[]);});
if(!state.weatherHint)state.weatherHint=seed.weatherHint;if(!state.tripChecks)state.tripChecks={};if(!state.movementDone)state.movementDone={};if(!state.firstAidChecks)state.firstAidChecks={};if(!state.careInfo)state.careInfo={};if(state.languageIndex===undefined)state.languageIndex=0;if(state.rightsIndex===undefined)state.rightsIndex=0;state.donations.forEach(function(d){if(!d.goal)d.goal="Sonstiges";if(!d.kind)d.kind=Number(d.amount)?"Geldspende (freiwillig)":"Sachspende";if(!d.usage)d.usage="Verwendung: "+d.goal;});
if(!state.members.some(function(m){return m.ownKind&&m.age>=11;})){var ok=state.members.filter(function(m){return m.age>=11;})[0];if(ok)ok.ownKind=true;}
state.tasks.forEach(function(t){if(!t.category)t.category=t.giftRequestId?"Geschenk":(/nachhilfe/i.test(t.text||"")?"Nachhilfe":(/termin/i.test(t.text||"")?"Termine":"Organisation"));if(!t.assignedTo)t.assignedTo=defaultAssignee(t.category);});
state.tutorBookings.forEach(function(b){if(!b.assignedTo)b.assignedTo="Monika";});
ensureAllGiftRequests();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function el(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
var ROLE_INFO={
 kind:{name:"Kind ab 11",greet:"Hallo! 🌈 Schön, dass du da bist!",intro:"Hier ist alles einfach und bunt: deine Clubkarte, Punkte, Spiele, Geschichten und Termine. Schreiben geht nur im Gruppen-Chat – ein Mitarbeiter schaut vorher drüber.",subtitle:"🧒 Deine Felix-App: Spielen, Sammeln, Freunde",views:["home","eventsView","chatView","cardView","mediaView","discoverView","settingsView"],tiles:[["cardView","⭐","Meine Clubkarte"],["discoverView","🎮","Spiele & Geschichten"],["eventsView","📅","Termine"],["chatView","💬","Chat (mit Aufsicht)"],["mediaView","📷","Fotos"],["discoverView","🏆","Turniere"]]},
 eltern:{name:"Eltern",greet:"Willkommen im Elternbereich",intro:"Ruhig und übersichtlich: Sie sehen nur Ihr eigenes Kind, Termine, Anmeldungen, Sprechtag und Nachrichten. Alles ist kostenlos, Spenden sind freiwillig.",subtitle:"👨‍👩‍👧 Elternbereich: Ihr Kind, Termine, Anmeldung",views:["home","teamView","eventsView","membersView","chatView","cardView","mediaView","clubView","discoverView","settingsView"],tiles:[["membersView","🧒","Mein Kind"],["eventsView","📅","Termine & Anmeldung"],["clubView","🗣️","Sprechtag & Nachhilfe"],["chatView","💬","Nachrichten"],["cardView","⭐","Clubkarte"],["clubView","💝","Spenden (freiwillig)"]]},
 betreuer:{name:"Betreuer / Wohngruppe",greet:"Willkommen im Betreuerbereich",intro:"Professionell und geschützt: Sie sehen nur die Ihnen zugeordneten Kinder, Abhol- und Betreuungsinfos, Termine und Sprechtag. Keine fremden Kinder.",subtitle:"🏠 Betreuerbereich: zugeordnete Kinder & Abholung",views:["home","teamView","eventsView","membersView","chatView","cardView","clubView","settingsView"],tiles:[["membersView","🏠","Meine Kinder & Abholung"],["eventsView","📅","Termine"],["clubView","🗣️","Sprechtag"],["chatView","💬","Kontakt zum Team"],["teamView","🧑‍🤝‍🧑","Team & Ansprechpartner"],["cardView","⭐","Clubkarte"]]},
 mitarbeiter:{name:"Mitarbeiter",greet:"Arbeitsbereich Mitarbeiter",intro:"Anwesenheit per QR, Aufgaben, Chat-Moderation und Angebote – alles für den Club-Alltag an einem Ort.",subtitle:"🧑‍🏫 Arbeitsbereich: Anwesenheit, Aufgaben, Angebote",views:["home","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],tiles:[["qrView","📷","QR-Anwesenheit"],["membersView","👥","Anwesenheit"],["moreView","✅","Aufgaben"],["chatView","🛡️","Chat-Moderation"],["clubView","🎨","Angebote"],["mediaView","📷","Medien prüfen"]]},
 monika:{name:"Monika · Nachhilfe",greet:"Hallo Monika! 📚 Dein Nachhilfe-Bereich",intro:"Nachhilfe-Anfragen stehen vorne: bestätigen, ablehnen und Termine im Blick. Dazu Anwesenheit, Aufgaben und Angebote.",subtitle:"📚 Monika: Nachhilfe & Hausaufgabenhilfe",views:["home","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],tiles:[["clubView","📚","Nachhilfe-Anfragen"],["membersView","👥","Kinder & Anwesenheit"],["qrView","📷","QR-Check-in"],["moreView","✅","Meine Aufgaben"],["chatView","💬","Chat & Moderation"],["eventsView","📅","Termine"]]},
 micha:{name:"Micha · Organisation",greet:"Hallo Micha! 📌 Dein Organisations-Bereich",intro:"Organisation steht vorne: Termine, Aufgaben, Dienstplan und Material. Dazu Anwesenheit und Angebote.",subtitle:"📌 Micha: Organisation, Termine & Aufgaben",views:["home","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],tiles:[["moreView","✅","Aufgaben & Dienstplan"],["eventsView","📅","Termine organisieren"],["membersView","👥","Anwesenheit"],["qrView","📷","QR-Check-in"],["clubView","🗣️","Sprechtag & Angebote"],["chatView","💬","Chat & Moderation"]]},
 admin:{name:"Leitung (Felix/Sybila/Dustin)",greet:"Leitungs-Dashboard 🛡️",intro:"Felix (Leitung), Sybila (2. Leitung) und Dustin (Co-Leitung): Freigaben, Geschenke bei 30 Stempeln, Monatsbericht, Spenden und Team.",subtitle:"🛡️ Leitung: Freigaben, Geschenke, Berichte, Team",views:["home","teamView","eventsView","membersView","qrView","chatView","cardView","mediaView","moreView","clubView","discoverView","settingsView"],tiles:[["home","🛡️","Freigaben prüfen"],["cardView","🎁","Geschenke aussuchen"],["clubView","📊","Monatsbericht & Spenden"],["teamView","🧑‍🤝‍🧑","Team"],["membersView","👥","Alle Kinder"],["chatView","🛡️","Moderation"]]},
 ehrenamt:{name:"Ehrenamtlich",greet:"Willkommen im Ehrenamt 🙋",intro:"Nach Freigabe durch die Leitung sehen Sie Ihre Aufgaben und den Dienstplan. Vorher: Interesse melden und Kennenlernen.",subtitle:"🙋 Ehrenamt: Aufgaben & Dienstplan nach Freigabe",views:["home","teamView","eventsView","chatView","moreView","discoverView","settingsView"],tiles:[["moreView","✅","Meine Aufgaben"],["moreView","🧑‍🏫","Dienstplan"],["eventsView","📅","Termine"],["discoverView","🙋","Ehrenamt & Interesse"],["chatView","💬","Team-Chat"],["teamView","🧑‍🤝‍🧑","Team"]]},
 praktikant:{name:"Praktikant",greet:"Willkommen im Praktikum 🎓",intro:"Nach Freigabe durch die Leitung: Aufgaben, Dienstplan und Angebote kennenlernen. Ansprechpartner: Felix, Sybila und Dustin.",subtitle:"🎓 Praktikum: Aufgaben & Dienstplan nach Freigabe",views:["home","teamView","eventsView","chatView","moreView","discoverView","settingsView"],tiles:[["moreView","✅","Meine Aufgaben"],["moreView","🧑‍🏫","Dienstplan"],["eventsView","📅","Termine"],["discoverView","🎓","Praktikanten-Bereich"],["chatView","💬","Team-Chat"],["teamView","🧑‍🤝‍🧑","Team"]]}
};
function roleInfo(){return ROLE_INFO[state.role]||ROLE_INFO.eltern;}
function roleName(r){return (ROLE_INFO[r]||{}).name||r;}
function isStaff(){return ["mitarbeiter","monika","micha","admin"].indexOf(state.role)>=0;}
function isLeadership(){return state.role==="admin";}
function actorName(){var u=currentUser();if(u)return u.name;return {admin:"Felix (Leitung)",monika:"Monika",micha:"Micha",betreuer:"Betreuer (Demo)",ehrenamt:"Ehrenamt (Demo)",praktikant:"Praktikant (Demo)"}[state.role]||roleName(state.role);}
function canView(id){return roleInfo().views.indexOf(id)>=0;}
function renderRoleHome(){
 var info=roleInfo();
 document.body.className=document.body.className.replace(/\brole-\w+\b/g,"").trim();
 document.body.classList.add("role-"+state.role);
 if(el("roleSubtitle"))el("roleSubtitle").textContent=info.subtitle;
 if(el("roleGreeting"))el("roleGreeting").textContent=info.greet;
 if(el("roleIntro"))el("roleIntro").textContent=info.intro;
 if(el("roleTiles"))el("roleTiles").innerHTML=info.tiles.map(function(t){return '<button type="button" class="tile" data-goto="'+t[0]+'"><span class="tile-icon">'+t[1]+'</span>'+esc(t[2])+'</button>';}).join("");
 document.querySelectorAll("nav button").forEach(function(b){var v=b.getAttribute("data-view");b.hidden=!canView(v);});
 var active=document.querySelector("section.active");
 if(active&&!canView(active.id))show("home");
 var acc=el("accountList");if(acc)acc.style.display=isStaff()?"":"none";
 var vs=el("visitorStats");if(vs&&vs.closest(".card"))vs.closest(".card").style.display=isStaff()?"":"none";
 var reg=el("regRole"),infoEl=el("regRoleInfo");
 if(reg&&infoEl){var ri=ROLE_INFO[reg.value];infoEl.innerHTML=ri?("<b>"+esc(ri.name)+":</b> "+esc(ri.intro)+"<br><span class='small'>Nach Registrierung prüft die Leitung (Felix/Sybila/Dustin) und gibt das Konto frei. Erst dann gilt diese Ansicht.</span>"):"";}
}
function giftStatusLabel(s){return {offen:"offen – Felix sucht aus",ausgesucht:"ausgesucht – bereit zur Übergabe",uebergeben:"übergeben"}[s]||s;}
function openGiftRequest(childId){return (state.giftRequests||[]).filter(function(g){return g.childId===childId&&g.status!=="uebergeben";})[0]||null;}
function ensureGiftRequest(m){
 if(!m||m.stamps<30)return null;
 if(!state.giftRequests)state.giftRequests=[];
 var g=openGiftRequest(m.id);
 if(!g){
  g={id:"gift-"+Date.now()+"-"+m.id,childId:m.id,child:m.name,code:m.code,age:m.age,interests:m.interests||"",status:"offen",category:"",gift:"",note:"",sweetAllowed:!!m.sweetAllowed,createdAt:today(),chosenBy:"",chosenAt:"",handedBy:"",handedAt:""};
  state.giftRequests.push(g);
 }
 var taskText="🎁 Geschenk für "+m.name+" aussuchen (Felix)";
 if(!state.tasks.some(function(t){return t.giftRequestId===g.id&&!t.done;}))state.tasks.push({id:Date.now()+Math.random(),text:taskText,done:false,category:"Geschenk",assignedTo:"Felix",giftRequestId:g.id});
 return g;
}
function ensureAllGiftRequests(){state.members.forEach(function(m){if(m.stamps>=30)ensureGiftRequest(m);});}
function currentUser(){if(!state.sessionUserId||state.sessionExpires<Date.now())return null;return state.accounts.filter(function(a){return a.id===state.sessionUserId&&a.status==="approved";})[0]||null;}
function visibleMembers(){if(isStaff())return state.members;if(state.role==="eltern")return state.members.filter(function(m){return m.own;});if(state.role==="betreuer")return state.members.filter(function(m){return m.betreuer;});if(state.role==="kind")return state.members.filter(function(m){return m.ownKind&&m.age>=11;});return [];};
function selectedMember(){var list=visibleMembers();var m=list.filter(function(x){return x.id===state.selectedChild;})[0]||list[0]||(isStaff()?state.members[0]:null);if(m)state.selectedChild=m.id;return m;}
function badges(m){var b=[];if(state.points>=10)b.push("⭐ Starter");if(state.points>=30)b.push("🏆 Quiz-Profi");if(m&&m.stamps>=15)b.push("🎨 Club-Fan");if(m&&m.gifts>0)b.push("🎁 Geschenk erhalten");return b.length?b:["Noch keine Abzeichen"];}
function show(id){if(!canView(id))id="home";document.querySelectorAll("section").forEach(function(s){s.classList.toggle("active",s.id===id);});document.querySelectorAll("nav button").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-view")===id);});window.scrollTo(0,0);}
function giveStamp(m){if(!m||m.lastStampDate===today()||m.stamps>=30)return false;m.stamps++;m.lastStampDate=today();state.points+=2;if(m.stamps>=30)ensureGiftRequest(m);return true;}
function checkIn(m,source){
 if(!m)return "Kind nicht gefunden.";
 var already=m.present&&m.presentDate===today();
 m.present=true;m.presentDate=today();
 if(!state.attendanceLog.some(function(a){return a.childId===m.id&&a.date===today();}))state.attendanceLog.push({childId:m.id,date:today(),source:source||"App"});
 var stamped=giveStamp(m);
 return m.name+": Check-in ok. "+(already?"Heute schon anwesend. ":"")+(stamped?"1 Stempel gegeben ("+m.stamps+"/30)."+(m.stamps>=30?" Felix bekommt die Aufgabe: Geschenk aussuchen.":""):"Kein neuer Stempel heute oder 30 schon erreicht – Geschenk wird vorbereitet.");
}
function download(name,content,type){var blob=new Blob([content],{type:type||"text/plain;charset=utf-8"});var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);}
function applySettings(){
 document.body.classList.toggle("dark",!!state.dark);document.body.classList.toggle("large",!!state.large);
 document.documentElement.lang=state.language||"de";document.documentElement.dir=state.language==="ar"?"rtl":"ltr";
 var dict=i18n[state.language]||i18n.de;
 document.querySelectorAll("[data-i18n]").forEach(function(n){var k=n.getAttribute("data-i18n");if(dict[k])n.textContent=dict[k];});
 document.querySelectorAll("[data-i18n-ph]").forEach(function(n){var k=n.getAttribute("data-i18n-ph");if(dict[k])n.placeholder=dict[k];});
}
function passwordScore(p){
 var s=0;if(p.length>=8)s++;if(p.length>=12)s++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))s++;if(/\d/.test(p))s++;if(/[^A-Za-z0-9]/.test(p))s++;
 return {score:s,label:["sehr schwach","schwach","okay","gut","stark","sehr stark"][s]};
}
function randomSalt(){var a=new Uint8Array(16);if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);else for(var i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);return Array.from(a).map(function(x){return x.toString(16).padStart(2,"0");}).join("");}
async function hashPassword(password,salt){
 var text=salt+":"+password;
 if(window.crypto&&crypto.subtle&&window.TextEncoder){
  var buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(function(x){return x.toString(16).padStart(2,"0");}).join("");
 }
 var h=0;for(var i=0;i<text.length;i++){h=((h<<5)-h+text.charCodeAt(i))|0;}return "fallback-"+Math.abs(h);
}
function renderAuth(){
 var u=currentUser();
 el("sessionInfo").innerHTML=u?("✅ Eingeloggt als <b>"+esc(u.name)+"</b> ("+esc(roleName(u.role))+") · Sitzung bis "+new Date(state.sessionExpires).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})+" Uhr"):"Nicht eingeloggt. Demo-Rolle unten kann zum Testen gewechselt werden.";
 el("logoutBtn").disabled=!u;
 var pending=state.accounts.filter(function(a){return a.status==="pending";});
 el("accountList").innerHTML=(state.accounts.length?state.accounts.map(function(a){
  return '<div class="event"><b>'+esc(a.name)+'</b> <span class="badge blue">'+esc(roleName(a.role))+'</span> '+(a.status==="approved"?'<span class="badge green">freigegeben</span>':a.status==="pending"?'<span class="badge orange">wartet auf Freigabe</span>':'<span class="badge pink">abgelehnt</span>')+
  '<p class="small">'+esc(a.loginId)+(a.role==="kind"?' · Alter '+esc(a.age):'')+'</p>'+
  (isStaff()&&a.status==="pending"?'<button class="green" data-account-approve="'+a.id+'">Freigeben</button><button class="pink" data-account-reject="'+a.id+'">Ablehnen</button>':'')+
  (state.role==="admin"&&a.status==="approved"?'<button class="grey" data-account-block="'+a.id+'">Sperren</button>':'')+'</div>';
 }).join(""):'<p class="small">Noch keine Demo-Konten registriert.</p>')+(pending.length&&!isStaff()?'<p class="small">'+pending.length+' Konto/Konten warten. Freigabe nur Mitarbeiter/Admin.</p>':'');
}

function monthKey(){return today().slice(0,7);}
function allergyWarning(plan){
 var ing=(plan.ingredients||"").toLowerCase();
 var allergens=["nuss","erdnuss","milch","ei","gluten","mehl","soja","fisch","sesam"].filter(function(a){return ing.indexOf(a)>=0;});
 var noted=state.members.filter(function(m){return m.allergy&&m.allergy.indexOf("Keine Angabe")<0;});
 if(!allergens.length)return "";
 return '<p class="warning">⚠️ Allergie-Warnung: Mögliche Allergene: '+esc(allergens.join(", "))+'. Vor dem Essen Allergien prüfen.'+(isStaff()&&noted.length?' Mitarbeiter-Hinweis: '+noted.length+' Kind(er) mit Allergie-/Medikamenten-Hinweis im System.':'')+'</p>';
}
function reportText(month){
 var att=state.attendanceLog.filter(function(a){return a.date.indexOf(month)===0;});
 var uniq={};att.forEach(function(a){uniq[a.childId]=1;});
 var gifts=state.giftLog.filter(function(g){return (g.handedAt||g.date||"").indexOf(month)===0;});
 var tutor=state.tutorBookings.filter(function(x){return (x.date||"").indexOf(month)===0;});
 var creative=state.creativeOffers.reduce(function(n,o){return n+(o.regs||[]).length;},0);
 var don=state.donations.filter(function(d){return (d.date||"").indexOf(month)===0;});
 var donSum=don.reduce(function(n,d){return n+(Number(d.amount)||0);},0);
 var wishes=state.wishes.filter(function(w){return w.status==="approved";}).length;
 var emergencies=state.emergencyAlerts.filter(function(e){return (e.date||"").indexOf(month)===0;}).length;
 var sprech=state.consultationDays.reduce(function(n,d){return n+(d.bookings||[]).length+(d.openInterests||[]).length;},0);
 return "Monatsbericht Felix Kids Club – "+month+"\nFür Felix (Leitung), Sybila (2. Leitung) und Dustin (Co-Leitung)\n\n"+
 "Besuche/Anwesenheiten: "+att.length+"\nKinder erreicht: "+Object.keys(uniq).length+"\nGeschenke übergeben: "+gifts.length+"\n"+
 "Nachhilfe-Anfragen: "+tutor.length+"\nKreativ-Anmeldungen gesamt: "+creative+"\nSprechtag-Buchungen/Interessen: "+sprech+"\n"+
 "Spenden: "+don.length+" Einträge, "+donSum.toFixed(2).replace(".",",")+" Euro\nFreigegebene Kinderwünsche: "+wishes+"\nNotfall-Einträge: "+emergencies+"\n\n"+
 "Hinweis: Lokale Demo-Daten dieses Geräts, keine echten Kinderdaten.";
}
function renderTeam(){
 var openTasks=function(name){return state.tasks.filter(function(t){return !t.done&&t.assignedTo===name;}).length;};
 var openTutor=state.tutorBookings.filter(function(b){return b.status==="angefragt"&&(b.assignedTo||"Monika")==="Monika";}).length;
 var openGifts=(state.giftRequests||[]).filter(function(g){return g.status!=="uebergeben";}).length;
 el("teamList").innerHTML=TEAM.map(function(x){
  var extra=x.name==="Monika"?"Offene Nachhilfe-Anfragen: <b>"+openTutor+"</b>":x.name==="Felix"?"Offene Geschenk-Aufgaben: <b>"+openGifts+"</b>":"Offene Aufgaben: <b>"+openTasks(x.name)+"</b>";
  return '<div class="event"><h3>'+esc(x.name)+'</h3><span class="badge '+x.badge+'">'+esc(x.role)+'</span><p><b>Bereich:</b> '+esc(x.area)+'</p><p>'+esc(x.tasks)+'</p><p class="small"><b>Berechtigung:</b> '+esc(x.permissions)+'</p><p class="small">'+extra+'</p></div>';
 }).join("");
 el("teamResponsibilities").innerHTML=
  '<div class="event">🎁 <b>Geschenk bei 30 Stempeln:</b> Aufgabe geht an <b>Felix</b> (Leitung).</div>'+
  '<div class="event">📚 <b>Nachhilfe-Anfragen:</b> werden <b>Monika</b> zugewiesen.</div>'+
  '<div class="event">📌 <b>Organisation, Termine und Aufgaben:</b> werden <b>Micha</b> zugewiesen.</div>'+
  '<div class="event">📊 <b>Monatsbericht:</b> geht an <b>Felix, Sybila und Dustin</b> (Leitung/Admin).</div>'+
  '<div class="event">🛡️ <b>Admin/Leitung:</b> Felix, Sybila und Dustin. Monika und Micha haben Mitarbeiter-Berechtigungen für ihre Bereiche.</div>';
}
function renderClub(){
 var m=selectedMember();
 el("tutorChild").innerHTML=visibleMembers().map(function(x){return '<option '+(m&&x.id===m.id?'selected':'')+'>'+esc(x.name)+'</option>';}).join("");
 var visibleNames=visibleMembers().map(function(x){return x.name;});
 var tutorVisible=state.tutorBookings.filter(function(b){return isStaff()||visibleNames.indexOf(b.child)>=0||b.createdBy===actorName();});
 el("tutorList").innerHTML=tutorVisible.length?tutorVisible.slice().reverse().map(function(b){
  return '<div class="event"><b>'+esc(b.child)+'</b> – '+esc(b.subject)+' · '+esc(b.when)+' <span class="badge '+(b.status==="bestätigt"?'green':b.status==="abgelehnt"?'pink':'orange')+'">'+esc(b.status)+'</span> <span class="badge green">Zuständig: '+esc(b.assignedTo||"Monika")+'</span>'+(b.note?'<p class="small">'+esc(b.note)+'</p>':'')+
  (isStaff()&&b.status==="angefragt"?'<button class="green" data-tutor-ok="'+b.id+'">Bestätigen</button><button class="pink" data-tutor-no="'+b.id+'">Ablehnen</button>':'')+
  '<button class="grey" data-tutor-del="'+b.id+'">Löschen/Stornieren</button></div>';
 }).join(""):'<p class="small">Noch keine Nachhilfe-Buchung sichtbar.</p>';
 el("creativeList").innerHTML=state.creativeOffers.map(function(o){
  var regs=o.regs||[],confirmed=regs.filter(function(r){return r.status==="angemeldet";}).length,free=Math.max(0,o.capacity-confirmed);
  var mine=regs.filter(function(r){return m&&r.name===m.name;})[0];
  return '<div class="event"><h3>🎨 '+esc(o.title)+'</h3><p><b>'+esc(o.when)+'</b></p><p class="small">Plätze: '+confirmed+'/'+o.capacity+' · frei: '+free+' · Warteliste: '+regs.filter(function(r){return r.status==="warteliste";}).length+(mine?' · Dein Status: '+esc(mine.status):'')+'</p>'+
  (mine?'<button class="grey" data-creative-cancel="'+o.id+'">Anmeldung stornieren</button>':'<button class="green" data-creative-join="'+o.id+'">'+(free?'Anmelden':'Auf Warteliste')+'</button>')+
  (isStaff()?'<p class="small">Angemeldet: '+esc(regs.map(function(r){return r.name+' ('+r.status+')';}).join(", ")||"niemand")+'</p><button class="grey" data-creative-del="'+o.id+'">Angebot löschen</button>':'')+'</div>';
 }).join("");
 el("cookingList").innerHTML=state.cookingPlans.length?state.cookingPlans.slice().reverse().map(function(plan){
  return '<div class="event"><h3>🍳 '+esc(plan.title)+'</h3><p><b>'+esc(plan.when)+'</b></p><p>Zutaten: '+esc(plan.ingredients)+'</p>'+allergyWarning(plan)+(isStaff()?'<button class="grey" data-cook-del="'+plan.id+'">Löschen</button>':'')+'</div>';
 }).join(""):'<p class="small">Noch kein Koch-/Backplan.</p>';
 el("lendingList").innerHTML=state.lendingItems.map(function(item){
  var out=item.status==="ausgeliehen";
  return '<div class="event"><b>'+esc(item.name)+'</b> '+(out?'<span class="badge orange">ausgeliehen an '+esc(item.borrower)+' · Rückgabe '+esc(item.due||"offen")+'</span>':'<span class="badge green">verfügbar</span>')+'<br>'+
  (out?'<button class="green" data-return-item="'+item.id+'">Rückgabe abhaken</button>':'<button class="secondary" data-lend-item="'+item.id+'">Ausleihen</button>')+
  (isStaff()?'<button class="grey" data-lend-del="'+item.id+'">Löschen</button>':'')+'</div>';
 }).join("");
 if(document.activeElement!==el("sprechtagName")&&!el("sprechtagName").value)el("sprechtagName").value=actorName();
 el("sprechtagList").innerHTML=state.consultationDays.length?state.consultationDays.map(function(d){
  var bookedSlots=(d.bookings||[]).map(function(b){return b.slot;});
  var freeSlots=(d.slots||[]).filter(function(slot){return bookedSlots.indexOf(slot)<0;});
  var myBooking=(d.bookings||[]).filter(function(b){return b.name===el("sprechtagName").value.trim();})[0];
  var myOpen=(d.openInterests||[]).indexOf(el("sprechtagName").value.trim())>=0;
  var html='<div class="event"><h3>🗣️ '+esc(d.title)+'</h3><p><b>'+esc(d.when)+'</b></p><p>'+(d.mode==="offen"?'🚪 Offene Tür ohne Termin':'🕒 Terminvergabe mit Zeitfenstern')+'</p>'+(d.note?'<p class="small">'+esc(d.note)+'</p>':'');
  if(d.mode==="termin"){
   html+='<p class="small">Freie Zeitfenster: '+esc(freeSlots.join(", ")||"keine")+'</p>';
   if(myBooking)html+='<p>✅ Dein Termin: <b>'+esc(myBooking.slot)+'</b></p><button class="grey" data-sprech-cancel="'+d.id+'">Termin stornieren</button>';
   else if(freeSlots.length)html+='<label>Zeitfenster wählen</label><select id="slot-'+d.id+'">'+freeSlots.map(function(slot){return '<option>'+esc(slot)+'</option>';}).join("")+'</select><button class="green" data-sprech-book="'+d.id+'">Termin buchen</button>';
   else html+='<p class="warning">Alle Zeitfenster sind vergeben.</p>';
  }else{
   html+='<p class="small">Interesse/offene Tür: '+(d.openInterests||[]).length+' Einträge</p>';
   html+=myOpen?'<p>✅ Du hast offene Tür markiert.</p><button class="grey" data-sprech-open-cancel="'+d.id+'">Markierung entfernen</button>':'<button class="green" data-sprech-open="'+d.id+'">Offene Tür markieren</button>';
  }
  if(isStaff()){
   html+='<p class="small"><b>Buchungen:</b> '+esc((d.bookings||[]).map(function(b){return b.slot+" "+b.name+" ("+roleName(b.role)+")";}).join(", ")||"keine")+'<br><b>Offene Tür:</b> '+esc((d.openInterests||[]).join(", ")||"keine")+'</p><button class="grey" data-sprech-del="'+d.id+'">Sprechtag löschen</button>';
  }
  return html+'</div>';
 }).join(""):'<p class="small">Noch kein Sprechtag angelegt.</p>';
 var goals=["Essen","Material","Ausflüge","Geschenke Clubkarte","Feste","Sonstiges"];
 el("donationGoals").innerHTML=goals.map(function(g){var items=state.donations.filter(function(d){return d.goal===g;});var sum=items.reduce(function(n,d){return n+(Number(d.amount)||0);},0);return '<div class="stat"><b>'+sum.toFixed(2).replace(".",",")+' €</b>'+esc(g)+'<br><span class="small">'+items.length+' Spende(n), freiwillig</span></div>';}).join("");
 var total=state.donations.reduce(function(n,d){return n+(Number(d.amount)||0);},0);
 el("donationList").innerHTML='<p><b>Spendenstand (freiwillig): '+total.toFixed(2).replace(".",",")+' Euro</b> · '+state.donations.length+' Einträge · Niemand muss spenden.</p>'+(state.donations.length?state.donations.slice().reverse().map(function(d){
  return '<div class="event">💝 <b>'+esc(d.name)+'</b> – '+esc(d.what)+' <span class="badge green">'+esc(d.goal||"Sonstiges")+'</span> <span class="badge blue">'+esc(d.kind||"Spende")+'</span>'+(Number(d.amount)?' · '+Number(d.amount).toFixed(2).replace(".",",")+' Euro':'')+' <span class="small">'+esc(d.date||"")+'</span><p class="small">Verwendung: '+esc(d.usage||d.goal||"")+'</p>'+(isStaff()?'<button class="grey" data-donation-del="'+d.id+'">Löschen</button>':'')+'</div>';
 }).join(""):'<p class="small">Noch keine Spenden eingetragen.</p>');
 el("donationAdmin").innerHTML=isStaff()?'<div class="report">Transparenz für Leitung/Admin (Felix / Sybila / Dustin)\nGesamt: '+total.toFixed(2).replace(".",",")+' Euro\n'+goals.map(function(g){var items=state.donations.filter(function(d){return d.goal===g;});return g+": "+items.length+" Einträge, "+items.reduce(function(n,d){return n+(Number(d.amount)||0);},0).toFixed(2).replace(".",",")+" Euro";}).join("\n")+'\nKeine Zahlungsabwicklung in der App. Verwendung je Eintrag oben sichtbar.</div>':'<p class="small">Spendenstand und Verwendung je Ziel sind oben sichtbar. Detail-Transparenz nur Leitung/Admin (Felix/Sybila/Dustin).</p>';
 el("emergencyBtn").disabled=!isStaff();
 el("emergencyList").innerHTML=isStaff()?(state.emergencyAlerts.length?state.emergencyAlerts.slice().reverse().map(function(e){
  return '<div class="event">🚨 <b>'+esc(e.by)+'</b> · '+esc(e.at)+' <span class="badge '+(e.done?'green':'pink')+'">'+(e.done?'erledigt':'offen')+'</span>'+(!e.done?'<br><button class="green" data-emergency-done="'+e.id+'">Als erledigt markieren</button>':'')+'</div>';
 }).join(""):'<p class="small">Kein Notfall eingetragen.</p>'):'<p class="small">Notfall-Button und Protokoll nur für Mitarbeiter/Admin. Bei Gefahr 112 anrufen.</p>';
 el("weatherHint").textContent="🌦️ "+state.weatherHint;
 var checks=["Teilnehmerliste geprüft","Notfallkontakte dabei","Wasser und Essen","Wetterkleidung","Erste-Hilfe-Set","Handy geladen","Treffpunkt und Rückkehr geklärt","Fotoerlaubnis geprüft"];
 el("tripChecklist").innerHTML=checks.map(function(c,i){return '<label class="check"><input type="checkbox" data-trip-check="'+i+'" '+(state.tripChecks[i]?'checked':'')+'> '+esc(c)+'</label>';}).join("");
 var approvedWishes=state.wishes.filter(function(w){return w.status==="approved";});
 el("wishList").innerHTML=approvedWishes.length?approvedWishes.slice().reverse().map(function(w){return '<div class="msg">💡 '+esc(w.text)+'</div>';}).join(""):'<p class="small">Noch keine freigegebenen Wünsche.</p>';
 var pendingWishes=state.wishes.filter(function(w){return w.status==="pending";});
 el("wishModeration").innerHTML=isStaff()?(pendingWishes.length?pendingWishes.map(function(w){return '<div class="msg pending">💡 '+esc(w.text)+' <span class="badge">'+esc(w.by)+'</span><br><button class="green" data-wish-ok="'+w.id+'">Freigeben</button><button class="pink" data-wish-no="'+w.id+'">Ablehnen</button></div>';}).join(""):'<p class="small">Keine Wünsche warten auf Freigabe.</p>'):'<p class="small">Moderation nur Mitarbeiter/Admin.</p>';
 if(!el("reportMonth").value)el("reportMonth").value=monthKey();
 el("monthlyReport").innerHTML=state.role==="admin"?'<div class="report">'+esc(reportText(el("reportMonth").value||monthKey()))+'</div>':'<p class="small">Monatsbericht nur für die Leitung/Admin: Felix, Sybila und Dustin.</p>';
 el("reportDownload").disabled=state.role!=="admin";
}

var stories=[
"Der kleine Felix wohnte in einem bunten Club. Eines Tages regnete es, und alle Kinder waren traurig. Felix holte Farben, Papier und Musik. Gemeinsam malten sie einen großen Regenbogen ans Fenster. Da lachten alle wieder, denn zusammen ist jeder Tag ein bisschen heller.",
"Mia kam neu in den Club und kannte noch niemanden. Ben zeigte ihr die Spielecke und fragte: Möchtest du mitspielen? Mia nickte. Am Ende des Tages hatten sie zusammen ein Schloss gebaut und waren Freunde.",
"Beim Lichterfest trugen die Kinder bunte Laternen. Sie sangen, aßen zusammen und erzählten Geschichten. Felix sagte: Jedes Licht ist wichtig, genau wie jedes Kind."
];
var languageTasks=[
{q:"Welcher Artikel passt? ___ Apfel",options:["der","die","das"],answer:"der",info:"Richtig: der Apfel."},
{q:"Was ist das Gegenteil von groß?",options:["klein","laut","schnell"],answer:"klein",info:"Richtig: klein ist das Gegenteil von groß."},
{q:"Welches Wort ist ein Verb?",options:["spielen","Tisch","schön"],answer:"spielen",info:"Richtig: spielen ist ein Verb."},
{q:"Wie heißt die Mehrzahl von Kind?",options:["Kinder","Kinds","Kindern"],answer:"Kinder",info:"Richtig: die Kinder."}
];
var rightsTasks=[
{q:"Darf ein Kind seine Meinung sagen?",options:["Ja, Kinder haben ein Recht darauf","Nein, nie","Nur Erwachsene"],answer:"Ja, Kinder haben ein Recht darauf",info:"Kinder dürfen ihre Meinung sagen und sollen gehört werden."},
{q:"Was machst du, wenn dich jemand ärgert?",options:["Einem Erwachsenen Bescheid sagen","Zurückschlagen","Alles geheim halten"],answer:"Einem Erwachsenen Bescheid sagen",info:"Hol Hilfe bei Mitarbeitern oder Eltern."},
{q:"Dürfen Fotos von dir ohne Erlaubnis veröffentlicht werden?",options:["Nein","Ja, immer","Nur heimlich"],answer:"Nein",info:"Fotos nur mit Erlaubnis."},
{q:"Welche Regel gilt im Club?",options:["Freundlich miteinander umgehen","Andere auslachen","Sachen kaputt machen"],answer:"Freundlich miteinander umgehen",info:"Freundlich und fair miteinander umgehen."}
];
function newMath(){var a=2+Math.floor(Math.random()*12),b=2+Math.floor(Math.random()*12),plus=Math.random()<0.6;if(!plus&&b>a){var t=a;a=b;b=t;}state.mathTask={a:a,b:b,op:plus?"+":"-",answer:plus?a+b:a-b};}
function renderCare(){
 var locked=!(isStaff()||state.role==="betreuer");
 el("careLocked").innerHTML=locked?'<p class="warning">🔒 Dieser Bereich ist nur für berechtigte Mitarbeiter/Admin und zuständige Betreuer sichtbar. Hier werden keine Daten angezeigt.</p>':'<p class="small">Nur berechtigte Mitarbeiter/Admin sehen und bearbeiten diese Angaben. Bitte nur notwendige Informationen eintragen.</p>';
 el("careForm").style.display=locked?"none":"block";
 if(locked)return;
 var m=selectedMember();
 el("careChild").innerHTML=state.members.map(function(x){return '<option value="'+x.id+'" '+(m&&x.id===m.id?'selected':'')+'>'+esc(x.name)+' · '+esc(x.code)+'</option>';}).join("");
 var c=(m&&state.careInfo[m.id])||{};
 var fields={careLiving:c.living||"bei Eltern",careFacility:c.facility||"",careContact:c.contact||"",carePhone:c.phone||"",carePickup:c.pickup||"",careTimes:c.times||"",careVisit:c.visit||"",carePhoto:c.photo||"noch klären",careEmergency:c.emergency||"",careNotes:c.notes||""};
 Object.keys(fields).forEach(function(id){if(document.activeElement!==el(id))el(id).value=fields[id];});
 el("careSummary").innerHTML=m?'<div class="event"><b>'+esc(m.name)+'</b> · '+esc(fields.careLiving)+(fields.careFacility?' · '+esc(fields.careFacility):'')+'<p class="small">Ansprechpartner: '+esc(fields.careContact||"–")+' · Abholregel: '+esc(fields.carePickup||"–")+' · Ausgangszeiten: '+esc(fields.careTimes||"–")+'<br>Fotoerlaubnis: '+esc(fields.carePhoto)+' · Notfallkontakt intern hinterlegt: '+(fields.careEmergency?"ja":"nein")+'</p></div>':'';
}
function renderDiscover(){
 var m=selectedMember(),name=m?m.name:actorName();
 var approvedFriends=state.friendPosts.filter(function(p){return p.status==="approved";});
 el("friendList").innerHTML=approvedFriends.length?approvedFriends.slice().reverse().map(function(p){return '<div class="msg">🧑‍🤝‍🧑 '+esc(p.text)+' <span class="badge">'+esc(p.by)+'</span></div>';}).join(""):'<p class="small">Noch keine freigegebenen Beiträge.</p>';
 var pendingFriends=state.friendPosts.filter(function(p){return p.status==="pending";});
 el("friendModeration").innerHTML=isStaff()?(pendingFriends.length?pendingFriends.map(function(p){return '<div class="msg pending">'+esc(p.text)+' <span class="badge">'+esc(p.by)+'</span><br><button class="green" data-friend-ok="'+p.id+'">Freigeben</button><button class="pink" data-friend-no="'+p.id+'">Ablehnen</button></div>';}).join(""):'<p class="small">Keine Beiträge warten.</p>'):'<p class="small">Moderation nur Mitarbeiter/Admin.</p>';
 el("tournamentList").innerHTML=state.tournaments.map(function(t){var joined=t.players.indexOf(name)>=0;return '<div class="event"><h3>'+(t.type==="Fußball"?"⚽":t.type==="Kicker"?"🎯":"🏓")+' '+esc(t.type)+' Turnier</h3><p><b>'+esc(t.when)+'</b></p><p class="small">Spieler: '+esc(t.players.join(", ")||"noch keine")+'</p>'+(t.result?'<p>🏆 Ergebnis: <b>'+esc(t.result)+'</b></p>':'')+(joined?'<button class="grey" data-tournament-leave="'+t.id+'">Abmelden</button>':'<button class="green" data-tournament-join="'+t.id+'">Anmelden</button>')+(isStaff()?'<label>Ergebnis / Gewinner</label><input id="tournamentResult-'+t.id+'" placeholder="z. B. Mia gewinnt 11:8" value="'+esc(t.result||"")+'"><button class="purple" data-tournament-result="'+t.id+'">Ergebnis speichern</button><button class="grey" data-tournament-del="'+t.id+'">Löschen</button>':'')+'</div>';}).join("");
 el("musicList").innerHTML=state.musicOffers.map(function(o){var joined=o.regs.indexOf(name)>=0;return '<div class="event"><h3>🎵 '+esc(o.title)+'</h3><p><b>'+esc(o.when)+'</b></p><p class="small">Angemeldet: '+esc(o.regs.join(", ")||"noch niemand")+'</p>'+(joined?'<button class="grey" data-music-leave="'+o.id+'">Abmelden</button>':'<button class="green" data-music-join="'+o.id+'">Anmelden</button>')+'</div>';}).join("");
 var story=stories[Number(el("storySelect").value||0)]||stories[0];el("storyText").textContent=story;
 el("pictureBook").innerHTML=[["🌈","Regenbogen"],["🏰","Schloss"],["🚀","Rakete"],["🌳","Baum"],["🐶","Hund"],["🎈","Luftballon"]].map(function(x){return '<div class="stat" style="text-align:center"><b>'+x[0]+'</b>'+x[1]+'<br><span class="small">Bilderbuch / Malvorlage Demo</span></div>';}).join("");
 var moves=[["🤸 Hampelmänner","10-mal springen und Arme hoch"],["🧘 Atmen","4 Sekunden einatmen, 4 Sekunden ausatmen"],["🦩 Balance","30 Sekunden auf einem Bein stehen"],["💃 Tanzpause","1 Minute zur Lieblingsmusik tanzen"],["🌿 Entspannung","Augen schließen und an einen schönen Ort denken"]];
 el("movementList").innerHTML=moves.map(function(x,i){return '<div class="event"><b>'+x[0]+'</b><p>'+x[1]+'</p><button class="'+(state.movementDone[i]?'grey':'green')+'" data-movement="'+i+'">'+(state.movementDone[i]?'✅ Geschafft':'Geschafft')+'</button></div>';}).join("");
 var lt=languageTasks[state.languageIndex%languageTasks.length];el("languageQuestion").textContent=lt.q;
 el("languageOptions").innerHTML=lt.options.map(function(o){return '<button class="secondary" data-language-answer="'+esc(o)+'">'+esc(o)+'</button>';}).join("");
 if(!state.mathTask)newMath();el("mathQuestion").textContent="Rechne: "+state.mathTask.a+" "+state.mathTask.op+" "+state.mathTask.b+" = ?";
 var rt=rightsTasks[state.rightsIndex%rightsTasks.length];el("rightsQuestion").textContent=rt.q;
 el("rightsOptions").innerHTML=rt.options.map(function(o){return '<button class="secondary" data-rights-answer="'+esc(o)+'">'+esc(o)+'</button>';}).join("");
 el("feedbackList").innerHTML=isStaff()?(state.feedback.length?state.feedback.slice().reverse().map(function(f){return '<div class="event">'+esc(f.rating)+'<p>'+esc(f.text)+'</p><span class="small">'+esc(f.by)+' · '+esc(f.date)+'</span></div>';}).join(""):'<p class="small">Noch kein Feedback.</p>'):'<p class="small">Feedback sehen nur Mitarbeiter/Admin.</p>';
 el("volunteerTasks").innerHTML=["Nachhilfe","Küche","Sport","Kreativ","Ausflüge"].map(function(t){return '<span class="badge blue">'+t+'</span>';}).join("");
 el("volunteerList").innerHTML=isStaff()?(state.volunteerRequests.length?state.volunteerRequests.slice().reverse().map(function(v){return '<div class="event"><b>'+esc(v.name)+'</b> – '+esc(v.task)+' · '+esc(v.times)+' <span class="badge orange">'+esc(v.status)+'</span><p class="small">'+esc(v.note||"")+'<br>Führungszeugnis-Hinweis: vor Einsatz mit Kindern prüfen.</p>'+(v.status==="prüfen"?'<button class="secondary" data-volunteer-meet="'+v.id+'">Zum Kennenlernen einladen</button>':'')+(v.status!=="freigegeben"?'<button class="green" data-volunteer-ok="'+v.id+'">Freigeben & in Dienstplan</button><button class="pink" data-volunteer-no="'+v.id+'">Ablehnen</button>':'<span class="badge green">im Dienstplan</span>')+'</div>';}).join(""):'<p class="small">Keine Anfragen.</p>'):'<p class="small">Anfragen prüfen nur Admin/Mitarbeiter.</p>';
 el("internList").innerHTML=isStaff()?(state.internRequests.length?state.internRequests.slice().reverse().map(function(v){return '<div class="event"><b>'+esc(v.name)+'</b> – '+esc(v.school)+' · '+esc(v.period)+' <span class="badge orange">'+esc(v.status)+'</span>'+(v.status==="angefragt"?'<br><button class="green" data-intern-ok="'+v.id+'">Kennenlernen / zusagen</button><button class="pink" data-intern-no="'+v.id+'">Ablehnen</button>':'')+'</div>';}).join(""):'<p class="small">Keine Praktikums-Anfragen.</p>'):'<p class="small">Anfragen sehen nur Mitarbeiter/Admin.</p>';
 el("schoolList").innerHTML=state.schoolRequests.length?state.schoolRequests.slice().reverse().map(function(v){return '<div class="event">🏫 <b>'+esc(v.name)+'</b> – '+esc(v.topic)+' <span class="badge blue">'+esc(v.status)+'</span></div>';}).join(""):'<p class="small">Noch keine Schulkooperation eingetragen.</p>';
 el("sponsorList").innerHTML=state.sponsorRequests.length?state.sponsorRequests.slice().reverse().map(function(v){return '<div class="event">🤝 <b>'+esc(v.name)+'</b> möchte unterstützen: '+esc(v.goal)+' <span class="badge green">freiwillig</span></div>';}).join(""):'<p class="small">Noch keine Sponsoren eingetragen. Vielen Dank an alle, die freiwillig helfen.</p>';
 el("helpChild").innerHTML=visibleMembers().map(function(x){return '<option '+(m&&x.id===m.id?'selected':'')+'>'+esc(x.name)+'</option>';}).join("");
 el("helpBadgeList").innerHTML=state.helpBadges.length?state.helpBadges.slice().reverse().map(function(b){return '<div class="event">'+esc(b.badge)+' für <b>'+esc(b.child)+'</b> <span class="small">von '+esc(b.by)+' · '+esc(b.date)+'</span></div>';}).join(""):'<p class="small">Noch keine Helfer-Abzeichen.</p>';
 el("cleaningList").innerHTML=state.cleaningTasks.map(function(t){return '<label class="check"><input type="checkbox" data-cleaning="'+t.id+'" '+(t.done?'checked':'')+'> '+esc(t.text)+'</label>';}).join("");
 el("repairList").innerHTML=state.repairs.length?state.repairs.slice().reverse().map(function(r){return '<div class="event">🔧 <b>'+esc(r.text)+'</b> <span class="badge '+(r.status==="erledigt"?'green':'orange')+'">'+esc(r.status)+'</span> <span class="small">'+esc(r.date)+'</span>'+(isStaff()&&r.status!=="erledigt"?'<br><button class="green" data-repair-done="'+r.id+'">Erledigt</button>':'')+'</div>';}).join(""):'<p class="small">Keine Reparaturen offen.</p>';
 var aid=["Verbandskasten vollständig","Kühlpacks vorhanden","Einmalhandschuhe vorhanden","Notfallnummern sichtbar","Allergie-Hinweise geprüft (nur Mitarbeiter)","112-Regel mit Team besprochen"];
 el("firstAidList").innerHTML=aid.map(function(c,i){return '<label class="check"><input type="checkbox" data-firstaid="'+i+'" '+(state.firstAidChecks[i]?'checked':'')+' '+(isStaff()?'':'disabled')+'> '+esc(c)+'</label>';}).join("")+(isStaff()?'':'<p class="small">Abhaken nur Mitarbeiter/Admin.</p>');
 el("festivalList").innerHTML=state.festivals.map(function(f){return '<div class="event">🎉 <b>'+esc(f.title)+'</b> – '+esc(f.when)+(isStaff()?'<br><button class="grey" data-festival-del="'+f.id+'">Löschen</button>':'')+'</div>';}).join("");
}
function render(){
 applySettings();renderAuth();
 el("roleLabel").textContent=roleName(state.role);renderRoleHome();
 document.querySelectorAll("[data-role]").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-role")===state.role);});
 var m=selectedMember();
 var yes=Object.keys(state.rsvp).filter(function(k){return state.rsvp[k]==="ja";}).length;
 var present=state.members.filter(function(x){return x.present&&x.presentDate===today();}).length;
 var ready=state.members.filter(function(x){return x.stamps>=30;}).length;
 el("stats").innerHTML='<div class="stat"><b>'+(m?m.stamps:0)+'/30</b>Clubkarte '+(m?esc(m.name):"")+'</div><div class="stat"><b>'+state.points+'</b>Punkte</div><div class="stat"><b>'+yes+'</b>Zusagen</div><div class="stat"><b>'+present+'</b>Heute anwesend</div><div class="stat"><b>'+ready+'</b>Geschenk offen/ausgesucht</div><div class="stat"><b>'+state.members.length+'</b>Demo-Kinder gesamt</div>';
 el("badges").innerHTML=badges(m).map(function(b){return '<span class="badge">'+esc(b)+'</span>';}).join("");
 function countDays(n){var from=dateOffset(n-1);return state.attendanceLog.filter(function(a){return a.date>=from&&a.date<=today();}).length;}
 var todayCount=countDays(1),weekCount=countDays(7),monthCount=countDays(30),max=Math.max(todayCount,weekCount,monthCount,1);
 el("visitorStats").innerHTML='<div class="stat"><b>'+todayCount+'</b>Besucher heute</div><div class="stat"><b>'+weekCount+'</b>Besucher Woche</div><div class="stat"><b>'+monthCount+'</b>Besucher Monat</div>';
 el("statsChart").innerHTML=[["Heute",todayCount],["Woche",weekCount],["Monat",monthCount]].map(function(x){return '<div class="bar-row"><span>'+x[0]+'</span><div class="bar"><i style="width:'+Math.round(x[1]/max*100)+'%"></i></div><b>'+x[1]+'</b></div>';}).join("");
 el("events").innerHTML=events.map(function(ev){
  var v=state.rsvp[ev.id]||"offen",w=state.waitlist[ev.id]||"",free=Math.max(0,ev.capacity-ev.taken-(v==="ja"?1:0));
  return '<div class="event"><h3>'+esc(ev.title)+'</h3><p><b>'+esc(ev.when)+'</b></p><p>'+esc(ev.desc)+'</p><p class="small">Plätze: '+ev.taken+'/'+ev.capacity+' belegt · frei: '+free+' · Status: '+esc(w||v)+'</p>'+
  (free>0||v==="ja"?'<button class="green" data-rsvp="'+ev.id+':ja">✅ Zusagen</button>':'<button class="pink" data-waitlist="'+ev.id+'">Auf Warteliste</button>')+
  '<button class="grey" data-rsvp="'+ev.id+':nein">Absagen / Warteliste verlassen</button></div>';
 }).join("");
 el("holidayChild").innerHTML=visibleMembers().map(function(x){return '<option>'+esc(x.name)+'</option>';}).join("");
 el("holidayList").innerHTML=state.holidayRegs.length?state.holidayRegs.slice().reverse().map(function(r){return '<div class="event"><b>'+esc(r.child)+'</b> – '+esc(r.offer)+' <span class="badge green">'+esc(r.status)+'</span>'+(r.note?'<p class="small">'+esc(r.note)+'</p>':'')+'</div>';}).join(""):'<p class="small">Noch keine Ferien-Anmeldung.</p>';
 var q=(el("memberSearch").value||"").toLowerCase(),f=el("memberFilter").value;
 el("memberHint").textContent=isStaff()?"Mitarbeiter/Leitung sehen alle Demo-Mitglieder inkl. Allergien/Medikamente.":(state.role==="eltern"?"Sie sehen nur Ihr eigenes Kind, Abholberechtigte und Notfallkontakt. Allergien/Medikamente nur Mitarbeiter/Leitung.":(state.role==="betreuer"?"Sie sehen nur Ihre zugeordneten Kinder und deren Abhol-/Betreuungsinfos. Keine fremden Kinder.":"Du siehst nur dein eigenes Profil. Jüngere Kinder nur über Eltern."));
 var list=visibleMembers().filter(function(x){
  if(q&&x.name.toLowerCase().indexOf(q)<0&&x.parent.toLowerCase().indexOf(q)<0&&x.code.toLowerCase().indexOf(q)<0)return false;
  if(f==="u11"&&x.age>=11)return false;if(f==="ab11"&&x.age<11)return false;if(f==="foto"&&!x.photo)return false;if(f==="ohnefoto"&&x.photo)return false;if(f==="geschenk"&&x.stamps<30)return false;if(f==="anwesend"&&!(x.present&&x.presentDate===today()))return false;return true;
 });
 el("members").innerHTML='<p class="small">'+list.length+' Treffer</p>'+(list.length?list.map(function(x){
  var isPresent=x.present&&x.presentDate===today();
  return '<div class="member '+(x.stamps>=30?"ready":"")+'"><b>'+esc(x.name)+'</b> <span class="badge blue">'+x.age+' Jahre</span><span class="badge grey">'+esc(x.code)+'</span>'+
  (x.age>=11?'<span class="badge green">eigenes Konto möglich</span>':'<span class="badge grey">nur über Eltern</span>')+(x.photo?'<span class="badge green">Fotoerlaubnis ja</span>':'<span class="badge pink">Fotoerlaubnis nein</span>')+
  '<p class="small">'+esc(x.parent)+' · Stempel: <b>'+x.stamps+'/30</b>'+(x.stamps>=30?' · 🎁 '+(isStaff()?giftStatusLabel((openGiftRequest(x.id)||{}).status||"offen"):"Geschenk wird vorbereitet"):'')+'</p>'+(isStaff()?'<p class="small">🎯 Interessen: '+esc(x.interests||"–")+' · Süßigkeit: '+(x.sweetAllowed?"erlaubt":"nicht erlaubt/prüfen")+'</p>':'')+
  (state.role!=="kind"?'<p class="small">🚪 '+esc(x.pickup)+'<br>☎️ '+esc(x.emergency)+'</p>':'')+
  (isStaff()?'<p class="small">⚕️ Allergien/Medikamente: '+esc(x.allergy)+'</p>':'')+
  '<label class="check"><input type="checkbox" data-att="'+x.id+'" '+(isPresent?"checked":"")+' '+(isStaff()?"":"disabled")+'> Heute anwesend (gibt 1 Stempel)</label>'+
  '<button class="secondary" data-card="'+x.id+'">Clubkarte öffnen</button></div>';
 }).join(""):'<p>Keine Treffer.</p>');
 var monthNames=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
 if(el("birthdayMonth").options.length===1)monthNames.forEach(function(n,i){var o=document.createElement("option");o.value=i+1;o.textContent=n;el("birthdayMonth").appendChild(o);});
 var bm=el("birthdayMonth").value;
 var bdays=visibleMembers().filter(function(x){return bm==="alle"||x.birthdayMonth==bm;}).slice().sort(function(a,b){return a.birthdayMonth-b.birthdayMonth||a.birthdayDay-b.birthdayDay;});
 el("birthdays").innerHTML=bdays.length?bdays.map(function(x){return '<div class="event">🎂 <b>'+esc(x.name)+'</b> – '+x.birthdayDay+'.'+x.birthdayMonth+'. <span class="badge blue">wird '+(x.age+1)+'</span></div>';}).join(""):'<p>Keine Geburtstage sichtbar.</p>';
 el("qrCodes").innerHTML=isStaff()?visibleMembers().slice(0,12).map(function(x){return '<button class="secondary" data-qr="'+esc(x.code)+'">'+esc(x.code)+' · '+esc(x.name)+'</button>';}).join("")+'<p class="small">Demo-Codes antippen oder eingeben.</p>':'<p class="small">Demo-Codes sehen nur Mitarbeiter/Admin.</p>';
 el("qrCheckin").disabled=!isStaff();el("qrScan").disabled=!isStaff();
 var allowedChannels=isStaff()?["Alle","Eltern","Kinder ab 11","Mitarbeiter"]:(state.role==="eltern"||state.role==="betreuer"?["Alle","Eltern"]:(state.role==="ehrenamt"||state.role==="praktikant"?["Alle","Mitarbeiter"]:["Alle","Kinder ab 11"]));
 Array.from(el("channel").options).forEach(function(o){o.hidden=allowedChannels.indexOf(o.value)<0;o.disabled=o.hidden;});
 if(allowedChannels.indexOf(el("channel").value)<0)el("channel").value="Alle";
 var channel=el("channel").value;
 var approved=state.messages.filter(function(x){return x.status==="approved"&&(channel==="Alle"||x.channel===channel||x.channel==="Alle");});
 el("messages").innerHTML=approved.length?approved.map(function(x){return '<div class="msg"><span class="badge">'+esc(roleName(x.role))+'</span><span class="badge blue">'+esc(x.channel)+'</span><p>'+esc(x.text)+'</p></div>';}).join(""):'<p>Noch keine Nachrichten in diesem Kanal.</p>';
 var pending=state.messages.filter(function(x){return x.status==="pending";});
 el("moderation").innerHTML=isStaff()?(pending.length?pending.map(function(x){return '<div class="msg pending"><span class="badge">'+esc(roleName(x.role))+'</span><span class="badge blue">'+esc(x.channel)+'</span><p>'+esc(x.text)+'</p><button class="green" data-approve="'+x.id+'">Freigeben</button><button class="pink" data-reject="'+x.id+'">Ablehnen</button></div>';}).join(""):'<p>Keine Beiträge warten auf Freigabe.</p>'):'<p class="small">Moderation sehen nur Mitarbeiter/Admin.</p>';
 el("cardChild").innerHTML=visibleMembers().map(function(x){return '<option value="'+x.id+'" '+(m&&x.id===m.id?"selected":"")+'>'+esc(x.name)+' – '+x.stamps+'/30</option>';}).join("");
 var html="";for(var i=1;i<=30;i++)html+='<div class="stamp '+(m&&i<=m.stamps?"on":"")+'">'+(m&&i<=m.stamps?"⭐":i)+'</div>';
 el("stamps").innerHTML=html;
 el("stampText").textContent=m?(m.name+" ("+m.code+"): "+m.stamps+" von 30 Symbolen. Geschenke erhalten: "+m.gifts+". Letzter Stempel: "+(m.lastStampDate||"noch keiner")):"Kein Kind sichtbar.";
 var gr=m?openGiftRequest(m.id):null;
 el("giftBox").innerHTML=m&&m.stamps>=30?(isStaff()?'<div class="gift">🎁 30 erreicht! Status: '+esc(giftStatusLabel(gr?gr.status:"offen"))+(gr&&gr.gift?' · Geschenk: '+esc(gr.gift):'')+'</div>':'<div class="gift">🎁 Geschenk wird vorbereitet</div>'):'';
 var openGifts=(state.giftRequests||[]).filter(function(g){return g.status!=="uebergeben";});
 el("giftTasks").innerHTML=isStaff()?(openGifts.length?'<div class="gift">🔔 Aufgabe für Felix: '+openGifts.length+' Geschenk(e) aussuchen/übergeben</div>'+openGifts.map(function(g){return '<div class="event"><b>🎁 Geschenk für '+esc(g.child)+' aussuchen</b> <span class="badge orange">'+esc(giftStatusLabel(g.status))+'</span><p class="small">'+esc(g.code)+' · '+g.age+' Jahre · Interessen: '+esc(g.interests||"–")+' · seit '+esc(g.createdAt)+(g.gift?' · ausgesucht: <b>'+esc(g.gift)+'</b> von '+esc(g.chosenBy)+' am '+esc(g.chosenAt):'')+'</p><button class="secondary" data-gift-open="'+esc(g.childId)+'">Kind öffnen</button></div>';}).join(""):'<p class="small">Keine offene Geschenk-Aufgabe für Felix.</p>'):(gr?'<div class="gift">🎁 Geschenk wird vorbereitet</div>':'');
 el("giftStatus").innerHTML=m?(gr?(isStaff()?'<p><b>Status:</b> '+esc(giftStatusLabel(gr.status))+(gr.gift?' · <b>'+esc(gr.gift)+'</b>':'')+(gr.note?' · Notiz: '+esc(gr.note):'')+'</p>':'<p><b>Status:</b> Geschenk wird vorbereitet</p>'):'<p class="small">Noch kein Geschenk offen. Bei 30 Stempeln startet die Felix-Aufgabe automatisch.</p>'):'';
 el("giftHelp").textContent=m&&isStaff()?("Hilfe für Felix: "+m.name+", "+m.age+" Jahre, Interessen: "+(m.interests||"–")+". Süßigkeit: "+(m.sweetAllowed?"erlaubt":"nicht erlaubt / erst Eltern und Allergie prüfen")+"."):"";
 el("stampBtn").disabled=!isStaff()||!m||m.lastStampDate===today()||m.stamps>=30;
 el("stampBtn").textContent=m&&m.stamps>=30?"30 erreicht – erst Geschenk übergeben":(m&&m.lastStampDate===today()?"Stempel heute schon gegeben":"+1 Stempel (Besuch heute)");
 el("giftChooseBtn").disabled=state.role!=="admin"||!gr||gr.status==="uebergeben";
 el("giftBtn").disabled=!isStaff()||!gr||gr.status!=="ausgesucht";
 el("giftType").disabled=!isStaff()||!gr;el("giftName").disabled=!isStaff()||!gr;el("giftNote").disabled=!isStaff()||!gr;el("sweetAllowed").disabled=!isStaff()||!gr;
 if(!isStaff()){el("giftName").value="";el("giftNote").value="";el("sweetAllowed").checked=false;}
 if(gr&&isStaff()&&document.activeElement!==el("giftName")&&document.activeElement!==el("giftNote")){el("giftName").value=gr.gift||"";el("giftNote").value=gr.note||"";if(gr.category)el("giftType").value=gr.category;el("sweetAllowed").checked=!!gr.sweetChecked;}
 var visibleGiftLog=state.giftLog.filter(function(g){return isStaff()||(m&&g.childId===m.id);});
 el("giftLog").innerHTML=visibleGiftLog.length?visibleGiftLog.slice().reverse().map(function(g){return '<div class="event"><b>'+esc(g.child)+'</b> – '+esc(g.gift)+(isStaff()&&g.note?' ('+esc(g.note)+')':'')+'<br><span class="small">Status: übergeben · ausgesucht von '+esc(g.chosenBy||"Felix")+' am '+esc(g.chosenAt||g.date)+' · übergeben von '+esc(g.handedBy||g.by||"")+' am '+esc(g.handedAt||g.date)+'</span></div>';}).join(""):'<p class="small">Noch kein Geschenk übergeben.</p>';
 var gal=state.media.filter(function(x){return x.status==="approved"&&x.permission;});
 el("gallery").innerHTML=gal.length?gal.map(function(x){return '<div class="event">📷 <b>'+esc(x.title)+'</b> <span class="badge green">freigegeben</span> <span class="badge blue">'+esc(x.kind)+'</span></div>';}).join(""):'<p>Keine freigegebenen Medien.</p>';
 var mp=state.media.filter(function(x){return x.status==="pending";});
 el("mediaModeration").innerHTML=isStaff()?(mp.length?mp.map(function(x){return '<div class="msg pending"><b>'+esc(x.title)+'</b> <span class="badge blue">'+esc(x.kind)+'</span> '+(x.permission?'<span class="badge green">Fotoerlaubnis ja</span>':'<span class="badge pink">Fotoerlaubnis fehlt</span>')+'<br><button class="green" data-media-approve="'+x.id+'" '+(x.permission?"":"disabled")+'>Freigeben</button><button class="pink" data-media-reject="'+x.id+'">Ablehnen</button></div>';}).join(""):'<p>Keine Medien warten auf Freigabe.</p>'):'<p class="small">Medien-Moderation nur Mitarbeiter/Admin.</p>';
 el("polls").innerHTML=state.polls.map(function(p){return '<div class="event"><h3>'+esc(p.q)+'</h3>'+p.options.map(function(o,i){return '<button class="secondary" data-vote="'+p.id+':'+i+'">'+esc(o)+' ('+(p.votes[i]||0)+')</button>';}).join("")+(p.voted?'<p class="small">Du hast abgestimmt.</p>':'')+'</div>';}).join("");
 el("tasks").innerHTML=state.tasks.length?state.tasks.map(function(t){return '<label class="check"><input type="checkbox" data-task="'+t.id+'" '+(t.done?"checked":"")+' '+(isStaff()?"":"disabled")+'><span>'+esc(t.text)+' <span class="badge blue">'+esc(t.category||"Organisation")+'</span> <span class="badge orange">Zuständig: '+esc(t.assignedTo||defaultAssignee(t.category))+'</span></span></label>';}).join(""):'<p class="small">Keine Aufgaben.</p>';
 el("dutyList").innerHTML=state.duty.map(function(d){return '<div class="event"><label class="check"><input type="checkbox" data-duty="'+d.id+'" '+(d.done?"checked":"")+' '+(isStaff()?"":"disabled")+'> <span><b>'+esc(d.when)+'</b> – '+esc(d.who)+'</span></label>'+(isStaff()?'<button class="grey" data-duty-del="'+d.id+'">Löschen</button>':'')+'</div>';}).join("");
 el("shoppingList").innerHTML=state.shopping.map(function(s){return '<label class="check"><input type="checkbox" data-shopping="'+s.id+'" '+(s.done?"checked":"")+'> '+esc(s.text)+(s.qty?' – '+esc(s.qty):'')+'</label>';}).join("");
 el("lostList").innerHTML=state.lost.map(function(s){return '<div class="event">🧦 <b>'+esc(s.text)+'</b> · '+esc(s.where)+' '+(s.status==="gefunden"?'<span class="badge orange">gefunden</span>':'<span class="badge green">abgeholt</span>')+(isStaff()&&s.status==="gefunden"?'<br><button class="green" data-lost-done="'+s.id+'">Als abgeholt markieren</button>':'')+'</div>';}).join("");
 el("documents").innerHTML=documents.map(function(d){return '<div class="event"><h3>📄 '+esc(d.title)+'</h3><p>'+esc(d.desc)+'</p><button class="secondary" data-doc="'+d.id+'">Vorlage herunterladen</button></div>';}).join("");
 el("language").value=state.language||"de";el("darkToggle").checked=!!state.dark;el("largeToggle").checked=!!state.large;
 el("loginMethod").value=state.loginMethod||"email";if(document.activeElement!==el("loginValue"))el("loginValue").value=state.loginValue||"";
 el("pushToggle").checked=!!state.push;el("supabaseUrl").value=state.supabaseUrl||"";el("supabaseKey").value=state.supabaseKey||"";
 el("supabaseStatus").textContent=(window.FELIX_SUPABASE_CONFIG&&window.FELIX_SUPABASE_CONFIG.url)?"Supabase-Projekt in config.js eingetragen. Auth/Upload/Push angeschlossen, Freigabe + supabase.sql + HTTPS-Hosting nötig.":"Nicht verbunden. Lokal testbar.";
 renderTeam();renderClub();renderDiscover();renderCare();
 save();
}
function globalSearch(){
 var q=el("globalSearch").value.trim().toLowerCase();var box=el("searchResults");
 if(q.length<2){box.innerHTML="";return;}
 var results=[];
 visibleMembers().forEach(function(m){if((m.name+" "+m.parent+" "+m.code).toLowerCase().indexOf(q)>=0)results.push({label:"👥 "+m.name+" · "+m.code,view:"membersView"});});
 events.forEach(function(ev){if((ev.title+" "+ev.desc).toLowerCase().indexOf(q)>=0)results.push({label:"📅 "+ev.title,view:"eventsView"});});
 state.tasks.forEach(function(t){if((t.text+" "+(t.category||"")+" "+(t.assignedTo||"")).toLowerCase().indexOf(q)>=0)results.push({label:"✅ "+t.text+" · "+(t.assignedTo||""),view:"moreView"});});
 TEAM.forEach(function(x){if((x.name+" "+x.role+" "+x.area+" "+x.tasks).toLowerCase().indexOf(q)>=0)results.push({label:"🧑‍🤝‍🧑 "+x.name+" – "+x.role,view:"teamView"});});
 documents.forEach(function(d){if((d.title+" "+d.desc).toLowerCase().indexOf(q)>=0)results.push({label:"📄 "+d.title,view:"moreView"});});
 state.creativeOffers.forEach(function(o){if((o.title+" "+o.when).toLowerCase().indexOf(q)>=0)results.push({label:"🎨 Kreativangebot: "+o.title,view:"clubView"});});
 state.consultationDays.forEach(function(d){if((d.title+" "+d.when).toLowerCase().indexOf(q)>=0)results.push({label:"🗣️ Sprechtag: "+d.title,view:"clubView"});});
 state.lendingItems.forEach(function(i){if(i.name.toLowerCase().indexOf(q)>=0)results.push({label:"🎲 Ausleihe: "+i.name,view:"clubView"});});
 state.tournaments.forEach(function(t){if((t.type+" Turnier "+t.when).toLowerCase().indexOf(q)>=0)results.push({label:"🏆 Turnier: "+t.type,view:"discoverView"});});
 state.festivals.forEach(function(f){if((f.title+" "+f.when).toLowerCase().indexOf(q)>=0)results.push({label:"🎉 Fest: "+f.title,view:"discoverView"});});
 state.messages.filter(function(m){return m.status==="approved";}).forEach(function(m){if(m.text.toLowerCase().indexOf(q)>=0)results.push({label:"💬 "+m.text.slice(0,60),view:"chatView"});});
 results=results.filter(function(r){return canView(r.view);});box.innerHTML=results.length?results.slice(0,8).map(function(r){return '<button class="result" data-view="'+r.view+'">'+esc(r.label)+'</button>';}).join(""):'<p class="small">Keine Treffer.</p>';
}
document.addEventListener("click",function(e){
 var t=e.target.closest?e.target.closest("button,a"):e.target;if(!t||!t.getAttribute)return;
 if(t.getAttribute("data-view"))show(t.getAttribute("data-view"));
 if(t.getAttribute("data-goto")){show(t.getAttribute("data-goto"));return;}
 if(t.getAttribute("data-role")){state.role=t.getAttribute("data-role");render();show("home");}
 if(t.getAttribute("data-rsvp")){var p=t.getAttribute("data-rsvp").split(":");state.rsvp[p[0]]=p[1];if(p[1]==="nein")delete state.waitlist[p[0]];render();}
 if(t.getAttribute("data-waitlist")){state.waitlist[t.getAttribute("data-waitlist")]="Warteliste Platz 1";state.rsvp[t.getAttribute("data-waitlist")]="warteliste";render();}
 if(t.getAttribute("data-approve")){state.messages.forEach(function(x){if(x.id==t.getAttribute("data-approve"))x.status="approved";});render();}
 if(t.getAttribute("data-reject")){state.messages.forEach(function(x){if(x.id==t.getAttribute("data-reject"))x.status="rejected";});render();}
 if(t.getAttribute("data-media-approve")){state.media.forEach(function(x){if(x.id==t.getAttribute("data-media-approve")&&x.permission)x.status="approved";});render();}
 if(t.getAttribute("data-media-reject")){state.media.forEach(function(x){if(x.id==t.getAttribute("data-media-reject"))x.status="rejected";});render();}
 if(t.getAttribute("data-vote")){var v=t.getAttribute("data-vote").split(":");state.polls.forEach(function(p){if(p.id==v[0]&&!p.voted){p.votes[Number(v[1])]++;p.voted=true;}});render();}
 if(t.getAttribute("data-card")){state.selectedChild=t.getAttribute("data-card");render();show("cardView");}
 if(t.getAttribute("data-gift-open")){state.selectedChild=t.getAttribute("data-gift-open");render();show("cardView");}
 if(t.getAttribute("data-qr")){el("qrCode").value=t.getAttribute("data-qr");el("qrInfo").textContent="Code übernommen. Jetzt Check-in drücken.";}
 if(t.getAttribute("data-duty-del")){state.duty=state.duty.filter(function(d){return d.id!=t.getAttribute("data-duty-del");});render();}
 if(t.getAttribute("data-lost-done")){state.lost.forEach(function(s){if(s.id==t.getAttribute("data-lost-done"))s.status="abgeholt";});render();}
 if(t.getAttribute("data-doc")){var d=documents.filter(function(x){return x.id===t.getAttribute("data-doc");})[0];if(d)download(d.id+".txt",d.text);}
 if(t.getAttribute("data-account-approve")){state.accounts.forEach(function(a){if(a.id===t.getAttribute("data-account-approve"))a.status="approved";});el("authInfo").textContent="Konto freigegeben.";render();}
 if(t.getAttribute("data-account-reject")){state.accounts.forEach(function(a){if(a.id===t.getAttribute("data-account-reject"))a.status="rejected";});el("authInfo").textContent="Konto abgelehnt.";render();}

 if(t.getAttribute("data-friend-ok")){state.friendPosts.forEach(function(p){if(p.id==t.getAttribute("data-friend-ok"))p.status="approved";});render();}
 if(t.getAttribute("data-friend-no")){state.friendPosts.forEach(function(p){if(p.id==t.getAttribute("data-friend-no"))p.status="rejected";});render();}
 if(t.getAttribute("data-tournament-join")){var mm=selectedMember();state.tournaments.forEach(function(x){if(x.id==t.getAttribute("data-tournament-join")&&mm&&x.players.indexOf(mm.name)<0)x.players.push(mm.name);});render();}
 if(t.getAttribute("data-tournament-leave")){var mm2=selectedMember();state.tournaments.forEach(function(x){if(x.id==t.getAttribute("data-tournament-leave"))x.players=x.players.filter(function(n){return !mm2||n!==mm2.name;});});render();}
 if(t.getAttribute("data-tournament-result")){var tid=t.getAttribute("data-tournament-result");state.tournaments.forEach(function(x){if(x.id==tid)x.result=el("tournamentResult-"+tid).value.trim();});render();}
 if(t.getAttribute("data-tournament-del")){state.tournaments=state.tournaments.filter(function(x){return x.id!=t.getAttribute("data-tournament-del");});render();}
 if(t.getAttribute("data-music-join")){var mm3=selectedMember();el("musicInfo").textContent=mm3?"Anmeldung gespeichert für "+mm3.name+".":"Kein Kind sichtbar.";state.musicOffers.forEach(function(x){if(x.id==t.getAttribute("data-music-join")&&mm3&&x.regs.indexOf(mm3.name)<0)x.regs.push(mm3.name);});render();}
 if(t.getAttribute("data-music-leave")){var mm4=selectedMember();el("musicInfo").textContent="Abmeldung gespeichert.";state.musicOffers.forEach(function(x){if(x.id==t.getAttribute("data-music-leave"))x.regs=x.regs.filter(function(n){return !mm4||n!==mm4.name;});});render();}
 if(t.getAttribute("data-movement")!==null){var mi=t.getAttribute("data-movement");if(!state.movementDone[mi])state.points+=2;state.movementDone[mi]=true;render();el("movementInfo").textContent="Geschafft! +2 Punkte.";}
 if(t.getAttribute("data-language-answer")){var lt2=languageTasks[state.languageIndex%languageTasks.length];if(t.getAttribute("data-language-answer")===lt2.answer){state.points+=5;render();el("languageInfo").textContent=lt2.info+" +5 Punkte.";}else el("languageInfo").textContent="Nicht ganz. Versuch es noch einmal.";}
 if(t.getAttribute("data-rights-answer")){var rt2=rightsTasks[state.rightsIndex%rightsTasks.length];if(t.getAttribute("data-rights-answer")===rt2.answer){state.points+=5;render();el("rightsInfo").textContent=rt2.info+" +5 Punkte.";}else el("rightsInfo").textContent="Nicht ganz. Denk an Kinderrechte und Club-Regeln.";}
 if(t.getAttribute("data-volunteer-meet")){state.volunteerRequests.forEach(function(v){if(v.id==t.getAttribute("data-volunteer-meet"))v.status="Kennenlernen eingeladen";});render();}
 if(t.getAttribute("data-volunteer-ok")){state.volunteerRequests.forEach(function(v){if(v.id==t.getAttribute("data-volunteer-ok")&&v.status!=="freigegeben"){v.status="freigegeben";state.duty.push({id:Date.now()+Math.random(),when:v.times,who:v.name+" – "+v.task+" (Ehrenamt)",done:false});}});render();}
 if(t.getAttribute("data-volunteer-no")){state.volunteerRequests.forEach(function(v){if(v.id==t.getAttribute("data-volunteer-no"))v.status="abgelehnt";});render();}
 if(t.getAttribute("data-intern-ok")){state.internRequests.forEach(function(v){if(v.id==t.getAttribute("data-intern-ok"))v.status="Kennenlernen / zugesagt";});render();}
 if(t.getAttribute("data-intern-no")){state.internRequests.forEach(function(v){if(v.id==t.getAttribute("data-intern-no"))v.status="abgelehnt";});render();}
 if(t.getAttribute("data-repair-done")){state.repairs.forEach(function(r){if(r.id==t.getAttribute("data-repair-done"))r.status="erledigt";});render();}
 if(t.getAttribute("data-festival-del")){state.festivals=state.festivals.filter(function(f){return f.id!=t.getAttribute("data-festival-del");});render();}

 if(t.getAttribute("data-tutor-ok")){state.tutorBookings.forEach(function(b){if(b.id==t.getAttribute("data-tutor-ok")&&isStaff())b.status="bestätigt";});render();}
 if(t.getAttribute("data-tutor-no")){state.tutorBookings.forEach(function(b){if(b.id==t.getAttribute("data-tutor-no")&&isStaff())b.status="abgelehnt";});render();}
 if(t.getAttribute("data-tutor-del")){state.tutorBookings=state.tutorBookings.filter(function(b){return b.id!=t.getAttribute("data-tutor-del");});render();}
 if(t.getAttribute("data-creative-join")){var cm=selectedMember();state.creativeOffers.forEach(function(o){if(o.id==t.getAttribute("data-creative-join")&&cm&&!o.regs.some(function(r){return r.name===cm.name;})){var conf=o.regs.filter(function(r){return r.status==="angemeldet";}).length;o.regs.push({name:cm.name,status:conf<o.capacity?"angemeldet":"warteliste"});}});render();}
 if(t.getAttribute("data-creative-cancel")){var cm2=selectedMember();state.creativeOffers.forEach(function(o){if(o.id==t.getAttribute("data-creative-cancel")&&cm2){o.regs=o.regs.filter(function(r){return r.name!==cm2.name;});var conf=o.regs.filter(function(r){return r.status==="angemeldet";}).length;o.regs.forEach(function(r){if(r.status==="warteliste"&&conf<o.capacity){r.status="angemeldet";conf++;}});}});render();}
 if(t.getAttribute("data-creative-del")){if(isStaff())state.creativeOffers=state.creativeOffers.filter(function(o){return o.id!=t.getAttribute("data-creative-del");});render();}
 if(t.getAttribute("data-cook-del")){if(isStaff())state.cookingPlans=state.cookingPlans.filter(function(x){return x.id!=t.getAttribute("data-cook-del");});render();}
 if(t.getAttribute("data-lend-item")){var person=el("lendPerson").value.trim()||(selectedMember()?selectedMember().name:"");if(!person){el("lendingInfo").textContent="Bitte Name für Ausleihe eingeben.";}else{state.lendingItems.forEach(function(i){if(i.id==t.getAttribute("data-lend-item")&&i.status!=="ausgeliehen"){i.status="ausgeliehen";i.borrower=person;i.due=el("lendDue").value.trim()||"heute 18:00 Uhr";}});render();el("lendingInfo").textContent="Ausleihe eingetragen: "+person+".";}}
 if(t.getAttribute("data-return-item")){state.lendingItems.forEach(function(i){if(i.id==t.getAttribute("data-return-item")){i.status="verfügbar";i.borrower="";i.due="";}});render();el("lendingInfo").textContent="Rückgabe abgehakt.";}
 if(t.getAttribute("data-lend-del")){if(isStaff())state.lendingItems=state.lendingItems.filter(function(i){return i.id!=t.getAttribute("data-lend-del");});render();}
 if(t.getAttribute("data-donation-del")){if(isStaff())state.donations=state.donations.filter(function(d){return d.id!=t.getAttribute("data-donation-del");});render();}
 if(t.getAttribute("data-emergency-done")){if(isStaff())state.emergencyAlerts.forEach(function(e){if(e.id==t.getAttribute("data-emergency-done"))e.done=true;});render();}
 if(t.getAttribute("data-wish-ok")){if(isStaff())state.wishes.forEach(function(w){if(w.id==t.getAttribute("data-wish-ok"))w.status="approved";});render();}
 if(t.getAttribute("data-wish-no")){if(isStaff())state.wishes.forEach(function(w){if(w.id==t.getAttribute("data-wish-no"))w.status="rejected";});render();}
 if(t.getAttribute("data-sprech-book")){var sid=t.getAttribute("data-sprech-book"),slotEl=el("slot-"+sid),sname=el("sprechtagName").value.trim()||actorName();state.consultationDays.forEach(function(d){if(d.id==sid&&slotEl&&!(d.bookings||[]).some(function(b){return b.slot===slotEl.value||b.name===sname;}))d.bookings.push({slot:slotEl.value,name:sname,role:state.role});});render();el("sprechtagInfo").textContent="Termin gebucht: "+sname+(slotEl?" · "+slotEl.value:"")+".";}
 if(t.getAttribute("data-sprech-cancel")){var sname2=el("sprechtagName").value.trim()||actorName();state.consultationDays.forEach(function(d){if(d.id==t.getAttribute("data-sprech-cancel"))d.bookings=(d.bookings||[]).filter(function(b){return b.name!==sname2;});});render();el("sprechtagInfo").textContent="Termin storniert.";}
 if(t.getAttribute("data-sprech-open")){var sname3=el("sprechtagName").value.trim()||actorName();state.consultationDays.forEach(function(d){if(d.id==t.getAttribute("data-sprech-open")){d.openInterests=d.openInterests||[];if(d.openInterests.indexOf(sname3)<0)d.openInterests.push(sname3);}});render();el("sprechtagInfo").textContent="Offene Tür markiert: "+sname3+".";}
 if(t.getAttribute("data-sprech-open-cancel")){var sname4=el("sprechtagName").value.trim()||actorName();state.consultationDays.forEach(function(d){if(d.id==t.getAttribute("data-sprech-open-cancel"))d.openInterests=(d.openInterests||[]).filter(function(n){return n!==sname4;});});render();}
 if(t.getAttribute("data-sprech-del")){if(isStaff())state.consultationDays=state.consultationDays.filter(function(d){return d.id!=t.getAttribute("data-sprech-del");});render();}
 if(t.getAttribute("data-account-block")){state.accounts.forEach(function(a){if(a.id===t.getAttribute("data-account-block"))a.status="rejected";});if(state.sessionUserId===t.getAttribute("data-account-block")){state.sessionUserId="";state.sessionExpires=0;}render();}
});
document.addEventListener("change",function(e){
 var t=e.target;
 if(t.getAttribute("data-trip-check")!==null){state.tripChecks[t.getAttribute("data-trip-check")]=t.checked;save();}
 if(t.getAttribute("data-cleaning")){state.cleaningTasks.forEach(function(x){if(x.id==t.getAttribute("data-cleaning"))x.done=t.checked;});render();}
 if(t.getAttribute("data-firstaid")!==null){state.firstAidChecks[t.getAttribute("data-firstaid")]=t.checked;save();}
 if(t.getAttribute("data-task")){state.tasks.forEach(function(x){if(x.id==t.getAttribute("data-task"))x.done=t.checked;});render();}
 if(t.getAttribute("data-duty")){state.duty.forEach(function(x){if(x.id==t.getAttribute("data-duty"))x.done=t.checked;});render();}
 if(t.getAttribute("data-shopping")){state.shopping.forEach(function(x){if(x.id==t.getAttribute("data-shopping"))x.done=t.checked;});render();}
 if(t.getAttribute("data-att")){state.members.forEach(function(x){if(x.id===t.getAttribute("data-att")){if(t.checked)checkIn(x,"Anwesenheit");else{x.present=false;state.attendanceLog=state.attendanceLog.filter(function(a){return !(a.childId===x.id&&a.date===today());});if(x.lastStampDate===today()&&x.stamps>0){x.stamps--;x.lastStampDate="";}}}});render();}
});
["memberSearch","memberFilter","channel","birthdayMonth"].forEach(function(id){el(id).addEventListener("input",render);el(id).addEventListener("change",render);});
el("globalSearch").addEventListener("input",globalSearch);
el("cardChild").addEventListener("change",function(){state.selectedChild=el("cardChild").value;render();});
el("holidayBtn").addEventListener("click",function(){state.holidayRegs.push({id:Date.now(),child:el("holidayChild").value,offer:el("holidayOffer").value,note:el("holidayNote").value.trim(),status:"angemeldet"});el("holidayNote").value="";el("holidayInfo").textContent="Ferienprogramm-Anmeldung lokal gespeichert.";render();});
el("qrCheckin").addEventListener("click",function(){
 if(!isStaff()){el("qrInfo").textContent="QR-Check-in nur Mitarbeiter/Admin.";return;}
 var rawCode=el("qrCode").value.trim().toUpperCase();var codeMatch=rawCode.match(/FELIX-\d+/);var code=codeMatch?codeMatch[0]:rawCode;el("qrCode").value=code;var m=state.members.filter(function(x){return x.code.toUpperCase()===code;})[0];
 var msg=m?checkIn(m,"QR-Check-in"):"Code nicht gefunden. Beispiel: FELIX-001";
 render();el("qrInfo").textContent=msg;
});
var scanStream=null,scanTimer=null;
function stopScan(){if(scanTimer)clearInterval(scanTimer);scanTimer=null;if(scanStream)scanStream.getTracks().forEach(function(t){t.stop();});scanStream=null;el("qrVideo").hidden=true;}
el("qrStop").addEventListener("click",function(){stopScan();el("qrInfo").textContent="Scan gestoppt.";});
el("qrScan").addEventListener("click",async function(){
 if(!isStaff()){el("qrInfo").textContent="QR-Scan nur Mitarbeiter/Admin.";return;}
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){el("qrInfo").textContent="Kamera hier nicht verfügbar. Code bitte eingeben.";return;}
 try{
  scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
  var video=el("qrVideo");video.srcObject=scanStream;video.hidden=false;await video.play();
  if(!("BarcodeDetector" in window)){el("qrInfo").textContent="Kamera läuft, QR-Erkennung wird von diesem Browser nicht unterstützt. Code bitte eingeben.";return;}
  var detector=new BarcodeDetector({formats:["qr_code"]});
  el("qrInfo").textContent="Kamera läuft. QR-Code vor die Kamera halten…";
  scanTimer=setInterval(async function(){
   try{var codes=await detector.detect(video);if(codes.length){el("qrCode").value=codes[0].rawValue;stopScan();el("qrCheckin").click();}}catch(e){}
  },700);
 }catch(e){el("qrInfo").textContent="Kamera konnte nicht gestartet werden. Code bitte eingeben.";}
});
el("sendMsg").addEventListener("click",function(){var text=el("msgText").value.trim();if(!text)return;var status=state.role==="kind"?"pending":"approved";var allowed=isStaff()?["Alle","Eltern","Kinder ab 11","Mitarbeiter"]:(state.role==="eltern"||state.role==="betreuer"?["Alle","Eltern"]:(state.role==="ehrenamt"||state.role==="praktikant"?["Alle","Mitarbeiter"]:["Alle","Kinder ab 11"]));if(allowed.indexOf(el("channel").value)<0){el("msgInfo").textContent="Dieser Kanal ist für deine Rolle nicht erlaubt.";return;}state.messages.push({id:Date.now(),role:state.role,channel:el("channel").value,text:text,status:status});el("msgText").value="";el("msgInfo").textContent=status==="pending"?"Beitrag gesendet. Ein Mitarbeiter muss ihn erst freigeben. Keine privaten Kinderchats.":"Nachricht im Gruppenkanal veröffentlicht.";render();});
el("stampBtn").addEventListener("click",function(){if(isStaff()){var m=selectedMember();if(m)checkIn(m,"Clubkarte");render();}});
el("giftChooseBtn").addEventListener("click",function(){
 var m=selectedMember(),gr=m?openGiftRequest(m.id):null;
 if(state.role!=="admin"||!gr){el("giftInfo").textContent="Nur Felix/Admin kann das Geschenk aussuchen. Mitarbeiter sehen den Status.";return;}
 var category=el("giftType").value,name=el("giftName").value.trim();
 if(category.indexOf("Süßigkeit")===0&&(!m.sweetAllowed||!el("sweetAllowed").checked)){el("giftInfo").textContent="Süßigkeit nur wenn erlaubt: Bitte Eltern/Allergie prüfen und Häkchen setzen.";return;}
 gr.category=category;gr.gift=name||category.replace(" (nur wenn erlaubt)","");gr.note=el("giftNote").value.trim();gr.sweetChecked=el("sweetAllowed").checked;
 gr.status="ausgesucht";gr.chosenBy=actorName();gr.chosenAt=today();
 state.tasks.forEach(function(t){if(t.giftRequestId===gr.id)t.done=true;});
 render();el("giftInfo").textContent="Geschenk ausgesucht: "+gr.gift+". Eltern/Kind sehen weiter nur: Geschenk wird vorbereitet.";
});
el("giftBtn").addEventListener("click",function(){
 var m=selectedMember(),gr=m?openGiftRequest(m.id):null;
 if(!isStaff()||!gr||gr.status!=="ausgesucht"){el("giftInfo").textContent="Erst muss Felix ein Geschenk aussuchen, dann kann es übergeben werden.";return;}
 gr.status="uebergeben";gr.handedBy=actorName();gr.handedAt=today();
 state.giftLog.push({id:Date.now(),childId:m.id,child:m.name,gift:gr.gift,category:gr.category,note:gr.note,date:today(),by:gr.handedBy,chosenBy:gr.chosenBy,chosenAt:gr.chosenAt,handedBy:gr.handedBy,handedAt:gr.handedAt});
 m.gifts++;m.stamps=0;m.lastStampDate="";
 el("giftName").value="";el("giftNote").value="";el("sweetAllowed").checked=false;
 render();el("giftInfo").textContent="Geschenk übergeben und protokolliert. Clubkarte startet neu bei 0/30.";
});
el("addMedia").addEventListener("click",function(){var title=el("mediaTitle").value.trim();var file=el("mediaFile").files[0];if(!title&&file)title=file.name;if(!title){el("mediaInfo").textContent="Bitte Titel oder Datei wählen.";return;}var kind=file&&file.type.indexOf("video")===0?"Video":"Foto";state.media.push({id:Date.now(),title:title,kind:kind,status:"pending",permission:el("mediaPermission").checked});el("mediaTitle").value="";el("mediaFile").value="";el("mediaPermission").checked=false;el("mediaInfo").textContent="Eingereicht. Sichtbar erst nach Fotoerlaubnis-Prüfung und Mitarbeiter-Freigabe. Kein Upload in der Demo.";render();});
el("quizBtn").addEventListener("click",function(){if(el("quizAnswer").value==="mi-do"){state.points+=10;el("quizInfo").textContent="Richtig! +10 Punkte.";}else el("quizInfo").textContent="Nicht ganz. Offene Tür ist Mi & Do 15–18 Uhr.";render();});
el("taskCategory").addEventListener("change",function(){el("taskAssignee").value=defaultAssignee(el("taskCategory").value);});
el("addTask").addEventListener("click",function(){var text=el("taskText").value.trim();if(!isStaff()){el("taskInfo").textContent="Aufgaben nur Mitarbeiter/Admin.";return;}if(!text){el("taskInfo").textContent="Bitte Aufgabe eingeben.";return;}var category=el("taskCategory").value;var assignedTo=(category==="Nachhilfe"||category==="Organisation"||category==="Termine"||category==="Geschenk")?defaultAssignee(category):el("taskAssignee").value;state.tasks.push({id:Date.now(),text:text,done:false,category:category,assignedTo:assignedTo});el("taskText").value="";render();el("taskInfo").textContent="Aufgabe an "+assignedTo+" zugewiesen ("+category+").";});
el("addPoll").addEventListener("click",function(){var q=el("pollText").value.trim();if(!q)return;state.polls.push({id:Date.now(),q:q,options:["Ja","Nein","Vielleicht"],votes:[0,0,0],voted:false});el("pollText").value="";render();});
el("addDuty").addEventListener("click",function(){if(!isStaff()){el("dutyInfo").textContent="Dienstplan nur Mitarbeiter/Admin.";return;}var when=el("dutyWhen").value.trim(),who=el("dutyWho").value.trim();if(!when||!who)return;state.duty.push({id:Date.now(),when:when,who:who,done:false});el("dutyWhen").value="";el("dutyWho").value="";render();});
el("addShopping").addEventListener("click",function(){var text=el("shoppingText").value.trim();if(!text)return;state.shopping.push({id:Date.now(),text:text,qty:el("shoppingQty").value.trim(),done:false});el("shoppingText").value="";el("shoppingQty").value="";render();});
el("addLost").addEventListener("click",function(){var text=el("lostText").value.trim();if(!text)return;state.lost.push({id:Date.now(),text:text,where:el("lostWhere").value.trim()||"Club",status:"gefunden"});el("lostText").value="";el("lostWhere").value="";render();});

el("tutorBtn").addEventListener("click",function(){
 var when=el("tutorWhen").value.trim();if(!when){el("tutorInfo").textContent="Bitte Wunschtermin eingeben.";return;}
 state.tutorBookings.push({id:Date.now(),child:el("tutorChild").value,subject:el("tutorSubject").value,when:when,note:el("tutorNote").value.trim(),status:"angefragt",createdBy:actorName(),date:today(),assignedTo:"Monika"});
 el("tutorWhen").value="";el("tutorNote").value="";render();el("tutorInfo").textContent="Nachhilfe angefragt und Monika zugewiesen. Monika bestätigt den Termin (Leitung kann vertreten).";
});
el("addCreative").addEventListener("click",function(){
 if(!isStaff()){el("creativeInfo").textContent="Kreativangebote nur Mitarbeiter/Admin anlegen.";return;}
 var title=el("creativeTitle").value.trim(),when=el("creativeWhen").value.trim();if(!title||!when){el("creativeInfo").textContent="Bitte Titel und Termin eingeben.";return;}
 state.creativeOffers.push({id:Date.now(),title:title,when:when,capacity:Math.max(1,Number(el("creativeCapacity").value)||12),regs:[]});
 el("creativeTitle").value="";el("creativeWhen").value="";render();el("creativeInfo").textContent="Kreativangebot angelegt.";
});
el("addCooking").addEventListener("click",function(){
 if(!isStaff()){el("cookingInfo").textContent="Kochplan nur Mitarbeiter/Admin.";return;}
 var title=el("cookTitle").value.trim(),when=el("cookWhen").value.trim(),ing=el("cookIngredients").value.trim();
 if(!title||!when||!ing){el("cookingInfo").textContent="Bitte Gericht, Termin und Zutaten eingeben.";return;}
 state.cookingPlans.push({id:Date.now(),title:title,when:when,ingredients:ing,date:today()});
 el("cookTitle").value="";el("cookWhen").value="";el("cookIngredients").value="";render();el("cookingInfo").textContent="Koch-/Backplan gespeichert. Allergie-Warnung wird angezeigt, wenn Allergene erkannt werden.";
});
el("addLendItem").addEventListener("click",function(){
 if(!isStaff()){el("lendingInfo").textContent="Gegenstände nur Mitarbeiter/Admin hinzufügen.";return;}
 var name=el("newLendItem").value.trim();if(!name)return;
 state.lendingItems.push({id:Date.now(),name:name,status:"verfügbar",borrower:"",due:""});el("newLendItem").value="";render();
});
el("addDonation").addEventListener("click",function(){
 var what=el("donationWhat").value.trim();if(!what){el("donationInfo").textContent="Bitte Spende eingeben.";return;}
 state.donations.push({id:Date.now(),name:el("donationAnonymous").checked?"Anonym":(el("donationName").value.trim()||"Anonym"),kind:el("donationKind").value,goal:el("donationGoal").value,what:what,amount:Number(el("donationAmount").value)||0,date:today(),usage:"Verwendung: "+el("donationGoal").value});
 el("donationName").value="";el("donationWhat").value="";el("donationAmount").value="";el("donationAnonymous").checked=false;render();el("donationInfo").textContent="💝 Vielen Dank für deine freiwillige Spende! Alles im Felix Kids Club bleibt kostenlos – niemand muss spenden.";
});
el("emergencyBtn").addEventListener("click",function(){
 if(!isStaff())return;
 if(!confirm("Notfall intern melden? Bei Gefahr zuerst 112 anrufen."))return;
 state.emergencyAlerts.push({id:Date.now(),by:actorName(),at:new Date().toLocaleString("de-DE"),date:today(),done:false});
 render();el("emergencyInfo").textContent="🚨 Notfall intern eingetragen. Bei Gefahr sofort 112 anrufen und Team informieren.";
});
el("weatherBtn").addEventListener("click",function(){
 if(!isStaff()){el("weatherInfo").textContent="Wetter-Hinweis nur Mitarbeiter/Admin.";return;}
 var text=el("weatherText").value.trim();if(!text)return;state.weatherHint=text;el("weatherText").value="";render();el("weatherInfo").textContent="Wetter-Hinweis gespeichert.";
});
el("wishBtn").addEventListener("click",function(){
 var text=el("wishText").value.trim();if(!text){el("wishInfo").textContent="Bitte Wunsch eingeben.";return;}
 state.wishes.push({id:Date.now(),text:text,status:state.role==="kind"?"pending":"approved",by:roleName(state.role),date:today()});
 el("wishText").value="";render();el("wishInfo").textContent=state.role==="kind"?"Wunsch eingereicht. Mitarbeiter geben ihn erst frei.":"Wunsch veröffentlicht.";
});
el("addSprechtag").addEventListener("click",function(){
 if(!isStaff()){el("sprechtagInfo").textContent="Sprechtag nur Mitarbeiter/Admin anlegen.";return;}
 var title=el("sprechtagTitle").value.trim(),when=el("sprechtagWhen").value.trim(),mode=el("sprechtagMode").value;
 var slots=el("sprechtagSlots").value.split(",").map(function(x){return x.trim();}).filter(Boolean);
 if(!title||!when){el("sprechtagInfo").textContent="Bitte Titel und Datum/Zeitraum eingeben.";return;}
 if(mode==="termin"&&!slots.length){el("sprechtagInfo").textContent="Bitte Zeitfenster eingeben, z. B. 15:00, 15:20, 15:40.";return;}
 state.consultationDays.push({id:Date.now(),title:title,when:when,mode:mode,slots:mode==="termin"?slots:[],note:el("sprechtagNote").value.trim(),bookings:[],openInterests:[]});
 el("sprechtagTitle").value="";el("sprechtagWhen").value="";el("sprechtagSlots").value="";el("sprechtagNote").value="";
 render();el("sprechtagInfo").textContent=mode==="termin"?"Sprechtag mit Terminvergabe angelegt.":"Sprechtag als offene Tür ohne Termin angelegt.";
});
el("reportMonth").addEventListener("change",render);
el("reportDownload").addEventListener("click",function(){
 if(state.role!=="admin")return;var month=el("reportMonth").value||monthKey();
 download("felix-monatsbericht-"+month+".txt",reportText(month));
});
el("language").addEventListener("change",function(){state.language=el("language").value;render();});
el("darkToggle").addEventListener("change",function(){state.dark=el("darkToggle").checked;render();});
el("largeToggle").addEventListener("change",function(){state.large=el("largeToggle").checked;render();});
el("exportJson").addEventListener("click",function(){
 var copy=clone(state);copy.accounts=copy.accounts.map(function(a){return {id:a.id,name:a.name,loginId:a.loginId,role:a.role,age:a.age,status:a.status};});copy.sessionUserId="";copy.sessionExpires=0;copy.supabaseKey="";
 download("felix-backup.json",JSON.stringify(copy,null,2),"application/json");
 el("backupInfo").textContent="JSON-Backup exportiert. Passwort-Hashes, Sitzung und Supabase-Key wurden nicht exportiert.";
});
el("exportCsv").addEventListener("click",function(){
 var rows=[["Code","Name","Alter","Elternteil","Stempel","Fotoerlaubnis","Geburtstag"]];
 visibleMembers().forEach(function(m){rows.push([m.code,m.name,m.age,m.parent,m.stamps,m.photo?"ja":"nein",m.birthdayDay+"."+m.birthdayMonth+"."]);});
 var csv=rows.map(function(r){return r.map(function(c){return '"'+String(c).replace(/"/g,'""')+'"';}).join(";");}).join("\n");
 download("felix-mitglieder.csv","\ufeff"+csv,"text/csv;charset=utf-8");el("backupInfo").textContent="CSV exportiert (nur sichtbare Demo-Mitglieder).";
});
el("importDemo").addEventListener("click",function(){
 var n=state.members.length+1;
 state.members.push({id:"demo-import-"+Date.now(),code:"FELIX-"+String(n).padStart(3,"0"),name:"Import Kind "+n+" (Demo)",age:11,parent:"Elternteil Import (Demo)",own:false,photo:false,stamps:0,gifts:0,present:false,lastStampDate:"",presentDate:"",birthdayMonth:1,birthdayDay:1,interests:"Spiele, Basteln",sweetAllowed:false,pickup:"Abholberechtigt: Elternteil (Demo)",emergency:"Notfallkontakt im Club hinterlegt (Demo)",allergy:"Keine Angabe (Demo)"});
 state.shopping.push({id:Date.now(),text:"Demo-Import: Bastelmaterial",qty:"1 Set",done:false});
 el("backupInfo").textContent="Demo-Import hinzugefügt: 1 Kind und 1 Einkaufsartikel.";render();
});
el("importFile").addEventListener("change",function(){
 var file=el("importFile").files[0];if(!file)return;
 file.text().then(function(text){
  try{var data=JSON.parse(text);if(!data||!Array.isArray(data.members))throw new Error("format");
   for(var k in seed){if(k in data&&k!=="accounts")state[k]=data[k];}
   state.sessionUserId="";state.sessionExpires=0;
   el("backupInfo").textContent="JSON-Import übernommen. Konten/Passwörter wurden aus Sicherheitsgründen nicht importiert.";render();
  }catch(e){el("backupInfo").textContent="Import fehlgeschlagen: keine gültige Felix-JSON-Datei.";}
 });
});
el("showLoginPassword").addEventListener("change",function(){el("loginPassword").type=el("showLoginPassword").checked?"text":"password";});
el("showRegPassword").addEventListener("change",function(){var t=el("showRegPassword").checked?"text":"password";el("regPassword").type=t;el("regPassword2").type=t;});
if(el("regRole"))el("regRole").addEventListener("change",renderRoleHome);
el("regPassword").addEventListener("input",function(){var s=passwordScore(el("regPassword").value);el("passwordStrength").textContent="Passwortstärke: "+s.label+" ("+s.score+"/5). Mindestens 8 Zeichen, besser Groß/Klein, Zahl und Zeichen.";});
el("registerBtn").addEventListener("click",async function(){
 var name=el("regName").value.trim(),loginId=el("regId").value.trim().toLowerCase(),role=el("regRole").value,age=Number(el("regAge").value||0),p1=el("regPassword").value,p2=el("regPassword2").value;
 if(!name||!loginId){el("authInfo").textContent="Bitte Name und E-Mail/Benutzername eingeben.";return;}
 if(state.accounts.some(function(a){return a.loginId===loginId;})){el("authInfo").textContent="Diese E-Mail / dieser Benutzername ist schon registriert.";return;}
 if(role==="kind"&&age<11){el("authInfo").textContent="Kinderkonto erst ab 11 Jahren. Jüngere Kinder nur über Elternkonto.";return;}
 if(p1.length<8||passwordScore(p1).score<2){el("authInfo").textContent="Passwort zu schwach: mindestens 8 Zeichen und stärker machen.";return;}
 if(p1!==p2){el("authInfo").textContent="Passwörter stimmen nicht überein.";return;}
 var salt=randomSalt(),hash=await hashPassword(p1,salt);
 var firstAdmin=role==="admin"&&!state.accounts.some(function(a){return a.role==="admin"&&a.status==="approved";});
 state.accounts.push({id:"user-"+Date.now(),name:name,loginId:loginId,role:role,age:role==="kind"?age:null,status:firstAdmin?"approved":"pending",salt:salt,passwordHash:hash,createdAt:new Date().toISOString()});
 el("regPassword").value="";el("regPassword2").value="";el("passwordStrength").textContent="Passwortstärke: –";
 el("authInfo").textContent=firstAdmin?"Erstes Admin-Konto registriert und freigegeben. Jetzt einloggen.":"Registrierung gespeichert. Ein Mitarbeiter/Admin muss das Konto erst freigeben.";
 render();
});
el("loginBtn").addEventListener("click",async function(){
 var loginId=el("loginId").value.trim().toLowerCase(),p=el("loginPassword").value;
 var a=state.accounts.filter(function(x){return x.loginId===loginId;})[0];
 if(!a){el("authInfo").textContent="Konto nicht gefunden. Bitte erst registrieren.";return;}
 if(a.status==="pending"){el("authInfo").textContent="Konto wartet noch auf Admin-Freigabe.";return;}
 if(a.status!=="approved"){el("authInfo").textContent="Konto ist nicht freigegeben.";return;}
 var hash=await hashPassword(p,a.salt);
 if(hash!==a.passwordHash){el("authInfo").textContent="Passwort falsch.";return;}
 state.sessionUserId=a.id;state.sessionExpires=Date.now()+8*60*60*1000;state.role=a.role;el("loginPassword").value="";
 el("authInfo").textContent="Login erfolgreich. Sitzung gilt 8 Stunden auf diesem Gerät.";render();
});
el("forgotBtn").addEventListener("click",function(){el("authInfo").textContent="Passwort vergessen ist vorbereitet: Im Echtbetrieb sendet Supabase Auth einen Reset-Link per E-Mail. In der Demo kann ein Admin das Konto sperren und neu registrieren lassen.";});
el("logoutBtn").addEventListener("click",function(){state.sessionUserId="";state.sessionExpires=0;el("authInfo").textContent="Logout erfolgreich.";render();});
el("saveLogin").addEventListener("click",function(){state.loginMethod=el("loginMethod").value;state.loginValue=el("loginValue").value.trim();render();el("loginInfo").textContent="Auswahl lokal gemerkt: "+state.loginMethod+". Echtbetrieb über Supabase Auth.";});
el("pushToggle").addEventListener("change",function(){state.push=el("pushToggle").checked;render();el("pushInfo").textContent=state.push?"Push gewünscht (Vorbereitung).":"Push aus.";});
el("pushTest").addEventListener("click",function(){
 state.push=true;
 if(!("Notification" in window)){el("pushInfo").textContent="Dieser Browser unterstützt keine Benachrichtigungen. Push bleibt Vorbereitung.";render();return;}
 Notification.requestPermission().then(function(p){if(p==="granted"){new Notification("Felix Kids Club",{body:"Test: Offene Tür Mi & Do 15–18 Uhr."});el("pushInfo").textContent="Test-Benachrichtigung gesendet. Echte Push-Nachrichten brauchen später einen Server.";}else el("pushInfo").textContent="Benachrichtigungen nicht erlaubt. Push bleibt Vorbereitung.";render();});
});
el("saveSupabase").addEventListener("click",function(){state.supabaseUrl=el("supabaseUrl").value.trim();state.supabaseKey=el("supabaseKey").value.trim();render();alert("Supabase-Konfiguration nur lokal gespeichert. Kein Upload, keine Anmeldung erfolgt.");});
el("resetDemo").addEventListener("click",function(){if(confirm("Demo-Daten auf diesem Gerät zurücksetzen?")){localStorage.removeItem(KEY);state=load();render();}});

el("friendBtn").addEventListener("click",function(){var text=el("friendText").value.trim();if(!text)return;var status=state.role==="kind"?"pending":"approved";state.friendPosts.push({id:Date.now(),text:text,by:roleName(state.role),status:status,date:today()});el("friendText").value="";render();el("friendInfo").textContent=status==="pending"?"Beitrag eingereicht. Mitarbeiter geben ihn erst frei.":"Beitrag veröffentlicht.";});
el("addTournament").addEventListener("click",function(){if(!isStaff()){el("tournamentInfo").textContent="Turniere nur Mitarbeiter/Admin anlegen.";return;}var when=el("tournamentWhen").value.trim();if(!when){el("tournamentInfo").textContent="Bitte Termin eingeben.";return;}state.tournaments.push({id:Date.now(),type:el("tournamentType").value,when:when,players:[],result:""});el("tournamentWhen").value="";render();el("tournamentInfo").textContent="Turnier angelegt.";});
el("storySelect").addEventListener("change",render);
el("storyRead").addEventListener("click",function(){var text=stories[Number(el("storySelect").value||0)];if(!("speechSynthesis" in window)){el("storyInfo").textContent="Vorlesen wird von diesem Browser nicht unterstützt.";return;}speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(text);u.lang="de-DE";u.rate=0.92;speechSynthesis.speak(u);el("storyInfo").textContent="🔊 Geschichte wird vorgelesen.";});
el("storyStop").addEventListener("click",function(){if("speechSynthesis" in window)speechSynthesis.cancel();el("storyInfo").textContent="Vorlesen gestoppt.";});
el("coloringDownload").addEventListener("click",function(){var svg='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="white"/><circle cx="650" cy="110" r="60" fill="none" stroke="black" stroke-width="6"/><path d="M100 500 Q250 250 400 500 Q550 250 700 500" fill="none" stroke="black" stroke-width="8"/><text x="400" y="90" text-anchor="middle" font-size="42" font-family="Arial">Felix Kids Club Malvorlage</text><text x="400" y="560" text-anchor="middle" font-size="28" font-family="Arial">Male den Regenbogen bunt aus!</text></svg>';download("felix-malvorlage.svg",svg,"image/svg+xml");});
el("languageNext").addEventListener("click",function(){state.languageIndex++;render();});
el("mathNext").addEventListener("click",function(){newMath();el("mathAnswer").value="";render();});
el("mathCheck").addEventListener("click",function(){if(Number(el("mathAnswer").value)===state.mathTask.answer){state.points+=5;render();el("mathInfo").textContent="Richtig! +5 Punkte.";}else el("mathInfo").textContent="Nicht ganz. Rechne noch einmal in Ruhe.";});
el("rightsNext").addEventListener("click",function(){state.rightsIndex++;render();});
el("feedbackBtn").addEventListener("click",function(){var text=el("feedbackText").value.trim();if(!text){el("feedbackInfo").textContent="Bitte Feedback eingeben.";return;}state.feedback.push({id:Date.now(),text:text,rating:el("feedbackRating").value,by:actorName(),date:today()});el("feedbackText").value="";render();el("feedbackInfo").textContent="Vielen Dank für dein Feedback!";});
el("volunteerBtn").addEventListener("click",function(){var name=el("volunteerName").value.trim(),times=el("volunteerTimes").value.trim();if(!name||!times){el("volunteerInfo").textContent="Bitte Name und Zeiten eingeben.";return;}state.volunteerRequests.push({id:Date.now(),name:name,task:el("volunteerTask").value,times:times,note:el("volunteerNote").value.trim(),status:"prüfen",date:today()});el("volunteerName").value="";el("volunteerTimes").value="";el("volunteerNote").value="";render();el("volunteerInfo").textContent="Vielen Dank! Admin/Felix/Sybila prüfen deine Anfrage und laden dich zum Kennenlernen ein. Für Arbeit mit Kindern kann ein erweitertes Führungszeugnis nötig sein.";});
el("internBtn").addEventListener("click",function(){var name=el("internName").value.trim();if(!name){el("internInfo").textContent="Bitte Name eingeben.";return;}state.internRequests.push({id:Date.now(),name:name,school:el("internSchool").value.trim(),period:el("internPeriod").value.trim(),status:"angefragt",date:today()});el("internName").value="";el("internSchool").value="";el("internPeriod").value="";render();el("internInfo").textContent="Praktikum angefragt. Felix/Sybila melden sich zum Kennenlernen.";});
el("schoolBtn").addEventListener("click",function(){var name=el("schoolName").value.trim();if(!name){el("schoolInfo").textContent="Bitte Schule eingeben.";return;}state.schoolRequests.push({id:Date.now(),name:name,topic:el("schoolTopic").value.trim()||"Kooperation",status:"angefragt"});el("schoolName").value="";el("schoolTopic").value="";render();el("schoolInfo").textContent="Schulkooperation angefragt.";});
el("sponsorBtn").addEventListener("click",function(){var name=el("sponsorName").value.trim();if(!name){el("sponsorInfo").textContent="Bitte Name eingeben.";return;}state.sponsorRequests.push({id:Date.now(),name:name,goal:el("sponsorGoal").value,date:today()});el("sponsorName").value="";render();el("sponsorInfo").textContent="💝 Vielen Dank! Sponsor-Interesse freiwillig eingetragen. Keine Zahlung in der App.";});
el("helpBadgeBtn").addEventListener("click",function(){if(!isStaff()){el("helpInfo").textContent="Abzeichen nur Mitarbeiter/Admin vergeben.";return;}state.helpBadges.push({id:Date.now(),child:el("helpChild").value,badge:el("helpBadge").value,by:actorName(),date:today()});state.points+=3;render();el("helpInfo").textContent="Abzeichen vergeben. Gut gemacht!";});
el("addCleaning").addEventListener("click",function(){var text=el("cleaningText").value.trim();if(!text)return;state.cleaningTasks.push({id:Date.now(),text:text,done:false});el("cleaningText").value="";render();});
el("addRepair").addEventListener("click",function(){var text=el("repairText").value.trim();if(!text)return;state.repairs.push({id:Date.now(),text:text,status:"offen",date:today()});el("repairText").value="";render();el("repairInfo").textContent="Reparatur gemeldet.";});
el("addFestival").addEventListener("click",function(){if(!isStaff()){el("festivalInfo").textContent="Feste nur Mitarbeiter/Admin hinzufügen.";return;}var title=el("festivalTitle").value.trim(),when=el("festivalWhen").value.trim();if(!title||!when)return;state.festivals.push({id:Date.now(),title:title,when:when});el("festivalTitle").value="";el("festivalWhen").value="";render();});
el("careChild").addEventListener("change",function(){state.selectedChild=el("careChild").value;render();});
el("saveCare").addEventListener("click",function(){
 if(!isStaff()){el("careInfo").textContent="Nur berechtigte Mitarbeiter/Admin.";return;}
 var id=el("careChild").value;state.selectedChild=id;
 state.careInfo[id]={living:el("careLiving").value,facility:el("careFacility").value.trim(),contact:el("careContact").value.trim(),phone:el("carePhone").value.trim(),pickup:el("carePickup").value.trim(),times:el("careTimes").value.trim(),visit:el("careVisit").value.trim(),photo:el("carePhoto").value,emergency:el("careEmergency").value.trim(),notes:el("careNotes").value.trim(),updatedBy:actorName(),updatedAt:today()};
 render();el("careInfo").textContent="Gespeichert. Nur berechtigte Mitarbeiter/Admin und zuständige Betreuer sehen diese Angaben.";
});

/* ===== Echtbetrieb-Vorbereitung: Supabase Auth, Push, Upload, Offline/PWA, Erinnerungen =====
   Ehrlich: Ohne bestätigte E-Mail, Freigabe (profiles.status=approved), VAPID-Schlüssel,
   Storage-Bucket und HTTPS-Hosting bleibt die App im Demo-/Fallback-Modus.
   Keine echten Kinderdaten ohne Datenschutz-/Einwilligungsklärung eintragen. */
var SUPA=(window.FELIX_SUPABASE_CONFIG||{});
var supaUrl=(SUPA.url||state.supabaseUrl||"").replace(/\/+$/,"");
var supaKey=SUPA.publishableKey||state.supabaseKey||"";
var SESSION_KEY="felixSupabaseSession",QUEUE_KEY="felixOfflineQueue",REMINDER_KEY="felixReminders";
function supaConfigured(){return !!(supaUrl&&supaKey);}
function getSession(){try{return JSON.parse(localStorage.getItem(SESSION_KEY)||"null");}catch(e){return null;}}
function setSession(s){try{if(s)localStorage.setItem(SESSION_KEY,JSON.stringify(s));else localStorage.removeItem(SESSION_KEY);}catch(e){}updateSupaStatus();}
function authHeaders(extra){var s=getSession();var h={"apikey":supaKey,"Content-Type":"application/json"};if(s&&s.access_token)h["Authorization"]="Bearer "+s.access_token;if(extra)for(var k in extra)h[k]=extra[k];return h;}
function supaFetch(path,opts){opts=opts||{};opts.headers=authHeaders(opts.headers);return fetch(supaUrl+path,opts);}
function queueLoad(){try{return JSON.parse(localStorage.getItem(QUEUE_KEY)||"[]");}catch(e){return[];}}
function queueSave(q){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(q));}catch(e){}updateOnlineBadge();}
function queueAdd(item){var q=queueLoad();item.at=new Date().toISOString();q.push(item);queueSave(q);return q.length;}
function updateOnlineBadge(){
 var b=el("onlineBadge");if(b)b.textContent=navigator.onLine?"🟢 Online":"🔴 Offline – Änderungen werden vorgemerkt";
 var q=el("queueInfo");if(q){var n=queueLoad().length;q.textContent=n?("⏳ "+n+" Eintrag/Einträge in der Offline-Warteschlange. Sie werden bei Verbindung und Supabase-Login gesendet."):"Keine Einträge in der Offline-Warteschlange.";}
}
function updateSupaStatus(){
 var s=getSession(),box=el("supaStatus");if(!box)return;
 if(!supaConfigured()){box.textContent="Supabase nicht konfiguriert (config.js). Demo-Modus aktiv.";return;}
 if(s&&s.user){box.textContent="☁️ Supabase-Session: "+(s.user.email||s.user.id)+" · Profil: "+(s.profileStatus||"pending – Freigabe durch Admin nötig")+(s.profileStatus==="approved"?" · Rolle: "+roleName(s.profileRole||state.role):" · Bis zur Freigabe keine Mitarbeiter-Rechte, Demo-Ansicht bleibt.");}
 else box.textContent="☁️ Supabase verbunden vorbereitet ("+supaUrl.replace("https://","")+"). Noch nicht eingeloggt. Demo-Login unten bleibt als Fallback.";
}
async function supaError(res){try{var d=await res.json();return d.msg||d.message||d.error_description||d.error||("HTTP "+res.status);}catch(e){return "HTTP "+res.status;}}
async function ensureProfile(user,meta){
 /* Profil pending anlegen/lesen. RLS kann Insert ablehnen, bis supabase.sql
    (Trigger + Policies) im Projekt ausgeführt ist – dann ehrlich melden. */
 meta=meta||{};
 try{
  var r=await supaFetch("/rest/v1/profiles?id=eq."+encodeURIComponent(user.id)+"&select=id,display_name,role,status");
  if(r.ok){var rows=await r.json();if(rows.length)return rows[0];}
  var body={id:user.id,display_name:meta.display_name||(user.user_metadata&&user.user_metadata.display_name)||user.email||"Felix Nutzer",role:meta.role||(user.user_metadata&&user.user_metadata.role)||"eltern",status:"pending"};
  var ins=await supaFetch("/rest/v1/profiles",{method:"POST",headers:{"Prefer":"return=representation"},body:JSON.stringify(body)});
  if(ins.ok){var created=await ins.json();return created[0]||body;}
  return {status:"pending",role:body.role,note:"Profil konnte noch nicht gespeichert werden ("+await supaError(ins)+"). Bitte supabase.sql ausführen."};
 }catch(e){return {status:"pending",role:meta.role||"eltern",note:"Offline: Profil wird nach Verbindung angelegt."};}
}
async function applySession(data,meta){
 var s={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+((data.expires_in||3600)*1000),user:data.user};
 setSession(s);
 var profile=await ensureProfile(data.user,meta);
 s.profileStatus=profile.status||"pending";s.profileRole=profile.role||"eltern";setSession(s);
 if(s.profileStatus==="approved"){state.role=s.profileRole;render();}
 return profile;
}
async function refreshSession(){
 var s=getSession();if(!s||!s.refresh_token||!supaConfigured())return null;
 if(s.expires_at&&s.expires_at>Date.now()+60000)return s;
 try{
  var r=await fetch(supaUrl+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{"apikey":supaKey,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:s.refresh_token})});
  if(!r.ok){setSession(null);return null;}
  var d=await r.json();await applySession(d,{});return getSession();
 }catch(e){return s;}
}
function validEmail(v){return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);}
async function supaRegister(){
 var name=el("regName").value.trim(),email=el("regId").value.trim().toLowerCase(),role=el("regRole").value,age=Number(el("regAge").value||0),p1=el("regPassword").value,p2=el("regPassword2").value;
 if(!supaConfigured()){el("authInfo").textContent="Supabase nicht konfiguriert. Bitte Demo-Registrierung nutzen.";return;}
 if(!name||!validEmail(email)){el("authInfo").textContent="Für Supabase bitte Name und echte E-Mail-Adresse eingeben (kein Benutzername).";return;}
 if(role==="kind"&&age<11){el("authInfo").textContent="Kinderkonto erst ab 11 Jahren. Jüngere Kinder nur über Elternkonto.";return;}
 if(p1.length<8){el("authInfo").textContent="Passwort mindestens 8 Zeichen.";return;}
 if(p1!==p2){el("authInfo").textContent="Passwörter stimmen nicht überein.";return;}
 if(!navigator.onLine){el("authInfo").textContent="Offline: Supabase-Registrierung geht erst mit Internet. Demo-Registrierung ist als Fallback möglich.";return;}
 el("authInfo").textContent="Supabase-Registrierung läuft…";
 try{
  var r=await fetch(supaUrl+"/auth/v1/signup",{method:"POST",headers:{"apikey":supaKey,"Content-Type":"application/json"},body:JSON.stringify({email:email,password:p1,data:{display_name:name,role:role,status:"pending"}})});
  if(!r.ok){el("authInfo").textContent="Supabase-Registrierung fehlgeschlagen: "+await supaError(r);return;}
  var d=await r.json();el("regPassword").value="";el("regPassword2").value="";
  if(d.access_token&&d.user){var prof=await applySession(d,{display_name:name,role:role});el("authInfo").textContent="Supabase-Konto erstellt. Profil-Status: pending – ein Admin (Dustin/Felix/Sybila) muss freigeben."+(prof.note?" "+prof.note:"");}
  else el("authInfo").textContent="Supabase-Konto erstellt. Bitte E-Mail bestätigen (Link im Postfach), danach einloggen. Profil startet als pending und braucht Admin-Freigabe.";
 }catch(e){el("authInfo").textContent="Keine Verbindung zu Supabase. Demo-Registrierung ist als Fallback möglich.";}
 updateSupaStatus();
}
async function supaLogin(){
 var email=el("loginId").value.trim().toLowerCase(),p=el("loginPassword").value;
 if(!supaConfigured()){el("authInfo").textContent="Supabase nicht konfiguriert. Bitte Demo-Login nutzen.";return;}
 if(!validEmail(email)){el("authInfo").textContent="Für Supabase bitte E-Mail-Adresse eingeben. Benutzername geht nur im Demo-Login.";return;}
 if(!navigator.onLine){el("authInfo").textContent="Offline: Supabase-Login geht erst mit Internet. Demo-Login ist als Fallback möglich.";return;}
 el("authInfo").textContent="Supabase-Login läuft…";
 try{
  var r=await fetch(supaUrl+"/auth/v1/token?grant_type=password",{method:"POST",headers:{"apikey":supaKey,"Content-Type":"application/json"},body:JSON.stringify({email:email,password:p})});
  if(!r.ok){var msg=await supaError(r);el("authInfo").textContent="Supabase-Login fehlgeschlagen: "+msg+(msg.toLowerCase().indexOf("confirm")>=0?" Bitte zuerst E-Mail bestätigen.":"");return;}
  var d=await r.json();el("loginPassword").value="";
  var prof=await applySession(d,{});
  el("authInfo").textContent=prof.status==="approved"?("Supabase-Login erfolgreich. Rolle: "+roleName(prof.role)+"."):("Supabase-Login erfolgreich, aber Profil noch pending. Admin-Freigabe nötig, bis dahin Demo-Ansicht ohne Mitarbeiter-Rechte.");
  flushQueue();
 }catch(e){el("authInfo").textContent="Keine Verbindung zu Supabase. Demo-Login ist als Fallback möglich.";}
 updateSupaStatus();
}
async function supaLogout(){
 var s=getSession();
 if(s&&supaConfigured()&&navigator.onLine){try{await supaFetch("/auth/v1/logout",{method:"POST"});}catch(e){}}
 setSession(null);el("authInfo").textContent="Supabase-Logout erfolgreich. Demo-Ansicht bleibt.";
}
async function supaReset(){
 var email=(el("loginId").value||el("regId").value||"").trim().toLowerCase();
 if(!validEmail(email)){el("authInfo").textContent="Für Passwort-Reset bitte oben die E-Mail-Adresse eintragen.";return;}
 if(!supaConfigured()||!navigator.onLine){el("authInfo").textContent="Passwort-Reset braucht Supabase und Internet.";return;}
 try{
  var r=await fetch(supaUrl+"/auth/v1/recover",{method:"POST",headers:{"apikey":supaKey,"Content-Type":"application/json"},body:JSON.stringify({email:email})});
  el("authInfo").textContent=r.ok?"Reset-Link per E-Mail gesendet (falls Konto existiert).":"Reset fehlgeschlagen: "+await supaError(r);
 }catch(e){el("authInfo").textContent="Keine Verbindung zu Supabase.";}
}
/* --- Offline-Warteschlange senden --- */
async function flushQueue(){
 if(!navigator.onLine||!supaConfigured()){updateOnlineBadge();return;}
 var s=await refreshSession();if(!s){updateOnlineBadge();return;}
 var q=queueLoad(),rest=[];
 for(var i=0;i<q.length;i++){
  var item=q[i],ok=false;
  try{
   if(item.type==="push_subscription"){
    var r1=await supaFetch("/rest/v1/push_subscriptions?on_conflict=profile_id,endpoint",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates"},body:JSON.stringify({profile_id:s.user.id,endpoint:item.payload.endpoint,p256dh:item.payload.p256dh||null,auth:item.payload.auth||null,enabled:true})});
    ok=r1.ok;
   }else if(item.type==="media"){
    ok=await uploadMediaItem(item.payload,s);
   }else if(item.type==="reminder"){
    var r2=await supaFetch("/rest/v1/reminders",{method:"POST",body:JSON.stringify({profile_id:s.user.id,title:item.payload.title,remind_at:item.payload.remindAt})});
    ok=r2.ok;
   }
  }catch(e){ok=false;}
  if(!ok)rest.push(item);
 }
 queueSave(rest);
 if(q.length&&!rest.length&&el("queueInfo"))el("queueInfo").textContent="✅ Offline-Warteschlange gesendet.";
}
/* --- Push --- */
function urlBase64ToUint8Array(base64String){
 var padding="=".repeat((4-base64String.length%4)%4);
 var base64=(base64String+padding).replace(/-/g,"+").replace(/_/g,"/");
 var raw=window.atob(base64),out=new Uint8Array(raw.length);
 for(var i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}
function subPayload(sub){
 var j=sub.toJSON?sub.toJSON():sub;
 return {endpoint:j.endpoint,p256dh:j.keys?j.keys.p256dh:null,auth:j.keys?j.keys.auth:null};
}
async function savePushSubscription(sub){
 var payload=subPayload(sub),s=getSession();
 if(s&&supaConfigured()&&navigator.onLine){
  var r=await supaFetch("/rest/v1/push_subscriptions?on_conflict=profile_id,endpoint",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates"},body:JSON.stringify({profile_id:s.user.id,endpoint:payload.endpoint,p256dh:payload.p256dh,auth:payload.auth,enabled:true})});
  if(r.ok)return "Push-Abo in Supabase gespeichert (push_subscriptions). Senden braucht noch einen Push-Server mit VAPID-Privatschlüssel.";
  queueAdd({type:"push_subscription",payload:payload});
  return "Push-Abo erstellt, Supabase-Speichern fehlgeschlagen ("+await supaError(r)+") – in Warteschlange vorgemerkt.";
 }
 queueAdd({type:"push_subscription",payload:payload});
 return "Push-Abo erstellt und lokal vorgemerkt. Nach Supabase-Login wird es in push_subscriptions gespeichert.";
}
async function enablePush(){
 var info=el("pushInfo");
 if(!("Notification" in window)||!("serviceWorker" in navigator)||!("PushManager" in window)){info.textContent="Push wird von diesem Browser/Gerät nicht unterstützt. Lokale Erinnerungen gehen trotzdem.";return;}
 var perm=await Notification.requestPermission();
 if(perm!=="granted"){info.textContent="Benachrichtigungen nicht erlaubt. Push bleibt aus.";return;}
 state.push=true;el("pushToggle").checked=true;save();
 var reg=await registerServiceWorker();
 if(!reg){info.textContent="Benachrichtigungen erlaubt, aber kein Service Worker (App muss über HTTPS/Hosting laufen, nicht als einzelne Datei). Lokale Test-Benachrichtigung geht.";return;}
 var vapid=SUPA.vapidPublicKey||"";
 if(!vapid){info.textContent="✅ Benachrichtigungen erlaubt und Service Worker aktiv. Echtes Push ist vorbereitet, aber noch kein VAPID-Public-Key in config.js eingetragen – ohne ihn kein Push-Abo und kein Versand.";return;}
 try{
  var sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(vapid)});
  info.textContent="✅ "+await savePushSubscription(sub);
 }catch(e){info.textContent="Push-Abo fehlgeschlagen: "+e.message;}
}
/* --- Service Worker / PWA --- */
var swRegistration=null;
async function registerServiceWorker(){
 if(!("serviceWorker" in navigator))return null;
 if(location.protocol!=="https:"&&location.hostname!=="localhost"&&location.hostname!=="127.0.0.1")return null;
 try{swRegistration=await navigator.serviceWorker.register("sw.js");return swRegistration;}catch(e){return null;}
}
var deferredInstall=null;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferredInstall=e;["installBtn","installBtn2"].forEach(function(id){var b=el(id);if(b){b.hidden=false;b.disabled=false;b.textContent="📲 App jetzt installieren";}});var i=el("installInfo");if(i)i.textContent="✅ Installation ist möglich. Tippe auf „App jetzt installieren“.";});
window.addEventListener("appinstalled",function(){deferredInstall=null;["installBtn","installBtn2"].forEach(function(id){var b=el(id);if(b){b.hidden=false;b.disabled=false;b.textContent="✅ App installiert";}});var i=el("installInfo");if(i)i.textContent="✅ App installiert. Du kannst sie vom Startbildschirm öffnen.";});
/* --- Medien-Upload --- */
function mediaPreview(){
 var file=el("mediaFile").files[0],box=el("mediaPreview");if(!box)return;
 box.innerHTML="";
 if(!file)return;
 var url=URL.createObjectURL(file);
 if(file.type.indexOf("video")===0)box.innerHTML='<video controls playsinline src="'+url+'"></video>';
 else if(file.type.indexOf("image")===0)box.innerHTML='<img alt="Vorschau" style="max-width:100%;border-radius:16px" src="'+url+'">';
 box.innerHTML+='<p class="small">'+esc(file.name)+' · '+Math.round(file.size/1024)+' KB · Vorschau nur auf diesem Gerät</p>';
}
function fileToDataUrl(file){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsDataURL(file);});}
async function uploadMediaItem(payload,s){
 /* payload: {title,kind,permission,fileName,fileType,dataUrl} */
 var bucket=SUPA.storageBucket||"media";
 var path=s.user.id+"/"+Date.now()+"-"+payload.fileName.replace(/[^\w.\-]+/g,"_");
 var blob=await (await fetch(payload.dataUrl)).blob();
 var up=await fetch(supaUrl+"/storage/v1/object/"+bucket+"/"+path,{method:"POST",headers:{"apikey":supaKey,"Authorization":"Bearer "+s.access_token,"Content-Type":payload.fileType||"application/octet-stream","x-upsert":"false"},body:blob});
 if(!up.ok)return false;
 var ins=await supaFetch("/rest/v1/media",{method:"POST",body:JSON.stringify({title:payload.title,kind:payload.kind,storage_path:path,photo_permission_confirmed:!!payload.permission,status:"pending",uploaded_by:s.user.id})});
 return ins.ok;
}
async function uploadMedia(){
 var file=el("mediaFile").files[0],title=el("mediaTitle").value.trim()||(file?file.name:"");
 if(!file){el("mediaInfo").textContent="Bitte zuerst Foto/Video auswählen.";return;}
 if(!el("mediaPermission").checked){el("mediaInfo").textContent="Upload nur mit Fotoerlaubnis für alle sichtbaren Kinder.";return;}
 if(file.size>20*1024*1024){el("mediaInfo").textContent="Datei zu groß (max. 20 MB in dieser Vorbereitung).";return;}
 var payload={title:title,kind:file.type.indexOf("video")===0?"Video":"Foto",permission:true,fileName:file.name,fileType:file.type,dataUrl:await fileToDataUrl(file)};
 var s=await refreshSession();
 if(s&&supaConfigured()&&navigator.onLine){
  el("mediaInfo").textContent="Upload zu Supabase Storage läuft…";
  var ok=false;try{ok=await uploadMediaItem(payload,s);}catch(e){ok=false;}
  if(ok){state.media.push({id:Date.now(),title:title,kind:payload.kind,status:"pending",permission:true});render();el("mediaInfo").textContent="✅ Hochgeladen (Bucket „"+(SUPA.storageBucket||"media")+"“), Status pending. Sichtbar erst nach Mitarbeiter-Freigabe.";return;}
  queueAdd({type:"media",payload:payload});
  el("mediaInfo").textContent="Upload fehlgeschlagen (Bucket/RLS in Supabase prüfen, supabase.sql ausführen). Datei in Offline-Warteschlange vorgemerkt.";
  return;
 }
 if(file.size>2*1024*1024){el("mediaInfo").textContent="Offline/Demo: Dateien über 2 MB werden nicht lokal vorgemerkt. Bitte mit Internet und Supabase-Login hochladen.";return;}
 queueAdd({type:"media",payload:payload});
 state.media.push({id:Date.now(),title:title,kind:payload.kind,status:"pending",permission:true});render();
 el("mediaInfo").textContent="Lokal vorgemerkt (Demo/Offline). Echter Upload erfolgt nach Supabase-Login mit Internet, danach Mitarbeiter-Freigabe.";
}
/* --- Erinnerungen --- */
function remindersLoad(){
 try{var r=JSON.parse(localStorage.getItem(REMINDER_KEY)||"null");if(Array.isArray(r))return r;}catch(e){}
 var seedR=[
  {id:"lichterfest-1d",title:"Morgen: Lichterfest 15:00–18:00 Uhr",at:"2026-12-28T15:00",done:false,auto:true},
  {id:"lichterfest-1h",title:"In 1 Stunde: Lichterfest 15:00 Uhr",at:"2026-12-29T14:00",done:false,auto:true},
  {id:"neustart-1d",title:"Morgen: Neustart Offene Tür 15:00–18:00 Uhr",at:"2027-01-05T15:00",done:false,auto:true},
  {id:"neustart-1h",title:"In 1 Stunde: Neustart Offene Tür 15:00 Uhr",at:"2027-01-06T14:00",done:false,auto:true}
 ];
 try{localStorage.setItem(REMINDER_KEY,JSON.stringify(seedR));}catch(e){}
 return seedR;
}
function remindersSave(r){try{localStorage.setItem(REMINDER_KEY,JSON.stringify(r));}catch(e){}}
function renderReminders(){
 var box=el("reminderList");if(!box)return;
 var list=remindersLoad().slice().sort(function(a,b){return a.at<b.at?-1:1;});
 box.innerHTML=list.length?list.map(function(r){
  var when=new Date(r.at).toLocaleString("de-DE",{weekday:"short",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
  return '<div class="event">'+(r.done?"✅":"⏰")+' <b>'+esc(r.title)+'</b><br><span class="small">'+esc(when)+(r.auto?" · automatisch (1 Tag / 1 Stunde vorher)":"")+'</span> <button class="grey" data-reminder-del="'+esc(r.id)+'">Löschen</button></div>';
 }).join(""):'<p class="small">Keine Erinnerungen.</p>';
}
async function notifyLocal(title,body){
 if(!("Notification" in window)||Notification.permission!=="granted")return false;
 var reg=swRegistration||await registerServiceWorker();
 if(reg&&reg.showNotification){await reg.showNotification(title,{body:body,icon:"icon-192.png",badge:"icon-192.png",tag:"felix-reminder"});return true;}
 new Notification(title,{body:body});return true;
}
function checkReminders(){
 var list=remindersLoad(),now=Date.now(),changed=false;
 list.forEach(function(r){
  if(!r.done&&new Date(r.at).getTime()<=now){
   r.done=true;changed=true;
   notifyLocal("Felix Kids Club ⏰",r.title);
   var info=el("reminderInfo");if(info)info.textContent="⏰ Erinnerung: "+r.title;
  }
 });
 if(changed){remindersSave(list);renderReminders();}
}
function addReminder(){
 var title=el("reminderTitle").value.trim(),at=el("reminderAt").value;
 if(!title||!at){el("reminderInfo").textContent="Bitte Titel und Zeitpunkt eingeben.";return;}
 var list=remindersLoad();list.push({id:"rem-"+Date.now(),title:title,at:at,done:false});remindersSave(list);
 el("reminderTitle").value="";renderReminders();
 el("reminderInfo").textContent="Erinnerung gespeichert. Sie meldet sich, wenn die App offen ist oder Benachrichtigungen erlaubt sind.";
 var s=getSession();
 if(s&&supaConfigured()&&navigator.onLine){supaFetch("/rest/v1/reminders",{method:"POST",body:JSON.stringify({profile_id:s.user.id,title:title,remind_at:new Date(at).toISOString()})}).catch(function(){});}
 else queueAdd({type:"reminder",payload:{title:title,remindAt:new Date(at).toISOString()}});
}
/* --- Verdrahtung --- */
if(el("supaLoginBtn"))el("supaLoginBtn").addEventListener("click",supaLogin);
if(el("supaRegisterBtn"))el("supaRegisterBtn").addEventListener("click",supaRegister);
if(el("supaLogoutBtn"))el("supaLogoutBtn").addEventListener("click",supaLogout);
if(el("supaResetBtn"))el("supaResetBtn").addEventListener("click",supaReset);
if(el("pushSubscribeBtn"))el("pushSubscribeBtn").addEventListener("click",enablePush);
if(el("mediaFile"))el("mediaFile").addEventListener("change",mediaPreview);
if(el("mediaUploadBtn"))el("mediaUploadBtn").addEventListener("click",uploadMedia);
if(el("reminderBtn"))el("reminderBtn").addEventListener("click",addReminder);
if(el("reminderPermissionBtn"))el("reminderPermissionBtn").addEventListener("click",async function(){
 if(!("Notification" in window)){el("reminderInfo").textContent="Dieser Browser unterstützt keine Benachrichtigungen.";return;}
 var p=await Notification.requestPermission();
 el("reminderInfo").textContent=p==="granted"?"✅ Benachrichtigungen erlaubt. Erinnerungen können sich melden.":"Benachrichtigungen nicht erlaubt. Erinnerungen werden nur in der App angezeigt.";
 if(p==="granted")notifyLocal("Felix Kids Club","Erinnerungen sind aktiv. ⏰");
});
document.addEventListener("click",function(e){
 var id=e.target&&e.target.getAttribute?e.target.getAttribute("data-reminder-del"):null;
 if(id){remindersSave(remindersLoad().filter(function(r){return r.id!==id;}));renderReminders();}
});
function installHelpText(){
 var ua=navigator.userAgent||"";
 if(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)return "✅ Die App läuft bereits installiert vom Startbildschirm.";
 if(/WhatsApp/i.test(ua))return "Du bist gerade in WhatsApp. Bitte den Link in Chrome (Android) oder Safari (iPhone) öffnen, dann die Anleitung unten nutzen. Echte Installation erst mit HTTPS-Link.";
 if(location.protocol==="file:")return "Du hast die einzelne HTML-Datei geöffnet. Echte Installation geht erst mit HTTPS-Link. Anleitung: Android Chrome ⋮ > App installieren / Zum Startbildschirm; iPhone Safari Teilen > Zum Home-Bildschirm.";
 if(location.protocol!=="https:"&&location.hostname!=="localhost"&&location.hostname!=="127.0.0.1")return "Kein HTTPS-Link: Der Browser bietet keine echte Installation an. Anleitung unten nutzen oder App-Datei herunterladen. Echte Installation erst mit HTTPS-Link.";
 return "Der Browser hat kein Installationsfenster angeboten. Bitte Anleitung unten nutzen: Android Chrome ⋮ > App installieren / Zum Startbildschirm; iPhone Safari Teilen > Zum Home-Bildschirm.";
}
function showInstallHelp(){
 show("settingsView");
 var card=el("installCard"),info=el("installInfo");
 if(info)info.textContent=installHelpText();
 if(card&&card.scrollIntoView)setTimeout(function(){card.scrollIntoView({behavior:"smooth",block:"start"});},50);
}
async function handleInstallClick(){
 if(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches){showInstallHelp();return;}
 if(deferredInstall){
  try{
   deferredInstall.prompt();
   var choice=await deferredInstall.userChoice;
   deferredInstall=null;
   ["installBtn","installBtn2"].forEach(function(id){var b=el(id);if(b){b.hidden=false;b.disabled=false;b.textContent="📲 App herunterladen / installieren";}});
   if(choice.outcome==="accepted"){var i=el("installInfo");if(i)i.textContent="✅ Installation gestartet.";return;}
  }catch(e){}
 }
 showInstallHelp();
}
["installBtn","installBtn2"].forEach(function(id){var b=el(id);if(b)b.addEventListener("click",handleInstallClick);});
async function blobToDataUrl(blob){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsDataURL(blob);});}
async function currentAppHtml(){
 var clone=document.documentElement.cloneNode(true);
 // Externe Dateien der Quellversion nach Moeglichkeit einbetten, damit die heruntergeladene HTML allein laeuft.
 var links=clone.querySelectorAll('link[rel="stylesheet"][href]');
 for(var i=0;i<links.length;i++){
  try{var css=await (await fetch(links[i].getAttribute("href"))).text();var style=document.createElement("style");style.textContent=css;links[i].replaceWith(style);}catch(e){}
 }
 var scripts=clone.querySelectorAll('script[src]');
 for(var j=0;j<scripts.length;j++){
  try{var code=await (await fetch(scripts[j].getAttribute("src"))).text();var sc=document.createElement("script");sc.textContent=code.replace(/<\/script/gi,"<\\/script");scripts[j].replaceWith(sc);}catch(e){}
 }
 var imgs=clone.querySelectorAll('img[src]');
 for(var k=0;k<imgs.length;k++){
  var src=imgs[k].getAttribute("src");
  if(src&&src.indexOf("data:")!==0){try{imgs[k].setAttribute("src",await blobToDataUrl(await (await fetch(src)).blob()));}catch(e){}}
 }
 clone.querySelectorAll('link[rel="manifest"],link[rel="icon"],link[rel="apple-touch-icon"]').forEach(function(n){if((n.getAttribute("href")||"").indexOf("data:")!==0)n.remove();});
 return "<!doctype html>\n"+clone.outerHTML;
}
async function handleDownloadApp(){
 var info=el("installInfo");
 try{
  if(info)info.textContent="App-Datei wird erstellt …";
  var html=await currentAppHtml();
  download("felix-club-app.html",html,"text/html;charset=utf-8");
  if(info)info.textContent="⬇️ App-Datei heruntergeladen: felix-club-app.html. In WhatsApp ggf. in Dateien/Downloads öffnen und mit Chrome öffnen. Echte Installation erst mit HTTPS-Link (Anleitung oben).";
 }catch(e){
  showInstallHelp();
  if(info)info.textContent="Download wurde vom Browser/WhatsApp blockiert. Bitte Link in Chrome (Android) oder Safari (iPhone) öffnen und dort „App-Datei herunterladen“ tippen. Echte Installation erst mit HTTPS-Link.";
 }
}
["downloadAppBtn","downloadAppBtn2"].forEach(function(id){var b=el(id);if(b)b.addEventListener("click",handleDownloadApp);});
window.addEventListener("online",function(){updateOnlineBadge();flushQueue();});
window.addEventListener("offline",updateOnlineBadge);
updateOnlineBadge();updateSupaStatus();renderReminders();checkReminders();
setInterval(checkReminders,30000);
refreshSession().then(function(){updateSupaStatus();flushQueue();});
registerServiceWorker().then(function(reg){
 var i=el("installInfo");
 if(i&&!deferredInstall)i.textContent=(reg?"Offline-Modus aktiv (Service Worker). ":"")+installHelpText();
});

render();
})();
