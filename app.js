const clients = [
  { id: 1, offsetMinutes: 0 },
  { id: 2, offsetMinutes: 2 },
  { id: 3, offsetMinutes: -1 },
];

function pad(value) {
  return String(value).padStart(2, '0');
}

function getTimeString(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function minutesToTime(minutes) {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${pad(hours)}:${pad(mins)}`;
}

function parseTimeToMinutes(value) {
  if (!value) return null;
  const parts = value.split(':');
  if (parts.length !== 2) return null;
  const [hours, minutes] = parts.map(Number);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

function normalizeTimeInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function attachTimeMask(input) {
  input.addEventListener('input', (event) => {
    const formatted = normalizeTimeInput(event.target.value);
    event.target.value = formatted;
  });

  input.addEventListener('keydown', (event) => {
    const allowedKeys = [
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'Tab',
    ];

    if (allowedKeys.includes(event.key)) return;
    if (!/^[0-9]$/.test(event.key)) {
      event.preventDefault();
    }
  });
}

function setDefaultTimes() {
  const now = new Date();
  document.getElementById('server-time').value = getTimeString(now);

  clients.forEach((client) => {
    const localDate = new Date(now.getTime() + client.offsetMinutes * 60000);
    document.getElementById(`client-local-time-${client.id}`).value = getTimeString(localDate);
    const sendDate = new Date(localDate.getTime() + 2 * 60000);
    document.getElementById(`client-send-time-${client.id}`).value = getTimeString(sendDate);
  });
}

function showList(elementId, items) {
  const container = document.getElementById(elementId);
  container.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    container.appendChild(li);
  });
}

function syncClocks() {
  const serverValue = document.getElementById('server-time').value;
  const serverMinutes = parseTimeToMinutes(serverValue);
  if (serverMinutes === null) {
    alert('Informe a hora local do servidor.');
    return;
  }

  const clientData = clients.map((client) => {
    const localValue = document.getElementById(`client-local-time-${client.id}`).value;
    const sendValue = document.getElementById(`client-send-time-${client.id}`).value;
    const localMinutes = parseTimeToMinutes(localValue);
    const sendMinutes = parseTimeToMinutes(sendValue);

    if (localMinutes === null || sendMinutes === null) {
      throw new Error('Informe hora local e hora de envio para todos os clientes.');
    }

    return {
      clientId: client.id,
      localValue,
      sendValue,
      localMinutes,
      sendMinutes,
    };
  });

  const averageLogicalMinutes = Math.round((serverMinutes + clientData.reduce((sum, item) => sum + item.localMinutes, 0)) / (clientData.length + 1));

  const initialTimes = [
    `Servidor: ${minutesToTime(serverMinutes)}`,
    ...clientData.map((item) => `Cliente ${item.clientId}: local ${item.localValue} / envio ${item.sendValue}`),
  ];

  const adjustments = [
    { name: 'Servidor', minutes: serverMinutes },
    ...clientData.map((item) => ({ name: `Cliente ${item.clientId}`, minutes: item.localMinutes })),
  ].map((entry) => {
    const diff = averageLogicalMinutes - entry.minutes;
    const sign = diff >= 0 ? '+' : '-';
    return `${entry.name}: ajuste ${sign}${Math.abs(diff)} min`;
  });

  const orderBefore = [...clientData]
    .sort((a, b) => a.sendMinutes - b.sendMinutes || a.clientId - b.clientId)
    .map((item, index) => `Ordem ${index + 1}: Cliente ${item.clientId} (envio ${item.sendValue})`);

  const orderAfter = [...clientData]
    .map((item) => ({ ...item, adjustedMinutes: item.localMinutes + (averageLogicalMinutes - item.localMinutes) }))
    .sort((a, b) => a.adjustedMinutes - b.adjustedMinutes || a.clientId - b.clientId)
    .map((item, index) => `Ordem ${index + 1}: Cliente ${item.clientId} (novo horário ${minutesToTime(item.adjustedMinutes)})`);

  showList('initial-times', initialTimes);
  document.getElementById('average-clock').textContent = minutesToTime(averageLogicalMinutes);
  showList('clock-adjustments', adjustments);
  showList('order-before', orderBefore);
  showList('order-after', orderAfter);

  const status = document.getElementById('sync-status');
  if (status) {
    status.textContent = 'Sincronização finalizada';
    status.classList.add('finalized');
  }

  const resultsSection = document.querySelector('.results');
  if (resultsSection) {
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function setup() {
  setDefaultTimes();
  const timeInputs = [
    'server-time',
    'client-local-time-1',
    'client-send-time-1',
    'client-local-time-2',
    'client-send-time-2',
    'client-local-time-3',
    'client-send-time-3',
  ];

  timeInputs.forEach((id) => {
    const input = document.getElementById(id);
    attachTimeMask(input);
  });

  document.getElementById('sync-button').addEventListener('click', () => {
    try {
      syncClocks();
    } catch (error) {
      alert(error.message);
    }
  });
}

setup();
