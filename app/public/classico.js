'use strict';
let lastCard=null;
const detail=$('#project-detail');
function showDetail(key,trigger,section){
  lastCard=trigger;section.after(detail);openItem(key);
}
$('.detail-close').onclick=()=>{detail.hidden=true;if(lastCard)lastCard.focus();else document.getElementById(activeRoom)?.scrollIntoView();};
$('#portfolio-note').textContent=PORTFOLIO_NOTE;

const siteExamples = [...SITE_EXAMPLES, {
  name: 'NOAHRBEEF', art: 'street', description: 'Un negozio online per scoprire la collezione streetwear del marchio.'
}];
const siteTypes = {spazio: 'Landing page', balance: 'Landing page', berti: 'Pagina personale', coachsite: 'Coaching', street: 'E-commerce'};
function previewSite(example) {
  startSheet(example.name, siteTypes[example.art], example.art);
  node('p', example.description);
  if (example.url) link('Visita il sito ↗', example.url, panel, true);
}
for (const example of siteExamples) {
  const button = node('button', '', $('#site-options'), 'site-tile');
  button.id = 'sito-' + example.art;
  button.setAttribute('aria-label', 'Guarda il sito di ' + example.name);
  const image = node('img', '', button);
  image.src = imageOf(example.art);
  image.alt = '';
  image.loading = 'lazy';
  const caption = node('span', '', button, 'site-caption');
  node('strong', example.name, caption);
  node('small', siteTypes[example.art], caption);
  button.onclick = () => previewSite(example);
}

for(const id of ['social','fzero','sport','banda']){
  const e=ITEMS[id],entry=node('article','',$('#project-rows'),'project-row');entry.id='lavoro-'+id;entry.tabIndex=-1;
  const img=node('img','',entry);img.src=imageOf(e.art);img.loading='lazy';img.alt='';
  const body=node('div','',entry);node('h4',e.name,body);node('p',e.body,body);
  if(e.url)link(e.action+' ↗',e.url,body,true,'project-link');
  if(id==='social')link('Chiedi di AttilaSocial ↗',whatsappFor(e.name),body,true,'project-link');
}
$('#manage-contact').onclick=()=>contact('un gestionale su misura');
SERVICES.forEach(([name,desc],index)=>{
  const card=node('button','',$('#service-list'),'solution-card');
  const img=node('img','',card);
  img.src=imageOf(SERVICE_DETAILS[index].art);img.alt='';img.loading='lazy';
  const copy=node('span','',card,'solution-copy');
  node('strong',name,copy);node('span',desc,copy);node('b','Scopri il servizio →',copy);
  card.onclick=()=>openService(index);
});
$('#course').onclick=()=>showDetail('corsi',$('#course'),$('#web'));
for(const [id,title,note] of [['frigo','Frigo e lista della spesa','Segna cosa hai e cosa ricomprare.'],['conti','I miei abbonamenti','Guarda insieme le spese ricorrenti.'],['prompt','Riordina i tuoi appunti','Copia la richiesta pronta per ChatGPT.']]){
  const b=node('button','',$('#gifts'),'gift-option');
  node('strong',title,b);node('span',note,b);b.onclick=()=>showDetail(id,b,$('#tools'));
}
$('#talk').href=whatsappFor('Il mio progetto');$('#email-contact').onclick=()=>contact();
const panels=[...document.querySelectorAll('#projects,#web,#tools')];
const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){activeRoom=e.target.id;setSwitch();}},{rootMargin:'-10% 0px -50% 0px'});panels.forEach(p=>observer.observe(p));

const requestedItem=param('item');
const rawItem = new URLSearchParams(location.search).get('item');
const legacyArt = {noahr:'street',spazio:'spazio',berti:'berti',coach:'coachsite'};
const exampleButton = document.getElementById('sito-' + legacyArt[rawItem]);
const entry = document.getElementById('lavoro-' + requestedItem);
if(exampleButton || entry){
  activeRoom='projects';currentItem=exampleButton ? 'landing' : requestedItem;setSwitch();
  const destination=exampleButton || entry;destination.focus({preventScroll:true});destination.scrollIntoView({block:'start'});
}else if(ITEMS[requestedItem]){
  activeRoom=roomOf(requestedItem);const section=document.getElementById(activeRoom);showDetail(requestedItem,null,section);
}else if(ROOMS[param('room')]&&param('room')!=='lobby'){activeRoom=param('room');document.getElementById(activeRoom).scrollIntoView();}
if(param('contatto'))contact(param('contatto'));

