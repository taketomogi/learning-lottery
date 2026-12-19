const DEFAULT_CHOICES = ['くもん_算数', 'くもん_国語', 'そろたっち', 'おやつ', '学校の宿題'];
const STORAGE_KEY = 'learning-lottery-choices-v1';
const MODE_STORAGE_KEY = 'learning-lottery-mode-v1';
const USED_STORAGE_KEY = 'learning-lottery-used-v1';
const DRAW_COUNT_STORAGE_KEY = 'learning-lottery-draw-count-v1';
const UNLOCK_DRAW_COUNT = 3;
const SECRET_MESSAGES = [
  'きょうのラッキーアイテムは、えんぴつ！',
  '小さな一歩が、大きな力になるよ！',
  '今日もチャレンジできてラッキー！',
];
const MODES = { RANDOM: 'random', DEPLETING: 'depleting' };
const ICONS = ['🔢', '✏️', '🧮', '🍪', '🏫'];
const DRAW_DURATION = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 450 : 1450;

const choiceList = document.querySelector('#choice-list');
const choiceCount = document.querySelector('#choice-count');
const drawButton = document.querySelector('#draw-button');
const drawLabel = document.querySelector('#draw-label');
const lotteryBox = document.querySelector('#lottery-box');
const pulledTicket = document.querySelector('#pulled-ticket');
const drawHint = document.querySelector('#draw-hint');
const result = document.querySelector('#result');
const resultCaption = document.querySelector('#result-caption');
const resultValue = document.querySelector('#result-value');
const againButton = document.querySelector('#again-button');
const poolEmpty = document.querySelector('#pool-empty');
const refillButton = document.querySelector('#refill-button');
const settingsDialog = document.querySelector('#settings-dialog');
const settingsForm = document.querySelector('#settings-form');
const settingsFields = document.querySelector('#settings-fields');
const formError = document.querySelector('#form-error');
const unlockIcon = document.querySelector('#unlock-icon');
const unlockTitle = document.querySelector('#unlock-title');
const unlockDescription = document.querySelector('#unlock-description');
const unlockProgress = document.querySelector('#unlock-progress');
const secretMessageButton = document.querySelector('#secret-message-button');

let choices = loadChoices();
let mode = loadMode();
let usedIndices = loadUsedIndices();
let drawCount = loadDrawCount();
let drawing = false;
let animationTimer;

function loadDrawCount() {
  try {
    const saved = Number.parseInt(localStorage.getItem(DRAW_COUNT_STORAGE_KEY), 10);
    return Number.isInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

function saveDrawCount() {
  try {
    localStorage.setItem(DRAW_COUNT_STORAGE_KEY, String(drawCount));
  } catch {
    // Unlock progress remains available for this page session if storage is blocked.
  }
}

function renderUnlock() {
  const unlocked = drawCount >= UNLOCK_DRAW_COUNT;
  unlockIcon.textContent = unlocked ? '🎁' : '🔒';
  unlockTitle.textContent = unlocked ? 'ひみつのメッセージがアンロック！' : '新機能が隠されているよ';
  unlockDescription.textContent = unlocked
    ? 'ボタンを押すと、今日のラッキーメッセージが出るよ。'
    : '新機能を作成中だよ。勉強を進めたら新しい機能が使えるようになるよ';
  unlockProgress.hidden = true;
  secretMessageButton.hidden = !unlocked;
  document.querySelector('#unlock-card').classList.toggle('is-unlocked', unlocked);
}

function showSecretMessage() {
  const message = SECRET_MESSAGES[Math.floor(Math.random() * SECRET_MESSAGES.length)];
  unlockDescription.textContent = message;
}

function loadChoices() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length === 5 && saved.every((item) => typeof item === 'string' && item.trim())) {
      return saved;
    }
    // Preserve the previous four customized choices and append the new fifth option.
    if (Array.isArray(saved) && saved.length === 4 && saved.every((item) => typeof item === 'string' && item.trim())) {
      return [...saved, '学校の宿題'];
    }
  } catch {
    // Storage may be unavailable or contain invalid data; use the built-in choices.
  }
  return [...DEFAULT_CHOICES];
}

function loadMode() {
  try {
    return localStorage.getItem(MODE_STORAGE_KEY) === MODES.DEPLETING ? MODES.DEPLETING : MODES.RANDOM;
  } catch {
    return MODES.RANDOM;
  }
}

function loadUsedIndices() {
  try {
    const saved = JSON.parse(localStorage.getItem(USED_STORAGE_KEY));
    if (Array.isArray(saved)) {
      return new Set(saved.filter((index) => Number.isInteger(index) && index >= 0 && index < choices.length));
    }
  } catch {
    // Start with a full pool if saved state is missing or invalid.
  }
  return new Set();
}

function saveUsedIndices() {
  try {
    localStorage.setItem(USED_STORAGE_KEY, JSON.stringify([...usedIndices]));
  } catch {
    // The current page session can continue if persistent storage is blocked.
  }
}

function isPoolEmpty() {
  return mode === MODES.DEPLETING && usedIndices.size >= choices.length;
}

function showEmptyPoolState() {
  resultCaption.textContent = '🎉 全部引いたよ！';
  resultValue.hidden = true;
  againButton.hidden = true;
  poolEmpty.hidden = false;
  result.hidden = false;
  drawButton.disabled = true;
  drawButton.setAttribute('aria-label', 'くじを補充してください');
  drawLabel.textContent = 'ひきおわり';
  drawHint.textContent = 'くじを補充してね';
}

function renderChoiceCount() {
  choiceCount.textContent = mode === MODES.DEPLETING
    ? `のこり ${choices.length - usedIndices.size}/${choices.length}`
    : `${choices.length}つから1つ`;
}

function renderChoices(selectedIndex = -1, winnerIndex = -1) {
  choiceList.replaceChildren();
  choices.forEach((choice, index) => {
    const card = document.createElement('li');
    card.className = 'choice-card';
    if (index === selectedIndex) card.classList.add('is-selected');
    if (index === winnerIndex) card.classList.add('is-winner');
    if (mode === MODES.DEPLETING && usedIndices.has(index)) card.classList.add('is-used');

    const icon = document.createElement('span');
    icon.className = 'choice-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = ICONS[index];

    const name = document.createElement('span');
    name.className = 'choice-name';
    name.textContent = choice;

    card.append(icon, name);
    if (mode === MODES.DEPLETING && usedIndices.has(index)) {
      const usedMark = document.createElement('span');
      usedMark.className = 'used-mark';
      usedMark.setAttribute('aria-label', '引いたくじ');
      usedMark.textContent = '✓';
      card.append(usedMark);
    }
    choiceList.append(card);
  });
  renderChoiceCount();
}

function renderSettingsFields() {
  settingsFields.replaceChildren();
  choices.forEach((choice, index) => {
    const wrapper = document.createElement('label');
    wrapper.className = 'settings-field';

    const number = document.createElement('span');
    number.className = 'field-number';
    number.textContent = String(index + 1);

    const input = document.createElement('input');
    input.type = 'text';
    input.name = `choice-${index}`;
    input.value = choice;
    input.maxLength = 32;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', `くじの候補 ${index + 1}`);

    wrapper.append(number, input);
    settingsFields.append(wrapper);
  });
}

function openSettings() {
  if (drawing) return;
  renderSettingsFields();
  settingsForm.elements.mode.value = mode;
  formError.hidden = true;
  settingsDialog.showModal();
}

function closeSettings() {
  settingsDialog.close();
}

function startDraw() {
  if (drawing || isPoolEmpty()) return;
  drawing = true;
  window.clearInterval(animationTimer);
  result.hidden = true;
  drawButton.disabled = true;
  drawButton.classList.remove('is-done');
  drawButton.classList.add('is-drawing');
  drawButton.setAttribute('aria-label', 'くじをひいています');
  drawLabel.textContent = 'くじをひいてるよ…';
  drawHint.textContent = 'どれが出るかな？';

  const availableIndices = choices.map((_, index) => index)
    .filter((index) => mode === MODES.RANDOM || !usedIndices.has(index));
  const winnerIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
  pulledTicket.dataset.winner = choices[winnerIndex];
  lotteryBox.dataset.winnerIndex = String(winnerIndex);

  let step = 0;
  renderChoices(availableIndices[0]);
  animationTimer = window.setInterval(() => {
    step = (step + 1) % availableIndices.length;
    renderChoices(availableIndices[step]);
  }, 180);

  window.setTimeout(() => {
    window.clearInterval(animationTimer);
    drawing = false;
    drawButton.disabled = false;
    drawButton.classList.remove('is-drawing');
    drawButton.classList.add('is-done');
    if (mode === MODES.DEPLETING) {
      usedIndices.add(winnerIndex);
      saveUsedIndices();
    }
    drawCount += 1;
    saveDrawCount();
    renderUnlock();
    renderChoices(-1, winnerIndex);
    resultCaption.textContent = '🎉 次にやるのは...';
    resultValue.textContent = choices[winnerIndex];
    resultValue.hidden = false;
    result.hidden = false;
    poolEmpty.hidden = !isPoolEmpty();
    againButton.hidden = isPoolEmpty();
    drawButton.disabled = isPoolEmpty();
    drawButton.setAttribute('aria-label', isPoolEmpty() ? 'くじを補充してください' : 'もう一度くじをひく');
    drawLabel.textContent = isPoolEmpty() ? 'ひきおわり' : 'もういっかい';
    drawHint.textContent = isPoolEmpty() ? 'くじを補充してね' : '箱をタップすると、もう一度引けるよ';
    pulledTicket.dataset.winner = '';
    lotteryBox.dataset.winnerIndex = '';
  }, DRAW_DURATION);
}

function refillPool() {
  usedIndices = new Set();
  saveUsedIndices();
  renderChoices();
  result.hidden = true;
  poolEmpty.hidden = true;
  resultValue.hidden = false;
  againButton.hidden = false;
  drawButton.disabled = false;
  drawButton.classList.remove('is-done');
  drawButton.setAttribute('aria-label', 'くじをひく');
  drawLabel.textContent = 'くじをひく';
  drawHint.textContent = '箱をタップすると、くじが飛び出すよ';
}

document.querySelector('#settings-open').addEventListener('click', openSettings);
document.querySelector('#settings-close').addEventListener('click', closeSettings);
document.querySelector('#settings-cancel').addEventListener('click', closeSettings);
drawButton.addEventListener('click', startDraw);
againButton.addEventListener('click', startDraw);
refillButton.addEventListener('click', refillPool);
secretMessageButton.addEventListener('click', showSecretMessage);

settingsDialog.addEventListener('click', (event) => {
  if (event.target === settingsDialog) closeSettings();
});

settingsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const inputs = [...settingsFields.querySelectorAll('input')];
  const updatedChoices = inputs.map((input) => input.value.trim());
  const updatedMode = settingsForm.elements.mode.value;
  if (updatedChoices.length !== 5 || updatedChoices.some((choice) => !choice) || !Object.values(MODES).includes(updatedMode)) {
    formError.hidden = false;
    inputs.find((input) => !input.value.trim())?.focus();
    return;
  }

  const choicesChanged = updatedChoices.some((choice, index) => choice !== choices[index]);
  const modeChanged = updatedMode !== mode;
  choices = updatedChoices;
  mode = updatedMode;
  if (choicesChanged || modeChanged) {
    usedIndices = new Set();
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // Keep the updated choices for this page session if persistent storage is blocked.
  }
  saveUsedIndices();
  renderChoices();
  result.hidden = true;
  poolEmpty.hidden = true;
  resultValue.hidden = false;
  againButton.hidden = false;
  drawButton.disabled = false;
  drawButton.classList.remove('is-done');
  drawButton.setAttribute('aria-label', 'くじをひく');
  drawLabel.textContent = 'くじをひく';
  drawHint.textContent = '箱をタップすると、くじが飛び出すよ';
  if (isPoolEmpty()) showEmptyPoolState();
  closeSettings();
});

renderChoices();
renderUnlock();
if (isPoolEmpty()) showEmptyPoolState();
