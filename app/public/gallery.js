'use strict';
const $=s=>document.querySelector(s),sheet=$('#sheet'),dialogPanel=$('#panel');
let panel=dialogPanel;
const inTour=Boolean($('#world'));
let activeRoom='lobby',currentItem='',navigate=null,closeOrigin=null;
function node(tag,text,parent=panel,cls=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
}
function startSheet(title,tag,art,inline=false){
  panel=inline ? $('#project-detail-body') : dialogPanel;
  panel.replaceChildren();
  if(art){const img=node('img','',panel,'hero');img.src=imageOf(art);img.alt='';}
  node('small',tag);node('h2',title).id=inline?'project-detail-title':'dialogTitle';
  if(inline){const detail=$('#project-detail');detail.hidden=false;detail.scrollIntoView({block:'start'});$('#project-detail-title').tabIndex=-1;$('#project-detail-title').focus({preventScroll:true});return;}
  if(!sheet.open){closeOrigin=document.activeElement;sheet.showModal();}
  sheet.scrollTop=0;
}
function row(title,fn,art,parent=panel){
  const button=node('button','',parent,'item');button.setAttribute('aria-label',title);
  if(art){const img=node('img','',button);img.src=imageOf(art);img.alt='';}
  node('span',title,button);button.onclick=fn;return button;
}
function link(text,url,parent=panel,external=false,cls='cta'){
  const a=node('a',text,parent,cls);a.href=url;
  if(external){a.target='_blank';a.rel='noopener noreferrer';}return a;
}
function switchURL(key=currentItem,room=activeRoom){
  const destination = key ? roomOf(key) : room;
  return inTour ? 'classico.html'+(destination==='lobby'?'':'#'+destination) : pageURL('index.html',{room:destination==='lobby'?'':destination});
}
function setSwitch(){const s=$('#switch');if(s)s.href=switchURL();}
function contact(topic='Il mio progetto'){
  startSheet('Parliamone','ATTILA LAB');
  node('p',topic==='Il mio progetto'?'Raccontami la tua idea: che attività hai e cosa vorresti far fare a chi visita il sito?':'Parliamo di '+topic+'. Raccontami cosa ti piacerebbe realizzare.');
  link('Scrivimi su WhatsApp ↗',whatsappFor(topic),panel,true);
  const alternative=node('details','',panel,'film-details');
  node('summary','Preferisco scrivere via email',alternative);
  const form=node('form','',alternative,'request');
  function field(title,tag,type,initial=''){
    const label=node('label',title,form),el=node(tag,'',label);if(type)el.type=type;el.required=true;el.value=initial;return el;
  }
  const name=field('Il tuo nome','input','text'),email=field('La tua email','input','email');
  name.autocomplete='name';email.autocomplete='email';
  const msg=field('Il tuo messaggio','textarea',null,'Ciao Attila Lab, mi interessa '+topic.toLowerCase()+'. ');
  const publicSite=location.protocol==='https:'&&['www.attila-lab.net','attila-lab.net'].includes(location.hostname);
  const privacy=node('label','',form,'privacy');const tick=node('input','',privacy);tick.type='checkbox';tick.required=true;
  const note=node('span','Ho letto la ',privacy);link('privacy policy','https://www.attila-lab.net/privacy-policy',note,true,'textlink');
  const submit=node('button',publicSite?'Invia messaggio':'Prepara la mia email',form,'cta');submit.type='submit';
  const feedback=node('p','',form);feedback.setAttribute('role','status');
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!name.value.trim()||!msg.value.trim()){feedback.textContent='Scrivi il nome e un breve messaggio.';return;}
    if(!publicSite){location.href='mailto:attila.lab@hotmail.com?subject='+encodeURIComponent('Attila Lab · '+topic)+'&body='+encodeURIComponent(msg.value+'\n\n'+name.value+'\n'+email.value);feedback.textContent='Completa l’invio nella tua app di posta.';return;}
    submit.disabled=true;
    try{await emailjs.send('service_pop8uae','template_83plbpm',{name:name.value,email:email.value,title:topic+' — '+msg.value,phone:'',time:new Date().toLocaleString('it-IT')},'l6vIjPkz4Hqffr9Os');form.reset();feedback.textContent='Richiesta inviata. Grazie per averci scritto.';}
    catch{feedback.textContent='Invio non riuscito. Riprova o usa il contatto email qui sotto.';}finally{submit.disabled=false;}
  };
  const direct=node('p','Oppure contattaci direttamente. ',panel,'direct');
  link('Email','mailto:attila.lab@hotmail.com',direct,false,'quiet');node('span',' · ',direct);link('Telefono','tel:+393518011635',direct,false,'quiet');
}
const captions={spazio:'La sede',spazio2:'L’assistenza',banda:'Mercato',brera:'Brera',roma:'Garbatella',street:'La collezione',capi:'Il capo',dettaglio:'Il dettaglio',berti:'Anteprima della landing',coach:'Coaching eFootball',coachsite:'La landing'};
function openItem(key){
 const e=ITEMS[key];if(!e)return;currentItem=key;setSwitch();
 const inline=Boolean($('#project-detail'));
 if(inline && sheet.open)sheet.close();
 startSheet(e.name,e.type,e.art,inline);node('p',e.body);
 if(key==='landing'){
   link('Visita la demo per ristoranti →','locale-3d.html',panel,false,'quiet');
   for(const example of SITE_EXAMPLES){
     const figure=node('figure','',panel,'site-example');
     const img=node('img','',figure);img.src=imageOf(example.art);img.alt='Anteprima del sito di '+example.name;img.loading='lazy';
     const caption=node('figcaption','',figure);node('h3',example.name,caption);node('p',example.description,caption);
     if(example.url)link('Visita il sito ↗',example.url,caption,true,'quiet');
   }
   link('Parliamo del tuo sito su WhatsApp ↗',whatsappFor('Siti e landing page su misura'),panel,true);
 }
 if(key==='studio'){
   node('h3','Il tuo sito a partire da 99 €');
   link('Raccontami la tua idea su WhatsApp ↗',whatsappFor('sito da 99 €'),panel,true);
 }
 if(e.list){const ul=node('ul','',panel,'work-list');e.list.forEach(v=>node('li',v,ul));}
 if(e.workflow){let idx=0;const box=node('section','',panel,'sample');node('small','PROVA CON DATI DI ESEMPIO',box);const state=node('h3',e.workflow[idx],box);const b=node('button','Passa alla fase successiva',box,'cta');b.onclick=()=>{idx=(idx+1)%e.workflow.length;state.textContent=e.workflow[idx];b.textContent=idx===e.workflow.length-1?'Ricomincia':'Passa alla fase successiva';};}
 if(e.services)SERVICES.forEach(([title],index)=>row(title,()=>openService(index),SERVICE_DETAILS[index].art));
 if(e.prompt){
  const box=node('section','',panel,'sample');node('small','UN ESEMPIO',box);
  node('p','«Mandare il preventivo venerdì. Chiedere prima le misure.»',box);
  const reveal=row('Guarda come si riordina',()=>{reveal.replaceWith(Object.assign(document.createElement('p'),{textContent:'1. Chiedere le misure.  2. Preparare il preventivo.  3. Inviarlo entro venerdì.'}));},null,box);
  const b=node('button','Copia il prompt',panel,'cta');b.onclick=async()=>{try{await navigator.clipboard.writeText(LAB_PROMPT);b.textContent='Copiato ✓';}catch{const t=node('textarea','',panel);t.value=LAB_PROMPT;t.select();b.textContent='Seleziona e copia il testo';}};
  link('Scarica il testo','regali/dagli-appunti-al-piano.txt',panel,false,'quiet').download='dagli-appunti-al-piano.txt';
 }
 if(e.url)link(e.action+' ↗',e.url,panel,true);
 if(e.topic)row('Chiedi programma e disponibilità',()=>contact(e.topic));

}
function exhibit(room,index){openItem(ROOMS[room].ids[index]);}
function showMap(){
 startSheet('Cosa vuoi vedere?','MENÙ DEL LAB');
 row('Esplora i nostri servizi',()=>openItem('servizi'),'studio');
 if(activeRoom!=='lobby'&&navigate)row('Torna all’ingresso',()=>{sheet.close();navigate('lobby');});
 for(const key of ['web','projects','tools']){
  const r=ROOMS[key];row(r.name,()=>{
    {startSheet(r.title,'SCEGLI COSA APRIRE');if(key==='projects')node('p',PORTFOLIO_NOTE);r.ids.forEach(k=>row(ITEMS[k].name,()=>openItem(k),ITEMS[k].art));}
  },r.art);
 }
 if(inTour&&!$('#lab').classList.contains('static-view'))row('Rivedi il benvenuto',()=>window.dispatchEvent(new Event('lab:welcome')));row('Come guidare Attila',guide);row('Parliamone',()=>contact());
 link('Privacy','https://www.attila-lab.net/privacy-policy',panel,true,'quiet');
}
if($('#map'))$('#map').onclick=showMap;
if($('#ask'))$('#ask').onclick=()=>contact();
function guide(){startSheet('Come esplorare','CON ATTILA');node('p','Tocca una porta per entrare con Attila. Nella stanza dei lavori, tocca un monitor per aprire il progetto. Usa le frecce per cambiare monitor e tocca il nome per aprirlo.');node('p','Trascina per guardarti intorno. Per camminare puoi usare il joystick sul telefono o le frecce sulla tastiera. Con “Ingresso” torni al punto di partenza.');}
$('.close').onclick=()=>sheet.close();sheet.addEventListener('close',()=>{dialogPanel.querySelectorAll('video').forEach(v=>v.pause());currentItem='';setSwitch();closeOrigin?.focus?.({preventScroll:true});});
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();}});



const SERVICE_DETAILS = [
 {art:'sports',example:'Una società sportiva pubblica il prossimo allenamento. Ogni famiglia trova sul telefono campo, orario e avvisi della propria squadra.',cta:'Parliamo della tua app',message:'Ciao Attila! Vorrei un’app per le persone che seguo. Posso raccontarti chi la userebbe e cosa dovrebbe farci?'},
 {art:'street',example:'Chi visita il tuo negozio sceglie un articolo, controlla le varianti e lo aggiunge al carrello. Definiamo insieme catalogo, pagamenti e consegne.',cta:'Progettiamo il tuo negozio',message:'Ciao Attila! Vorrei portare online il mio negozio. Ti racconto cosa vendo e come gestisco oggi gli ordini?'},
 {art:'magazzino',example:'Al banco entra una riparazione. Registri l’articolo, aggiorni lo stato e ritrovi la scheda quando il cliente richiama.',cta:'Raccontaci come lavori',message:'Ciao Attila! Vorrei riunire in un gestionale alcune cose che oggi tengo separate. Posso descriverti una mia giornata tipo?'},
 {art:'method',example:'Ricevi richieste da un modulo? Possiamo raccoglierle in un elenco e preparare una risposta che controlli tu prima dell’invio.',cta:'Mostraci un passaggio ripetitivo',message:'Ciao Attila! C’è un lavoro che ripeto spesso. Ti spiego da dove arrivano i dati e cosa faccio ogni volta?'},
 {art:'websites',example:'Una landing presenta la tua attività e porta chi è interessato a scriverti. Con un sito 3D puoi anche far visitare un ambiente prima di arrivare sul posto.',cta:'Parliamo del tuo sito',message:'Ciao Attila! Vorrei un sito per la mia attività. Ti racconto cosa dovrebbe poter fare chi lo visita?'},
 {art:'studio',example:'Hai un sito o uno strumento che usi già? Ci mostri il punto in cui ti blocchi e valutiamo con te cosa sistemare e come usarlo.',cta:'Spiegaci dove ti blocchi',message:'Ciao Attila! Uso già uno strumento ma mi blocco su un passaggio. Posso spiegarti quale?'}
];
function openService(index) {
  const [name, description] = SERVICES[index];
  const service = SERVICE_DETAILS[index];
  startSheet(name, 'SERVIZI ATTILA LAB', service.art);
  node('p', description);
  const example = node('section', '', panel, 'service-example');
  node('small', 'NELLA PRATICA', example);
  node('p', service.example, example);
  if (service.art === 'websites') link('Prova il ristorante a 360° →', 'locale-3d.html', panel, false, 'quiet');
  link(service.cta + ' ↗', whatsappURL(service.message), panel, true);
}
