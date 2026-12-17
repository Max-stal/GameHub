let gamesData = [];
let editingGameId = null;

// Единый ключ хранилища — обновил до v2, чтобы автоматически подтянулись новые 70 игр
const STORAGE_KEY = 'gamesHub_data_v2';

document.addEventListener('DOMContentLoaded', () => {
  initModals();
  loadGamesData();
});

// Загрузка данных: из localStorage или из games.json при первом запуске
function loadGamesData() {
  const localData = localStorage.getItem(STORAGE_KEY);
  if (localData) {
    gamesData = JSON.parse(localData);
    renderPageContent();
  } else {
    fetch('games.json')
      .then(res => res.json())
      .then(data => {
        gamesData = data;
        saveToLocalStorage();
        renderPageContent();
      })
      .catch(err => console.error("Ошибка загрузки данных:", err));
  }
}

// Сохранение изменений в localStorage
function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(gamesData));
}

// Рендеринг контента
function renderPageContent() {
  const pageType = document.body.dataset.page;

  if (pageType === 'index') {
    // На главной: строго по 4 самых популярных игры (по рейтингу) и БЕЗ меню редактирования
    const categories = [
      { id: 'rpgGrid', cat: 'rpg' },
      { id: 'actionGrid', cat: 'action' },
      { id: 'strategyGrid', cat: 'strategy' },
      { id: 'adventureGrid', cat: 'adventure' },
      { id: 'simulationGrid', cat: 'simulation' },
      { id: 'puzzlesGrid', cat: 'puzzles' },
      { id: 'horrorGrid', cat: 'horror' }
    ];

    categories.forEach(({ id, cat }) => {
      const top4 = gamesData
        .filter(g => g.category === cat)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 4);
      renderGrid(id, top4, false); // false = запретить редактирование/удаление
    });
  } else if (pageType) {
    // На странице жанра: ВСЕ игры, отсортированные по рейтингу, с меню редактирования
    const genreGames = gamesData
      .filter(g => g.category === pageType)
      .sort((a, b) => b.rating - a.rating);
    renderGrid('genreGrid', genreGames, true); // true = разрешить редактирование/удаление
  }
}

// Генерация карточек
function renderGrid(containerId, games, allowEdit = false) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (games.length === 0) {
    container.innerHTML = '<p style="color: #94a3b8; grid-column: 1 / -1;">Игры в этой категории отсутствуют.</p>';
    return;
  }

  container.innerHTML = games.map((game, index) => `
    <div class="card" style="--card-index: ${index};">
      ${allowEdit ? `
        <div class="card-menu">
          <button class="menu-btn" onclick="toggleCardMenu('${game.id}', event)" title="Опции">⋮</button>
          <div id="dropdown-${game.id}" class="dropdown-menu">
            <button class="dropdown-item" onclick="openEditModal('${game.id}', event)">Изменить</button>
            <button class="dropdown-item delete-item" onclick="deleteGame('${game.id}', event)">Удалить</button>
          </div>
        </div>
      ` : ''}

      <div class="card-image-wrap" onclick="openDetail('${game.id}')">
        <img src="${game.image}" alt="${game.title}" onerror="this.src='https://via.placeholder.com/400x225/1e293b/38bdf8?text=${encodeURIComponent(game.title)}'">
      </div>
      <div class="card-info">
        <h3 onclick="openDetail('${game.id}')" style="cursor: pointer;" title="${game.title}">${game.title}</h3>
        <span class="rating">⭐ ${game.rating}</span>
      </div>
    </div>
  `).join('');
}

// Переключение выпадающего меню
function toggleCardMenu(id, event) {
  if (event) event.stopPropagation();

  const targetDropdown = document.getElementById(`dropdown-${id}`);

  document.querySelectorAll('.dropdown-menu').forEach(d => {
    if (d !== targetDropdown) d.classList.remove('active');
  });

  if (targetDropdown) {
    targetDropdown.classList.toggle('active');
  }
}

// Инициализация модальных окон
function initModals() {
  const modalHTML = `
    <!-- Расширенная модалка просмотра деталей (READ) -->
    <div id="gameModal" class="modal">
      <div class="modal-content">
        <span class="close-btn" id="closeDetailModal">&times;</span>
        <div class="modal-img-wrap">
          <img id="modalImg" src="" alt="" class="modal-img">
          <span class="modal-badge-rating" id="modalRating"></span>
        </div>
        <div class="modal-neon-line"></div>
        <div class="modal-info">
          <h2 id="modalTitle"></h2>
          <p class="modal-subtitle" id="modalGenreLine"></p>

          <div class="modal-meta-grid">
            <div class="meta-item">
              <span class="meta-label">Разработчик</span>
              <span class="meta-value" id="modalDev"></span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Платформы</span>
              <span class="meta-value" id="modalPlatforms"></span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Режим игры</span>
              <span class="meta-value" id="modalMode"></span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Прохождение</span>
              <span class="meta-value" id="modalDuration"></span>
            </div>
          </div>

          <div class="modal-tags" id="modalTags"></div>
          <p id="modalDesc" class="description"></p>
        </div>
      </div>
    </div>

    <!-- Модалка формы (CREATE & UPDATE) -->
    <div id="crudModal" class="modal">
      <div class="modal-content crud-modal-content">
        <span class="close-btn" id="closeCrudModal">&times;</span>
        <h2 id="crudModalTitle">Добавить игру</h2>
        <form id="crudForm">
          <div class="form-group">
            <label for="gameTitle">Название игры *</label>
            <input type="text" id="gameTitle" required placeholder="Например: Witcher 4">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="gameCategory">Категория *</label>
              <select id="gameCategory" required>
                <option value="rpg">RPG</option>
                <option value="action">Action</option>
                <option value="strategy">Strategy</option>
                <option value="adventure">Adventure</option>
                <option value="simulation">Simulation</option>
                <option value="puzzles">Puzzles</option>
                <option value="horror">Horror</option>
              </select>
            </div>
            <div class="form-group">
              <label for="gameRating">Рейтинг (0-10) *</label>
              <input type="number" id="gameRating" step="0.1" min="0" max="10" required placeholder="8.5">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="gameGenre">Поджанр *</label>
              <input type="text" id="gameGenre" required placeholder="Action-RPG">
            </div>
            <div class="form-group">
              <label for="gameYear">Год выхода</label>
              <input type="number" id="gameYear" placeholder="2024">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="gameDev">Разработчик *</label>
              <input type="text" id="gameDev" required placeholder="CD Projekt RED">
            </div>
            <div class="form-group">
              <label for="gameDuration">Прохождение</label>
              <input type="text" id="gameDuration" placeholder="20–40 часов">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="gamePlatforms">Платформы</label>
              <input type="text" id="gamePlatforms" placeholder="PC, PS5, Xbox">
            </div>
            <div class="form-group">
              <label for="gameMode">Режим игры</label>
              <input type="text" id="gameMode" placeholder="Одиночная / Онлайн">
            </div>
          </div>
          <div class="form-group">
            <label for="gameFeatures">Особенности (через запятую)</label>
            <input type="text" id="gameFeatures" placeholder="Открытый мир, Сюжет, Боссы">
          </div>
          <div class="form-group">
            <label for="gameImage">Ссылка на обложку *</label>
            <input type="text" id="gameImage" required placeholder="images/game.jpg">
          </div>
          <div class="form-group">
            <label for="gameDesc">Описание *</label>
            <textarea id="gameDesc" rows="3" required placeholder="Описание игры..."></textarea>
          </div>
          <button type="submit" class="submit-crud-btn" id="crudSubmitBtn">Сохранить</button>
        </form>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHTML);

  document.getElementById('closeDetailModal').onclick = () => closeModal('gameModal');
  document.getElementById('closeCrudModal').onclick = () => closeModal('crudModal');

  window.addEventListener('click', (e) => {
    if (!e.target.closest('.card-menu')) {
      document.querySelectorAll('.dropdown-menu').forEach(d => d.classList.remove('active'));
    }
    if (e.target === document.getElementById('gameModal')) closeModal('gameModal');
    if (e.target === document.getElementById('crudModal')) closeModal('crudModal');
  });

  document.getElementById('crudForm').addEventListener('submit', handleFormSubmit);
}

// ------------------- R E A D -------------------
function openDetail(id) {
  const game = gamesData.find(g => g.id === id);
  if (!game) return;

  const imgEl = document.getElementById('modalImg');
  imgEl.src = game.image;
  imgEl.onerror = () => {
    imgEl.src = `https://via.placeholder.com/600x260/1e293b/38bdf8?text=${encodeURIComponent(game.title)}`;
  };

  document.getElementById('modalTitle').textContent = game.title;
  document.getElementById('modalRating').textContent = `⭐ ${game.rating} / 10`;
  document.getElementById('modalGenreLine').textContent = `${game.genre} • ${game.year || '—'}`;
  document.getElementById('modalDev').textContent = game.developer || '—';
  document.getElementById('modalPlatforms').textContent = game.platforms || 'PC';
  document.getElementById('modalMode').textContent = game.mode || 'Одиночная';
  document.getElementById('modalDuration').textContent = game.duration || '—';
  document.getElementById('modalDesc').textContent = game.description;

  const tagsContainer = document.getElementById('modalTags');
  const features = Array.isArray(game.features) ? game.features : [];
  tagsContainer.innerHTML = features.map(f => `<span class="feature-tag">${f}</span>`).join('');

  document.getElementById('gameModal').style.display = 'flex';
}

// ------------------- C R E A T E -------------------
function openAddModal() {
  const pageType = document.body.dataset.page;
  if (pageType === 'index') return; // Защита: нельзя добавлять на главной

  editingGameId = null;
  document.getElementById('crudModalTitle').textContent = 'Добавить новую игру';
  document.getElementById('crudSubmitBtn').textContent = 'Создать';
  document.getElementById('crudForm').reset();

  // Автоматически выбираем текущий жанр страницы
  const catSelect = document.getElementById('gameCategory');
  if (catSelect && pageType) {
    catSelect.value = pageType;
  }

  document.getElementById('crudModal').style.display = 'flex';
}

// ------------------- U P D A T E -------------------
function openEditModal(id, event) {
  if (event) event.stopPropagation();
  if (document.body.dataset.page === 'index') return; // Защита на главной

  const game = gamesData.find(g => g.id === id);
  if (!game) return;

  editingGameId = id;
  document.getElementById('crudModalTitle').textContent = 'Редактировать игру';
  document.getElementById('crudSubmitBtn').textContent = 'Сохранить изменения';

  document.getElementById('gameTitle').value = game.title;
  document.getElementById('gameCategory').value = game.category;
  document.getElementById('gameRating').value = game.rating;
  document.getElementById('gameGenre').value = game.genre;
  document.getElementById('gameYear').value = game.year || '';
  document.getElementById('gameDev').value = game.developer || '';
  document.getElementById('gameDuration').value = game.duration || '';
  document.getElementById('gamePlatforms').value = game.platforms || '';
  document.getElementById('gameMode').value = game.mode || '';
  document.getElementById('gameFeatures').value = Array.isArray(game.features) ? game.features.join(', ') : '';
  document.getElementById('gameImage').value = game.image;
  document.getElementById('gameDesc').value = game.description;

  document.querySelectorAll('.dropdown-menu').forEach(d => d.classList.remove('active'));
  document.getElementById('crudModal').style.display = 'flex';
}

// Обработка отправки формы
function handleFormSubmit(e) {
  e.preventDefault();

  const rawFeatures = document.getElementById('gameFeatures').value;
  const features = rawFeatures
    ? rawFeatures.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const formData = {
    title: document.getElementById('gameTitle').value.trim(),
    category: document.getElementById('gameCategory').value,
    rating: parseFloat(document.getElementById('gameRating').value),
    genre: document.getElementById('gameGenre').value.trim(),
    year: parseInt(document.getElementById('gameYear').value) || new Date().getFullYear(),
    developer: document.getElementById('gameDev').value.trim(),
    duration: document.getElementById('gameDuration').value.trim() || '—',
    platforms: document.getElementById('gamePlatforms').value.trim() || 'PC',
    mode: document.getElementById('gameMode').value.trim() || 'Одиночная',
    features,
    image: document.getElementById('gameImage').value.trim(),
    description: document.getElementById('gameDesc').value.trim()
  };

  if (editingGameId) {
    const index = gamesData.findIndex(g => g.id === editingGameId);
    if (index !== -1) {
      gamesData[index] = { ...gamesData[index], ...formData };
    }
  } else {
    const newGame = {
      id: 'game_' + Date.now(),
      ...formData
    };
    gamesData.unshift(newGame);
  }

  saveToLocalStorage();
  renderPageContent();
  closeModal('crudModal');
}

// ------------------- D E L E T E -------------------
function deleteGame(id, event) {
  if (event) event.stopPropagation();
  if (document.body.dataset.page === 'index') return; // Защита на главной

  document.querySelectorAll('.dropdown-menu').forEach(d => d.classList.remove('active'));

  const game = gamesData.find(g => g.id === id);
  if (!game) return;

  if (confirm(`Вы действительно хотите удалить игру "${game.title}"?`)) {
    gamesData = gamesData.filter(g => g.id !== id);
    saveToLocalStorage();
    renderPageContent();
  }
}

// Закрытие модалок
function closeModal(modalId = 'gameModal') {
  const targetModal = document.getElementById(modalId);
  if (targetModal) targetModal.style.display = 'none';
}