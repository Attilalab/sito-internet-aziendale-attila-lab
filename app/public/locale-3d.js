'use strict';
const lens = document.querySelector('#lens');
const cube = document.querySelector('#cube');
const faces = {front:'rotateY(0deg)',right:'rotateY(-90deg)',back:'rotateY(180deg)',left:'rotateY(90deg)',top:'rotateX(-90deg)',bottom:'rotateX(90deg)'};
for (const [direction, rotation] of Object.entries(faces)) {
  const img = document.createElement('img');
  img.alt = ''; img.className = 'face'; img.draggable = false;
  img.src = 'media/ristorante/sala-' + direction + '.webp';
  img.style.transform = rotation + ' translateZ(-600px)';
  cube.append(img);
}
let heading = 161;
let pointer = null;
function paint() {
  const distance = lens.clientHeight * .74;
  lens.style.perspective = distance + 'px';
  cube.style.transform = 'translateZ(' + distance + 'px) rotateY(' + heading + 'deg)';
}
new ResizeObserver(paint).observe(lens);
lens.onpointerdown = e => {lens.setPointerCapture(e.pointerId); pointer = e.clientX;};
lens.onpointermove = e => {
  if (pointer === null) return;
  heading -= (e.clientX - pointer) * .19;
  pointer = e.clientX; paint();
};
lens.onlostpointercapture = () => {pointer = null;};
for (const button of document.querySelectorAll('[data-angle]')) {
  button.onclick = () => {heading += Number(button.dataset.angle); paint();};
}
lens.onkeydown = e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault(); heading += e.key === 'ArrowLeft' ? -12 : 12; paint();
};
for (const link of document.querySelectorAll('[data-message]')) {
  link.href = 'https://wa.me/393518011635?text=' + encodeURIComponent(link.dataset.message);
  link.target = '_blank'; link.rel = 'noopener noreferrer';
}
const dialog = document.querySelector('#table');
const selection = document.querySelector('#selection');
const result = document.querySelector('#result');
document.querySelector('#choose').onclick = () => {
  selection.hidden = false; result.hidden = true; dialog.showModal();
};
document.querySelector('#request').onsubmit = e => {
  e.preventDefault();
  const data = new FormData(e.target);
  document.querySelector('#receipt').textContent = data.get('seat') + ' · ore ' + data.get('time');
  selection.hidden = true; result.hidden = false; result.querySelector('a').focus();
};
