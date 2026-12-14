const cards = [...document.querySelectorAll('.grid a')];
const filters = document.querySelectorAll('[data-filter]');
const sound = document.querySelector('#sound');
let audio;

function beep(frequency) {
  if (sound.getAttribute('aria-pressed') !== 'true') return;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = 'square';
  tone.frequency.value = frequency;
  volume.gain.setValueAtTime(0.04, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.1);
  tone.connect(volume).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.11);
}

sound.onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', enabled);
  sound.querySelector('b').textContent = enabled ? 'ON' : 'OFF';
  beep(880);
};

filters.forEach(button => {
  button.onclick = () => {
    const type = button.dataset.filter;
    filters.forEach(item => item.setAttribute('aria-pressed', item === button));
    cards.forEach(card => {
      card.hidden = type !== 'all' && card.dataset.type !== type;
    });
    document.querySelector('small').textContent =
      String(cards.filter(card => !card.hidden).length).padStart(2, '0');
    beep(660);
  };
});

cards.forEach((card, index) => {
  card.onpointerenter = card.onfocus = () => beep(440 * 2 ** (index / 4));
});
