'use strict';

const BASE_URL = 'https://dummyjson.com/users';
const PAGE_SIZE = 6;

const listEl = document.getElementById('list');
const messageEl = document.getElementById('message');
const searchInput = document.getElementById('search');
const loadMoreBtn = document.getElementById('load-more');

let skip = 0;
let total = 0;
let isLoading = false;
let searchQuery = '';
let searchTimerId = null;

function setMessage(text) {
  messageEl.textContent = text || '';
}

function createUserCard(user) {
  const card = document.createElement('div');
  card.className = 'user-card';
  card.dataset.id = user.id;

  const img = document.createElement('img');
  img.src = user.image;
  img.alt = `${user.firstName} ${user.lastName}`;
  img.width = 50;

  const info = document.createElement('div');
  info.className = 'info';

  const name = document.createElement('div');
  name.className = 'name';
  name.textContent = `${user.firstName} ${user.lastName}`;

  const email = document.createElement('div');
  email.textContent = user.email;

  const city = document.createElement('div');
  city.textContent = user.address?.city ?? '—';

  info.append(name, email, city);
  card.append(img, info);
  return card;
}

function renderUsers(users, append = true) {
  if (!append) listEl.textContent = '';
  users.forEach((user) => listEl.append(createUserCard(user)));
}

function updateLoadMoreButton() {
  if (searchQuery) {
    loadMoreBtn.hidden = true;
    return;
  }
  loadMoreBtn.hidden = false;
  if (skip >= total) loadMoreBtn.hidden = true;
}

async function loadUsers() {
  if (isLoading) return;
  isLoading = true;
  loadMoreBtn.disabled = true;
  loadMoreBtn.textContent = 'Загрузка...';
  setMessage('');

  try {
    const response = await fetch(`${BASE_URL}?limit=${PAGE_SIZE}&skip=${skip}`);
    if (!response.ok) throw new Error(`Ошибка сервера: ${response.status}`);
    const data = await response.json();
    total = data.total;
    renderUsers(data.users, true);
    skip += PAGE_SIZE;
  } catch (err) {
    setMessage(`Не удалось загрузить пользователей. ${err.message}`);
  } finally {
    isLoading = false;
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = 'Загрузить ещё';
    updateLoadMoreButton();
  }
}

loadMoreBtn.addEventListener('click', loadUsers);

async function performSearch(query) {
  setMessage('');
  listEl.textContent = '';
  loadMoreBtn.hidden = true;

  if (!query) {
    searchQuery = '';
    skip = 0;
    total = 0;
    await loadUsers();
    return;
  }

  searchQuery = query;
  try {
    const response = await fetch(`${BASE_URL}/search?q=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error(`Ошибка сервера: ${response.status}`);
    const data = await response.json();
    if (!data.users || data.users.length === 0) {
      setMessage('Пользователи не найдены');
      return;
    }
    renderUsers(data.users, false);
  } catch (err) {
    setMessage(`Ошибка поиска. ${err.message}`);
  }
}

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimerId);
  const query = searchInput.value.trim();
  searchTimerId = setTimeout(() => performSearch(query), 400);
});

function openModal() {
  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: '1000'
  });

  const box = document.createElement('div');
  Object.assign(box.style, {
    background: '#fff',
    padding: '20px',
    borderRadius: '6px',
    maxWidth: '420px',
    width: '90%',
    position: 'relative'
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '×';
  Object.assign(closeBtn.style, {
    position: 'absolute',
    top: '10px',
    right: '10px',
    cursor: 'pointer',
    fontSize: '20px',
    border: 'none',
    background: 'transparent'
  });

  const content = document.createElement('div');
  content.textContent = 'Загрузка...';

  function onKeydown(event) {
    if (event.key === 'Escape') close();
  }

  function close() {
    overlay.remove();
    document.removeEventListener('keydown', onKeydown);
  }

  function onOverlayClick(event) {
    if (event.target === overlay) close();
  }

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', onOverlayClick);
  document.addEventListener('keydown', onKeydown);

  box.append(closeBtn, content);
  overlay.append(box);
  document.body.append(overlay);

  return { content, close };
}

listEl.addEventListener('click', async (event) => {
  const card = event.target.closest('[data-id]');
  if (!card) return;

  const id = card.dataset.id;
  const modal = openModal();

  try {
    const response = await fetch(`${BASE_URL}/${id}`);
    if (!response.ok) throw new Error(`Ошибка сервера: ${response.status}`);
    const user = await response.json();

    modal.content.textContent = '';

    const title = document.createElement('h2');
    title.textContent = `${user.firstName} ${user.lastName}`;
    title.style.marginTop = '0';

    const lines = [
      `Телефон: ${user.phone}`,
      `Возраст: ${user.age}`,
      `Компания: ${user.company?.name ?? '—'}`,
      `Должность: ${user.company?.title ?? '—'}`,
      `Адрес: ${user.address?.country ?? ''}, ${user.address?.city ?? ''}, ${user.address?.address ?? ''}`,
    ];

    const list = document.createElement('div');
    list.style.lineHeight = '1.6';
    list.style.fontSize = '14px';
    lines.forEach((text) => {
      const p = document.createElement('div');
      p.textContent = text;
      list.append(p);
    });

    modal.content.append(title, list);
  } catch (err) {
    modal.content.textContent = `Не удалось загрузить данные. ${err.message}`;
  }
});

loadUsers();