// Состояние приложения
const AppState = {
    currentUser: null,
    cart: [],
    deliveryType: 'pickup',
    deliveryAddress: '',
    deliveryPhone: '',
    deliveryDate: '',
    deliveryTime: 'asap',
    preparationTime: '',
    selectedTable: null,
    paymentMethod: 'card',
    selectedCardId: null,
    bonusUsed: 0,
    currentPage: 'home',
    searchQuery: '',
    selectedCategory: 'all',
    sortBy: 'popular',
    isDark: false,
    cartOpen: false,
    showAuthModal: false,
    showBonusPopup: false,
    showCheckoutModal: false,
    showEditProfileModal: false,
    showCardsModal: false,
    authTab: 'login',
    notifications: [],
    lastAddress: '',
    lastPhone: '',
    lastCardId: null,
    minDeliverySum: 800,
    bookedTables: []
};

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    console.log('GourmetPlace запущен');
    
    const savedUser = Storage.get('user');
    if (savedUser) {
        AppState.currentUser = savedUser;
        // Загружаем карты пользователя
        if (!AppState.currentUser.cards) {
            AppState.currentUser.cards = [];
        }
    }
    
    const savedTheme = Storage.get('theme');
    if (savedTheme === 'dark') {
        AppState.isDark = true;
        document.body.classList.add('dark');
    }
    
    AppState.lastAddress = Storage.get('lastAddress') || '';
    AppState.lastPhone = Storage.get('lastPhone') || '';
    AppState.lastCardId = Storage.get('lastCardId') || null;
    
    // Загружаем забронированные столики
    loadBookedTables();
    
    renderApp();
});

// Загрузка забронированных столиков
function loadBookedTables() {
    const today = new Date().toISOString().split('T')[0];
    if (typeof TABLE_BOOKINGS !== 'undefined') {
        AppState.bookedTables = TABLE_BOOKINGS
            .filter(b => b.date === today)
            .map(b => b.tableNumber);
    } else {
        AppState.bookedTables = [];
    }
}

// Основной рендеринг
function renderApp() {
    const root = document.getElementById('root');
    if (!root) return;
    
    root.innerHTML = `
        ${renderHeader()}
        <main class="container">
            ${renderCurrentPage()}
        </main>
        ${renderCartDrawer()}
        ${renderCheckoutModal()}
        ${renderEditProfileModal()}
        ${renderCardsModal()}
        ${renderAuthModal()}
        ${renderNotifications()}
    `;
}

// Шапка
function renderHeader() {
    const cartCount = AppState.cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
    
    return `
        <header class="header">
            <div class="container">
                <div class="header-content">
                    <div class="logo" onclick="navigateTo('home')">🍽️ GOURMETPLACE</div>
                    
                    <div class="nav-menu">
                        <div class="nav-item ${AppState.currentPage === 'home' ? 'active' : ''}" onclick="navigateTo('home')">
                            <i class="fas fa-home"></i> Главная
                        </div>
                        <div class="nav-item ${AppState.currentPage === 'menu' ? 'active' : ''}" onclick="navigateTo('menu')">
                            <i class="fas fa-utensils"></i> Меню
                        </div>
                        <div class="nav-item ${AppState.currentPage === 'about' ? 'active' : ''}" onclick="navigateTo('about')">
                            <i class="fas fa-info-circle"></i> О нас
                        </div>
                        <div class="nav-item ${AppState.currentPage === 'reviews' ? 'active' : ''}" onclick="navigateTo('reviews')">
                            <i class="fas fa-star"></i> Отзывы
                        </div>
                        ${AppState.currentUser ? `
                            <div class="nav-item ${AppState.currentPage === 'profile' ? 'active' : ''}" onclick="navigateTo('profile')">
                                <i class="fas fa-user"></i> Профиль
                            </div>
                            <div class="nav-item ${AppState.currentPage === 'orders' ? 'active' : ''}" onclick="navigateTo('orders')">
                                <i class="fas fa-history"></i> Мои заказы
                            </div>
                            ${AppState.currentUser.role === 'admin' ? `
                                <div class="nav-item ${AppState.currentPage === 'admin' ? 'active' : ''}" onclick="navigateTo('admin')">
                                    <i class="fas fa-cog"></i> Админ
                                </div>
                            ` : ''}
                        ` : ''}
                    </div>
                    
                    <div class="user-info">
                        ${AppState.currentUser ? `
                            <div class="bonus-display" onclick="toggleBonusPopup()">
                                <i class="fas fa-coins"></i> ${AppState.currentUser.bonus || 0}
                            </div>
                        ` : ''}
                        
                        <div class="cart-container" onclick="toggleCart()">
                            <i class="fas fa-shopping-cart cart-icon"></i>
                            ${cartCount > 0 ? `<span class="cart-badge">${cartCount}</span>` : ''}
                        </div>
                        
                        <div class="theme-toggle" onclick="toggleTheme()">
                            <i class="fas ${AppState.isDark ? 'fa-sun' : 'fa-moon'}"></i>
                        </div>
                        
                        ${AppState.currentUser ? `
                            <div class="user-avatar" onclick="navigateTo('profile')">
                                ${AppState.currentUser.name?.charAt(0) || 'U'}
                            </div>
                            <div class="nav-item" onclick="logout()">
                                <i class="fas fa-sign-out-alt"></i>
                            </div>
                        ` : `
                            <div class="nav-item" onclick="openAuthModal()">
                                <i class="fas fa-sign-in-alt"></i> Войти
                            </div>
                        `}
                    </div>
                </div>
                
                ${AppState.showBonusPopup ? renderBonusPopup() : ''}
            </div>
        </header>
    `;
}

// Попап бонусов
function renderBonusPopup() {
    if (!AppState.currentUser) return '';
    
    const userOrders = ORDERS.filter(o => o.userId === AppState.currentUser.id).slice(0, 5);
    const history = userOrders.map(o => ({
        date: formatDate(o.date),
        type: o.bonusUsed ? 'minus' : 'plus',
        amount: o.bonusUsed || Math.floor(o.subtotal * 0.05),
        desc: `Заказ №${o.id}`
    }));
    
    return `
        <div class="bonus-popup">
            <div class="bonus-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <span class="bonus-title" style="font-weight:600;">Мои бонусы</span>
                <i class="fas fa-times" onclick="toggleBonusPopup()" style="cursor:pointer; padding:5px;"></i>
            </div>
            <div class="bonus-amount-large">${AppState.currentUser.bonus || 0} ₽</div>
            <div class="bonus-info" style="font-size:12px; color:var(--text-secondary); margin-bottom:15px;">
                Начисляется 5% от суммы заказа. Можно списать до 30%.
            </div>
            <div class="bonus-history">
                ${history.length ? history.map(h => `
                    <div class="bonus-history-item">
                        <span>${h.date} - ${h.desc}</span>
                        <span class="bonus-${h.type}">${h.type === 'plus' ? '+' : '-'}${h.amount} ₽</span>
                    </div>
                `).join('') : '<p class="text-center" style="padding:10px;">Нет истории</p>'}
            </div>
        </div>
    `;
}

// Рендеринг текущей страницы
function renderCurrentPage() {
    switch(AppState.currentPage) {
        case 'home': return renderHomePage();
        case 'menu': return renderMenuPage();
        case 'about': return renderAboutPage();
        case 'reviews': return renderReviewsPage();
        case 'profile': return renderProfilePage();
        case 'orders': return renderOrdersPage();
        case 'admin': return renderAdminPage();
        default: return renderHomePage();
    }
}

// Главная страница
function renderHomePage() {
    const popular = MENU_ITEMS.filter(i => i.popular).slice(0, 4);
    
    return `
        <div class="home-page">
            <div class="hero">
                <h1>Добро пожаловать в GourmetPlace</h1>
                <p>Изысканная кулинария для ценителей вкуса</p>
                <div class="hero-buttons">
                    <button class="hero-btn" onclick="navigateTo('menu')">Посмотреть меню</button>
                    <button class="hero-btn hero-btn-outline" onclick="navigateTo('about')">О нас</button>
                </div>
            </div>
            
            <div class="features">
                <div class="feature-card">
                    <div class="feature-icon"><i class="fas fa-utensils"></i></div>
                    <div class="feature-title">150+ блюд</div>
                    <div class="feature-text">Разнообразное меню на любой вкус</div>
                </div>
                <div class="feature-card">
                    <div class="feature-icon"><i class="fas fa-truck"></i></div>
                    <div class="feature-title">Быстрая доставка</div>
                    <div class="feature-text">Доставим за 30-60 минут</div>
                </div>
                <div class="feature-card">
                    <div class="feature-icon"><i class="fas fa-star"></i></div>
                    <div class="feature-title">Бонусная система</div>
                    <div class="feature-text">Копите бонусы и экономьте</div>
                </div>
                <div class="feature-card">
                    <div class="feature-icon"><i class="fas fa-wine-glass-alt"></i></div>
                    <div class="feature-title">Барная карта</div>
                    <div class="feature-text">Широкий выбор напитков</div>
                </div>
            </div>
            
            <h2 class="section-title">Популярные <span>блюда</span></h2>
            <div class="menu-grid">
                ${popular.map(renderMenuItem).join('')}
            </div>
            <div class="text-center" style="margin:40px 0;">
                <button class="btn btn-primary" onclick="navigateTo('menu')">Смотреть всё меню</button>
            </div>
        </div>
    `;
}

// Страница "О нас"
function renderAboutPage() {
    return `
        <div class="about-page">
            <div class="about-header">
                <h1>О <span>нас</span></h1>
                <p>Ресторан GourmetPlace - место, где встречаются изысканная кухня и уютная атмосфера</p>
            </div>
            
            <div class="about-content">
                <div class="about-image" style="background-image: url('assets/images/about.jpg'); background-size: cover; background-position: center;"></div>
                
                <div class="about-info">
                    <h2>Добро пожаловать в GourmetPlace!</h2>
                    <p>Мы открыли свои двери 1 января 2026 года и уже успели полюбиться многим гостям. Наша философия - использование только свежих продуктов, авторский подход к классическим рецептам и безупречный сервис.</p>
                    <p>В нашем меню вы найдете более 150 блюд европейской и азиатской кухни, а также обширную винную карту и авторские коктейли.</p>
                    
                    <div class="contact-card">
                        <div class="contact-item">
                            <div class="contact-icon"><i class="fas fa-phone"></i></div>
                            <div class="contact-text">
                                <strong>Телефон</strong>
                                <span>+7 (996) 569-23-05</span>
                            </div>
                        </div>
                        <div class="contact-item">
                            <div class="contact-icon"><i class="fas fa-map-marker-alt"></i></div>
                            <div class="contact-text">
                                <strong>Адрес</strong>
                                <span>г. Великий Новгород, ул. Московская, дом 28к3</span>
                            </div>
                        </div>
                        <div class="contact-item">
                            <div class="contact-icon"><i class="fas fa-envelope"></i></div>
                            <div class="contact-text">
                                <strong>Email</strong>
                                <span><a href="mailto:limanskijroman665@gmail.com">limanskijroman665@gmail.com</a></span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="social-links">
                        <a href="https://vk.com/donaldtrump_4992" target="_blank" class="social-link"><i class="fab fa-vk"></i></a>
                        <a href="https://t.me/Donaldtrump_4992" target="_blank" class="social-link"><i class="fab fa-telegram-plane"></i></a>
                    </div>
                    
                    <div class="working-hours">
                        <h3 style="margin-bottom:15px;">Часы работы</h3>
                        <div class="hours-item">
                            <span class="hours-day">Ежедневно</span>
                            <span class="hours-time">10:00 - 23:00</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Страница меню
function renderMenuPage() {
    let items = filterMenuItems(MENU_ITEMS, AppState.selectedCategory, AppState.searchQuery);
    items = sortMenuItems(items, AppState.sortBy);
    
    return `
        <div class="menu-header">
            <h1 class="menu-title">НАШЕ <span>МЕНЮ</span></h1>
            
            <div class="search-filter">
                <input 
                    type="text" 
                    class="search-input" 
                    id="searchInput"
                    placeholder="Поиск блюд..." 
                    value="${AppState.searchQuery}"
                    onkeypress="handleSearchKeyPress(event)"
                >
                <i class="fas fa-search search-icon" onclick="performSearch()"></i>
                <i class="fas fa-times search-clear" onclick="clearSearch()"></i>
            </div>
            
            <div class="categories">
                <div class="category-chip ${AppState.selectedCategory === 'all' ? 'active' : ''}" onclick="filterByCategory('all')">Все</div>
                <div class="category-chip ${AppState.selectedCategory === 'soup' ? 'active' : ''}" onclick="filterByCategory('soup')">Супы</div>
                <div class="category-chip ${AppState.selectedCategory === 'pizza' ? 'active' : ''}" onclick="filterByCategory('pizza')">Пицца</div>
                <div class="category-chip ${AppState.selectedCategory === 'pasta' ? 'active' : ''}" onclick="filterByCategory('pasta')">Паста</div>
                <div class="category-chip ${AppState.selectedCategory === 'salad' ? 'active' : ''}" onclick="filterByCategory('salad')">Салаты</div>
                <div class="category-chip ${AppState.selectedCategory === 'dessert' ? 'active' : ''}" onclick="filterByCategory('dessert')">Десерты</div>
                <div class="category-chip ${AppState.selectedCategory === 'drink' ? 'active' : ''}" onclick="filterByCategory('drink')">Напитки</div>
                <div class="category-chip ${AppState.selectedCategory === 'alcohol' ? 'active' : ''}" onclick="filterByCategory('alcohol')">Алкоголь</div>
                <div class="category-chip ${AppState.selectedCategory === 'meat' ? 'active' : ''}" onclick="filterByCategory('meat')">Мясо</div>
            </div>
            
            <div class="sort-bar">
                <select class="sort-select" onchange="changeSort(this.value)">
                    <option value="popular" ${AppState.sortBy === 'popular' ? 'selected' : ''}>По популярности</option>
                    <option value="rating" ${AppState.sortBy === 'rating' ? 'selected' : ''}>По рейтингу</option>
                    <option value="price-asc" ${AppState.sortBy === 'price-asc' ? 'selected' : ''}>Сначала дешевле</option>
                    <option value="price-desc" ${AppState.sortBy === 'price-desc' ? 'selected' : ''}>Сначала дороже</option>
                </select>
            </div>
        </div>
        
        <div class="menu-grid">
            ${items.length ? items.map(renderMenuItem).join('') : '<p class="text-center" style="grid-column:1/-1; padding:50px;">Ничего не найдено</p>'}
        </div>
    `;
}

// Функции поиска
function handleSearchKeyPress(event) {
    if (event.key === 'Enter') {
        performSearch();
    }
}

function performSearch() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        AppState.searchQuery = searchInput.value;
        renderApp();
    }
}

function clearSearch() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.value = '';
        AppState.searchQuery = '';
        renderApp();
    }
}

// Рендеринг карточки блюда
function renderMenuItem(item) {
    return `
        <div class="menu-card" onclick="openDishModal(${item.id})">
            <div class="card-image" style="background-image: url('${item.image || 'assets/images/default-dish.jpg'}'); background-size: cover; background-position: center;">
                <span class="card-badge">${getCategoryName(item.category)}</span>
                <span class="cooking-time"><i class="far fa-clock"></i> ${item.cookingTime} мин</span>
            </div>
            <div class="card-content">
                <div class="card-header">
                    <span class="dish-name">${item.name}</span>
                    <span class="dish-price">${formatPrice(item.price)}</span>
                </div>
                <p class="dish-description">${item.description.substring(0, 60)}...</p>
                <div class="card-footer">
                    <span class="rating">⭐ ${item.rating}</span>
                    <button class="add-button" onclick="addToCart(event, ${item.id})">
                        <i class="fas fa-plus"></i> Добавить
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Получение названия категории
function getCategoryName(category) {
    const categories = {
        'soup': 'Супы',
        'pizza': 'Пицца',
        'pasta': 'Паста',
        'salad': 'Салаты',
        'dessert': 'Десерты',
        'drink': 'Напитки',
        'alcohol': 'Алкоголь',
        'meat': 'Мясо'
    };
    return categories[category] || category;
}

// Модальное окно блюда
function openDishModal(id) {
    const dish = MENU_ITEMS.find(d => d.id === id);
    if (!dish) return;
    
    const reviews = REVIEWS.filter(r => r.dishId === id);
    const avgRating = reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : dish.rating;
    
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal-content dish-modal">
            <div class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</div>
            <div class="dish-modal-content">
                <div class="dish-modal-image" style="background-image: url('${dish.image || 'assets/images/default-dish.jpg'}'); background-size: cover; background-position: center;"></div>
                <div class="dish-modal-info">
                    <h2>${dish.name}</h2>
                    <div class="dish-modal-price">${formatPrice(dish.price)}</div>
                    
                    <div class="dish-detail-item">
                        <span class="dish-detail-label">Категория:</span>
                        <span class="dish-detail-value">${getCategoryName(dish.category)}</span>
                    </div>
                    <div class="dish-detail-item">
                        <span class="dish-detail-label">Вес:</span>
                        <span class="dish-detail-value">${dish.weight || '250г'}</span>
                    </div>
                    <div class="dish-detail-item">
                        <span class="dish-detail-label">Калории:</span>
                        <span class="dish-detail-value">${dish.calories || '350'} ккал</span>
                    </div>
                    <div class="dish-detail-item">
                        <span class="dish-detail-label">Время:</span>
                        <span class="dish-detail-value">${dish.cookingTime} мин</span>
                    </div>
                    <div class="dish-detail-item">
                        <span class="dish-detail-label">Рейтинг:</span>
                        <span class="dish-detail-value">⭐ ${avgRating} (${reviews.length} отзывов)</span>
                    </div>
                    
                    <p style="margin:15px 0;">${dish.description}</p>
                    
                    ${dish.pairing ? `
                        <div class="dish-pairing" style="background:rgba(22,27,136,0.1); padding:15px; border-radius:10px; margin:15px 0; border-left:4px solid var(--accent);">
                            <i class="fas fa-wine-glass-alt"></i> ${dish.pairing}
                        </div>
                    ` : ''}
                    
                    <div class="dish-ingredients">
                        <h3>Состав:</h3>
                        <div class="ingredients-list">
                            ${(dish.ingredients || []).map(i => `<span class="ingredient-tag">${i}</span>`).join('')}
                        </div>
                    </div>
                    
                    <div class="dish-actions">
                        <button class="btn btn-primary" onclick="addToCart(event, ${dish.id}); this.closest('.modal-overlay').remove()">
                            <i class="fas fa-cart-plus"></i> В корзину
                        </button>
                        <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">
                            Закрыть
                        </button>
                    </div>
                    
                    ${reviews.length ? `
                        <div style="margin-top:20px;">
                            <h3>Отзывы (${reviews.length})</h3>
                            <div style="max-height:200px; overflow-y:auto;">
                                ${reviews.map(r => `
                                    <div style="padding:10px; border-bottom:1px solid var(--border);">
                                        <div style="display:flex; justify-content:space-between;">
                                            <strong>${r.userName}</strong>
                                            <span style="color:var(--warning);">${'★'.repeat(r.rating)}</span>
                                        </div>
                                        <p style="margin-top:5px; font-size:13px;">${r.text}</p>
                                        <div style="font-size:11px; color:var(--text-secondary);">${formatDate(r.date)}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Страница отзывов
function renderReviewsPage() {
    return `
        <div class="reviews-page">
            <h1 class="section-title">Отзывы наших <span>гостей</span></h1>
            <div class="reviews-grid">
                ${REVIEWS.map(r => {
                    const dish = MENU_ITEMS.find(d => d.id === r.dishId);
                    return `
                        <div class="review-card">
                            <div class="review-header">
                                <div class="review-avatar">${r.userName.charAt(0)}</div>
                                <div class="review-user-info">
                                    <h3>${r.userName}</h3>
                                    <div class="review-date">${formatDate(r.date)}</div>
                                </div>
                                ${AppState.currentUser?.role === 'admin' ? `
                                    <i class="fas fa-trash" style="margin-left:auto; color:var(--danger); cursor:pointer;" 
                                       onclick="deleteReview(${r.id}, event)"></i>
                                ` : ''}
                            </div>
                            <div class="review-rating">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
                            <div class="review-dish">${dish?.name || ''}</div>
                            <div class="review-text">${r.text}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

// Удаление отзыва (для админа)
function deleteReview(id, e) {
    e.stopPropagation();
    if (confirm('Удалить этот отзыв?')) {
        const index = REVIEWS.findIndex(r => r.id === id);
        if (index !== -1) {
            REVIEWS.splice(index, 1);
            showNotification('Отзыв удален', 'success');
            renderApp();
        }
    }
}

// Страница профиля
function renderProfilePage() {
    if (!AppState.currentUser) return navigateTo('home');
    
    const userOrders = ORDERS.filter(o => o.userId === AppState.currentUser.id);
    const totalSpent = userOrders.reduce((sum, o) => sum + o.total, 0);
    
    return `
        <div class="profile-container">
            <div class="profile-header">
                <div class="profile-avatar">${AppState.currentUser.name.charAt(0)}</div>
                <div class="profile-info">
                    <h2>${AppState.currentUser.name}</h2>
                    <p><i class="fas fa-envelope"></i> ${AppState.currentUser.email}</p>
                    <p><i class="fas fa-phone"></i> ${AppState.currentUser.phone || 'Не указан'}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${AppState.currentUser.address || 'Не указан'}</p>
                </div>
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-secondary edit-profile" onclick="openEditProfileModal()">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-secondary" onclick="openCardsModal()">
                        <i class="fas fa-credit-card"></i>
                    </button>
                </div>
            </div>
            
            <div class="bonus-card">
                <div class="bonus-amount">${AppState.currentUser.bonus || 0} ₽</div>
                <div class="bonus-description">Ваши бонусы • Всего потрачено: ${formatPrice(totalSpent)}</div>
            </div>
            
            <div class="order-history">
                <h3>Последние заказы</h3>
                ${userOrders.length === 0 ? 
                    '<p style="text-align:center; padding:20px;">У вас пока нет заказов</p>' : 
                    userOrders.slice(0, 3).map(o => renderOrderCard(o)).join('')
                }
                ${userOrders.length > 3 ? `
                    <div class="text-center mt-20">
                        <button class="btn btn-secondary" onclick="navigateTo('orders')">
                            Все заказы (${userOrders.length})
                        </button>
                    </div>
                ` : ''}
            </div>
            
            <div style="margin-top:30px; display:flex; gap:10px;">
                <button class="btn btn-primary" onclick="navigateTo('menu')">
                    <i class="fas fa-utensils"></i> В меню
                </button>
                <button class="btn btn-danger" onclick="logout()">
                    <i class="fas fa-sign-out-alt"></i> Выйти
                </button>
            </div>
        </div>
    `;
}

// Модалка редактирования профиля
function renderEditProfileModal() {
    if (!AppState.showEditProfileModal || !AppState.currentUser) return '';
    
    return `
        <div class="modal-overlay" onclick="closeEditProfileModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-close" onclick="closeEditProfileModal()">✕</div>
                <h2 style="margin-bottom:20px;">Редактировать профиль</h2>
                
                <div class="edit-form">
                    <div class="form-group">
                        <label>Имя</label>
                        <input type="text" id="editName" value="${AppState.currentUser.name}" required>
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" id="editEmail" value="${AppState.currentUser.email}" required>
                    </div>
                    <div class="form-group">
                        <label>Телефон</label>
                        <input type="tel" id="editPhone" value="${AppState.currentUser.phone || ''}" placeholder="+79991234567">
                    </div>
                    <div class="form-group">
                        <label>Адрес</label>
                        <input type="text" id="editAddress" value="${AppState.currentUser.address || ''}" placeholder="ул. Пушкина, 10">
                    </div>
                    <button class="btn btn-primary" onclick="saveProfile()">Сохранить изменения</button>
                </div>
            </div>
        </div>
    `;
}

// Модалка управления картами
function renderCardsModal() {
    if (!AppState.showCardsModal || !AppState.currentUser) return '';
    
    const userCards = AppState.currentUser.cards || [];
    
    return `
        <div class="modal-overlay" onclick="closeCardsModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-close" onclick="closeCardsModal()">✕</div>
                <h2 style="margin-bottom:20px;">Мои банковские карты</h2>
                
                <div style="margin-bottom:20px;">
                    ${userCards.length === 0 ? 
                        '<p style="text-align:center; color:var(--text-secondary);">У вас пока нет сохраненных карт</p>' : 
                        userCards.map((card, index) => `
                            <div style="display:flex; align-items:center; justify-content:space-between; padding:15px; border:2px solid ${AppState.selectedCardId === card.id ? 'var(--accent)' : 'var(--border)'}; border-radius:10px; margin-bottom:10px; cursor:pointer;" onclick="selectCard(${card.id})">
                                <div style="display:flex; align-items:center; gap:15px;">
                                    <i class="fas fa-credit-card" style="font-size:24px; color:var(--accent);"></i>
                                    <div>
                                        <div><strong>${card.cardNumber}</strong></div>
                                        <div style="font-size:12px; color:var(--text-secondary);">${card.cardHolder} • ${card.expiryDate}</div>
                                    </div>
                                </div>
                                <div>
                                    <i class="fas fa-trash" style="color:var(--danger); cursor:pointer; margin-right:10px;" onclick="deleteCard(${card.id}, event)"></i>
                                    ${AppState.selectedCardId === card.id ? '<i class="fas fa-check-circle" style="color:var(--success);"></i>' : ''}
                                </div>
                            </div>
                        `).join('')
                    }
                </div>
                
                <div style="border-top:1px solid var(--border); padding-top:20px;">
                    <h3 style="margin-bottom:15px;">Добавить новую карту</h3>
                    <div class="form-group">
                        <label>Номер карты</label>
                        <input type="text" id="newCardNumber" placeholder="1234 5678 9012 3456">
                    </div>
                    <div class="form-group">
                        <label>Владелец карты</label>
                        <input type="text" id="newCardHolder" placeholder="IVAN PETROV">
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                        <div class="form-group">
                            <label>Срок действия</label>
                            <input type="text" id="newCardExpiry" placeholder="MM/YY">
                        </div>
                        <div class="form-group">
                            <label>CVV</label>
                            <input type="password" id="newCardCvv" placeholder="123">
                        </div>
                    </div>
                    <button class="btn btn-primary" onclick="addCard()">Добавить карту</button>
                </div>
            </div>
        </div>
    `;
}

// Открытие/закрытие модалки карт
function openCardsModal() { AppState.showCardsModal = true; renderApp(); }
function closeCardsModal() { AppState.showCardsModal = false; renderApp(); }

// Выбор карты
function selectCard(cardId) {
    AppState.selectedCardId = cardId;
    AppState.lastCardId = cardId;
    Storage.set('lastCardId', cardId);
    renderApp();
    showNotification('Карта выбрана', 'success');
}

// Удаление карты
function deleteCard(cardId, e) {
    e.stopPropagation();
    if (confirm('Удалить эту карту?')) {
        if (AppState.currentUser && AppState.currentUser.cards) {
            AppState.currentUser.cards = AppState.currentUser.cards.filter(c => c.id !== cardId);
            if (AppState.selectedCardId === cardId) {
                AppState.selectedCardId = null;
                AppState.lastCardId = null;
                Storage.remove('lastCardId');
            }
            Storage.set('user', AppState.currentUser);
            renderApp();
            showNotification('Карта удалена', 'success');
        }
    }
}

// Добавление карты
function addCard() {
    const cardNumber = document.getElementById('newCardNumber')?.value;
    const cardHolder = document.getElementById('newCardHolder')?.value;
    const cardExpiry = document.getElementById('newCardExpiry')?.value;
    const cardCvv = document.getElementById('newCardCvv')?.value;
    
    if (!cardNumber || !cardHolder || !cardExpiry || !cardCvv) {
        return showNotification('Заполните все поля', 'error');
    }
    
    // Простейшая валидация
    if (cardNumber.replace(/\s/g, '').length < 16) {
        return showNotification('Введите корректный номер карты', 'error');
    }
    
    if (cardCvv.length < 3) {
        return showNotification('Введите корректный CVV', 'error');
    }
    
    const newCard = {
        id: Date.now(),
        cardNumber: cardNumber,
        cardHolder: cardHolder,
        expiryDate: cardExpiry,
        lastFour: cardNumber.slice(-4)
    };
    
    if (!AppState.currentUser.cards) {
        AppState.currentUser.cards = [];
    }
    
    AppState.currentUser.cards.push(newCard);
    Storage.set('user', AppState.currentUser);
    
    // Очищаем поля
    document.getElementById('newCardNumber').value = '';
    document.getElementById('newCardHolder').value = '';
    document.getElementById('newCardExpiry').value = '';
    document.getElementById('newCardCvv').value = '';
    
    renderApp();
    showNotification('Карта добавлена', 'success');
}

// Открытие/закрытие редактирования
function openEditProfileModal() { AppState.showEditProfileModal = true; renderApp(); }
function closeEditProfileModal() { AppState.showEditProfileModal = false; renderApp(); }

// Сохранение профиля
function saveProfile() {
    const name = document.getElementById('editName')?.value;
    const email = document.getElementById('editEmail')?.value;
    const phone = document.getElementById('editPhone')?.value;
    const address = document.getElementById('editAddress')?.value;
    
    if (!name) return showNotification('Введите имя', 'error');
    if (!validateEmail(email)) return showNotification('Введите корректный email', 'error');
    if (phone && !validatePhone(phone)) return showNotification('Введите корректный телефон (только цифры, 10-15 символов)', 'error');
    
    if (AppState.currentUser) {
        AppState.currentUser.name = name;
        AppState.currentUser.email = email;
        AppState.currentUser.phone = phone;
        AppState.currentUser.address = address;
        
        const userIndex = USERS.findIndex(u => u.id === AppState.currentUser.id);
        if (userIndex !== -1) {
            USERS[userIndex] = { ...USERS[userIndex], ...AppState.currentUser };
        }
        
        Storage.set('user', AppState.currentUser);
        closeEditProfileModal();
        showNotification('Профиль обновлен', 'success');
        renderApp();
    }
}

// Страница заказов
function renderOrdersPage() {
    if (!AppState.currentUser) return navigateTo('home');
    
    const userOrders = ORDERS.filter(o => o.userId === AppState.currentUser.id)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    return `
        <div class="profile-container">
            <h2 style="margin-bottom:20px;">Мои заказы</h2>
            ${userOrders.length === 0 ? 
                '<p style="text-align:center; padding:30px;">У вас пока нет заказов</p>' : 
                userOrders.map(o => renderOrderCard(o, true)).join('')
            }
        </div>
    `;
}

// Карточка заказа
function renderOrderCard(order, showActions = false) {
    const statusText = {
        'pending': 'Ожидает',
        'preparing': 'Готовится',
        'ready': 'Готов',
        'delivered': 'Доставлен'
    };
    
    const statusClasses = {
        'pending': 'status-pending',
        'preparing': 'status-preparing',
        'ready': 'status-ready',
        'delivered': 'status-delivered'
    };
    
    const paymentMethodText = order.paymentMethod === 'cash' ? 'Наличные' : 'Карта';
    const deliveryTypeText = order.deliveryType === 'delivery' ? 'Доставка' : 
                            order.deliveryType === 'dinein' ? 'В зале' : 'Самовывоз';
    
    return `
        <div class="order-card">
            <div class="order-header">
                <span>Заказ №${order.id} от ${formatDate(order.date)}</span>
                <span class="order-status ${statusClasses[order.status]}">${statusText[order.status]}</span>
            </div>
            <div class="order-items">
                ${order.items.map(i => `${i.name} x${i.quantity}`).join(', ')}
            </div>
            <div class="order-footer">
                <span>Сумма: ${formatPrice(order.total)}</span>
                <span>${deliveryTypeText} • ${paymentMethodText}</span>
            </div>
            ${order.tableNumber ? `<div style="margin-top:5px; font-size:12px; color:var(--accent);"><i class="fas fa-chair"></i> Столик №${order.tableNumber}</div>` : ''}
            ${order.preparationTime ? `<div style="margin-top:5px; font-size:12px; color:var(--text-secondary);"><i class="far fa-clock"></i> Готовность: ${order.preparationTime}</div>` : ''}
            ${showActions ? `
                <div style="margin-top:15px; display:flex; gap:10px;">
                    <button class="btn btn-secondary" onclick="repeatOrder(${order.id})">
                        <i class="fas fa-redo"></i> Повторить заказ
                    </button>
                    <button class="btn btn-primary" onclick="printReceipt(${order.id})">
                        <i class="fas fa-print"></i> Чек
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

// Повторить заказ
function repeatOrder(orderId) {
    const order = ORDERS.find(o => o.id === orderId);
    if (order) {
        AppState.cart = order.items.map(i => {
            const dish = MENU_ITEMS.find(d => d.id === i.id) || i;
            return { ...dish, quantity: i.quantity };
        });
        AppState.cartOpen = true;
        showNotification('Заказ добавлен в корзину', 'success');
        renderApp();
    }
}

// Админ-панель
function renderAdminPage() {
    if (!AppState.currentUser || AppState.currentUser.role !== 'admin') return navigateTo('home');
    
    const stats = {
        orders: ORDERS.length,
        pending: ORDERS.filter(o => o.status === 'pending').length,
        users: USERS.length,
        revenue: ORDERS.reduce((s, o) => s + o.total, 0)
    };
    
    return `
        <div class="admin-container">
            <h1 style="margin-bottom:30px;">Админ-панель GourmetPlace</h1>
            
            <div class="admin-stats">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-shopping-cart"></i></div>
                    <div class="stat-value">${stats.orders}</div>
                    <div class="stat-label">Всего заказов</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-clock"></i></div>
                    <div class="stat-value">${stats.pending}</div>
                    <div class="stat-label">В ожидании</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-users"></i></div>
                    <div class="stat-value">${stats.users}</div>
                    <div class="stat-label">Пользователей</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-ruble-sign"></i></div>
                    <div class="stat-value">${formatPrice(stats.revenue)}</div>
                    <div class="stat-label">Выручка</div>
                </div>
            </div>
            
            <h2 style="margin:30px 0 20px;">Управление заказами</h2>
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>№</th>
                        <th>Дата</th>
                        <th>Клиент</th>
                        <th>Телефон</th>
                        <th>Сумма</th>
                        <th>Тип</th>
                        <th>Оплата</th>
                        <th>Статус</th>
                        <th>Действия</th>
                    </tr>
                </thead>
                <tbody>
                    ${ORDERS.map(o => {
                        const user = USERS.find(u => u.id === o.userId);
                        const paymentText = o.paymentMethod === 'cash' ? '💵 Наличные' : '💳 Карта';
                        const deliveryTypeText = o.deliveryType === 'delivery' ? '📦 Доставка' : 
                                                o.deliveryType === 'dinein' ? '🏠 В зале' : '🏃 Самовывоз';
                        return `
                            <tr>
                                <td>#${o.id}</td>
                                <td>${formatDate(o.date)}</td>
                                <td>${user?.name || 'Неизвестно'}</td>
                                <td>${o.deliveryPhone || user?.phone || '-'}</td>
                                <td>${formatPrice(o.total)}</td>
                                <td>${deliveryTypeText}${o.tableNumber ? ` (ст.${o.tableNumber})` : ''}</td>
                                <td>${paymentText}</td>
                                <td>
                                    <select class="status-select" onchange="updateOrderStatus(${o.id}, this.value)">
                                        <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Ожидает</option>
                                        <option value="preparing" ${o.status === 'preparing' ? 'selected' : ''}>Готовится</option>
                                        <option value="ready" ${o.status === 'ready' ? 'selected' : ''}>Готов</option>
                                        <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Доставлен</option>
                                    </select>
                                </td>
                                <td>
                                    <button class="btn btn-primary" onclick="printReceipt(${o.id})">
                                        <i class="fas fa-print"></i> Чек
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
            
            <h2 style="margin:30px 0 20px;">Бронирование столиков</h2>
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Столик</th>
                        <th>Дата</th>
                        <th>Время</th>
                        <th>Клиент</th>
                        <th>Заказ</th>
                    </tr>
                </thead>
                <tbody>
                    ${typeof TABLE_BOOKINGS !== 'undefined' ? TABLE_BOOKINGS.map(b => {
                        const user = USERS.find(u => u.id === b.userId);
                        const order = ORDERS.find(o => o.id === b.orderId);
                        return `
                            <tr>
                                <td><strong>№${b.tableNumber}</strong></td>
                                <td>${b.date}</td>
                                <td>${b.time}</td>
                                <td>${user?.name || 'Неизвестно'}</td>
                                <td>#${b.orderId} (${formatPrice(order?.total || 0)})</td>
                            </tr>
                        `;
                    }).join('') : '<tr><td colspan="5" class="text-center">Нет бронирований</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

// Обновление статуса заказа
function updateOrderStatus(orderId, newStatus) {
    const order = ORDERS.find(o => o.id === orderId);
    if (order) {
        order.status = newStatus;
        showNotification('Статус заказа обновлен', 'success');
        renderApp();
    }
}

// Корзина
function renderCartDrawer() {
    const subtotal = AppState.cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0);
    const delivery = AppState.deliveryType === 'delivery' ? 200 : 0;
    const total = subtotal - AppState.bonusUsed + delivery;
    
    const userCards = AppState.currentUser?.cards || [];
    const selectedCard = userCards.find(c => c.id === AppState.selectedCardId);
    
    return `
        <div class="cart-drawer ${AppState.cartOpen ? 'open' : ''}">
            <div class="cart-header">
                <h2 class="cart-title">Корзина</h2>
                <div class="close-cart" onclick="toggleCart()">✕</div>
            </div>
            
            <div class="cart-items">
                ${AppState.cart.length ? AppState.cart.map(renderCartItem).join('') : 
                  '<p class="text-center" style="padding:30px;">Корзина пуста</p>'}
            </div>
            
            ${AppState.cart.length ? `
                <div class="delivery-options">
                    <h3 style="margin-bottom:10px;">Способ получения</h3>
                    <div class="delivery-option ${AppState.deliveryType === 'pickup' ? 'selected' : ''}" 
                         onclick="setDeliveryType('pickup')">
                        <input type="radio" name="delivery" ${AppState.deliveryType === 'pickup' ? 'checked' : ''}> 
                        Самовывоз (бесплатно)
                    </div>
                    <div class="delivery-option ${AppState.deliveryType === 'delivery' ? 'selected' : ''}" 
                         onclick="setDeliveryType('delivery')">
                        <input type="radio" name="delivery" ${AppState.deliveryType === 'delivery' ? 'checked' : ''}> 
                        Доставка (+200 ₽, мин. заказ ${AppState.minDeliverySum} ₽)
                    </div>
                    <div class="delivery-option ${AppState.deliveryType === 'dinein' ? 'selected' : ''}" 
                         onclick="setDeliveryType('dinein')">
                        <input type="radio" name="delivery" ${AppState.deliveryType === 'dinein' ? 'checked' : ''}> 
                        В зале (бронирование столика)
                    </div>
                </div>
                
                ${AppState.deliveryType === 'dinein' ? renderTableSelection() : ''}
                
                <div class="payment-options" style="margin:20px 0;">
                    <h3 style="margin-bottom:10px;">Способ оплаты</h3>
                    <div class="delivery-option ${AppState.paymentMethod === 'cash' ? 'selected' : ''}" 
                         onclick="setPaymentMethod('cash')">
                        <input type="radio" name="payment" ${AppState.paymentMethod === 'cash' ? 'checked' : ''}> 
                        💵 Наличные
                    </div>
                    <div class="delivery-option ${AppState.paymentMethod === 'card' ? 'selected' : ''}" 
                         onclick="setPaymentMethod('card')">
                        <input type="radio" name="payment" ${AppState.paymentMethod === 'card' ? 'checked' : ''}> 
                        💳 Банковская карта
                    </div>
                    
                    ${AppState.paymentMethod === 'card' && AppState.currentUser ? `
                        <div style="margin-top:15px; padding:15px; background:var(--bg-secondary); border-radius:10px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                                <span style="font-weight:600;">Выберите карту:</span>
                                <button class="btn btn-secondary" onclick="openCardsModal()" style="padding:5px 10px;">
                                    <i class="fas fa-plus"></i> Управление
                                </button>
                            </div>
                            ${userCards.length === 0 ? 
                                '<p style="text-align:center; color:var(--text-secondary);">Нет сохраненных карт</p>' : 
                                userCards.map(card => `
                                    <div style="display:flex; align-items:center; gap:10px; padding:10px; border:2px solid ${AppState.selectedCardId === card.id ? 'var(--accent)' : 'transparent'}; border-radius:8px; margin-bottom:5px; cursor:pointer; background:var(--card-bg);" onclick="selectCard(${card.id})">
                                        <i class="fas fa-credit-card" style="color:var(--accent);"></i>
                                        <div style="flex:1;">
                                            <div><strong>${card.cardNumber}</strong></div>
                                            <div style="font-size:11px; color:var(--text-secondary);">${card.cardHolder}</div>
                                        </div>
                                        ${AppState.selectedCardId === card.id ? '<i class="fas fa-check-circle" style="color:var(--success);"></i>' : ''}
                                    </div>
                                `).join('')
                            }
                        </div>
                    ` : ''}
                </div>
                
                ${AppState.currentUser?.bonus ? `
                    <div class="bonus-section">
                        <h3>Бонусы: ${AppState.currentUser.bonus} ₽</h3>
                        <p style="font-size:12px; color:var(--text-secondary); margin-bottom:10px;">
                            Можно списать до 30% от суммы заказа
                        </p>
                        <div class="bonus-input">
                            <input 
                                type="number" 
                                id="bonusInput" 
                                placeholder="Списать бонусы" 
                                value="${AppState.bonusUsed || ''}" 
                                oninput="applyBonuses(this.value)"
                                min="0" 
                                max="${Math.min(AppState.currentUser.bonus, Math.floor(subtotal * 0.3))}"
                            >
                            <button class="apply-bonus" onclick="applyBonusesMax()">Макс</button>
                        </div>
                    </div>
                ` : ''}
                
                <div class="cart-summary">
                    <div class="summary-row">
                        <span>Подытог:</span>
                        <span>${formatPrice(subtotal)}</span>
                    </div>
                    ${AppState.bonusUsed ? `
                        <div class="summary-row">
                            <span>Бонусы:</span>
                            <span>-${formatPrice(AppState.bonusUsed)}</span>
                        </div>
                    ` : ''}
                    ${delivery ? `
                        <div class="summary-row">
                            <span>Доставка:</span>
                            <span>200 ₽</span>
                        </div>
                    ` : ''}
                    <div class="summary-row total">
                        <span>ИТОГО:</span>
                        <span>${formatPrice(total)}</span>
                    </div>
                </div>
                
                <button class="checkout-btn" onclick="openCheckoutModal()" 
                        ${!AppState.currentUser ? 'disabled' : 
                          (AppState.deliveryType === 'delivery' && total < AppState.minDeliverySum) ? 'disabled' : 
                          (AppState.deliveryType === 'dinein' && !AppState.selectedTable) ? 'disabled' : ''}>
                    ${!AppState.currentUser ? 'Войдите для заказа' : 
                      (AppState.deliveryType === 'delivery' && total < AppState.minDeliverySum) ? 
                      `Мин. сумма ${AppState.minDeliverySum} ₽` : 
                      (AppState.deliveryType === 'dinein' && !AppState.selectedTable) ?
                      'Выберите столик' : 'Оформить заказ'}
                </button>
            ` : ''}
        </div>
    `;
}

// Выбор столика
function renderTableSelection() {
    const tables = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    
    return `
        <div class="table-selection">
            <h3 style="margin-bottom:15px;">Выберите столик</h3>
            <div class="tables-grid">
                ${tables.map(num => {
                    const isBooked = AppState.bookedTables.includes(num);
                    return `
                        <div class="table-option ${AppState.selectedTable === num ? 'selected' : ''} ${isBooked ? 'booked' : ''}"
                             onclick="${!isBooked ? `selectTable(${num})` : ''}">
                            <div class="table-number">${num}</div>
                            <div class="table-info">
                                <div>Столик ${num}</div>
                                <div class="table-status">${isBooked ? 'Занят' : 'Свободен'}</div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

// Выбор столика
function selectTable(tableNumber) {
    AppState.selectedTable = tableNumber;
    renderApp();
    showNotification(`Столик №${tableNumber} выбран`, 'success');
}

// Рендеринг элемента корзины
function renderCartItem(item) {
    return `
        <div class="cart-item">
            <div class="cart-item-image" style="background-image: url('${item.image || 'assets/images/default-dish.jpg'}'); background-size: cover;"></div>
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
                <div class="cart-item-controls">
                    <button class="quantity-btn" onclick="updateCartQuantity(${item.id}, ${item.quantity - 1})">-</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateCartQuantity(${item.id}, ${item.quantity + 1})">+</button>
                    <i class="fas fa-trash remove-item" onclick="removeFromCart(${item.id})"></i>
                </div>
            </div>
        </div>
    `;
}

// Модалка оформления заказа
function renderCheckoutModal() {
    if (!AppState.showCheckoutModal) return '';
    
    const today = new Date().toISOString().split('T')[0];
    const userCards = AppState.currentUser?.cards || [];
    const selectedCard = userCards.find(c => c.id === AppState.selectedCardId);
    
    // Временные слоты для выбора времени готовности
    const timeSlots = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];
    
    return `
        <div class="modal-overlay" onclick="closeCheckoutModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-close" onclick="closeCheckoutModal()">✕</div>
                <h2 style="margin-bottom:20px;">Оформление заказа</h2>
                
                ${AppState.deliveryType === 'delivery' ? `
                    <div class="form-group">
                        <label>Адрес доставки *</label>
                        <input type="text" id="checkoutAddress" value="${AppState.lastAddress}" 
                               placeholder="Улица, дом, квартира" required>
                    </div>
                ` : ''}
                
                <div class="form-group">
                    <label>Телефон *</label>
                    <input type="tel" id="checkoutPhone" value="${AppState.lastPhone || AppState.currentUser?.phone || ''}" 
                           placeholder="+79991234567" required>
                </div>
                
                ${AppState.deliveryType !== 'dinein' ? `
                    <div class="form-group">
                        <label>Дата доставки</label>
                        <input type="date" id="checkoutDate" min="${today}" value="${today}">
                    </div>
                    
                    <div class="form-group">
                        <label>Время доставки</label>
                        <select id="checkoutTime">
                            <option value="asap">Как можно скорее</option>
                            <option value="10-12">10:00 - 12:00</option>
                            <option value="12-14">12:00 - 14:00</option>
                            <option value="14-16">14:00 - 16:00</option>
                            <option value="16-18">16:00 - 18:00</option>
                            <option value="18-20">18:00 - 20:00</option>
                            <option value="20-22">20:00 - 22:00</option>
                        </select>
                    </div>
                ` : `
                    <div class="form-group">
                        <label>Время готовности</label>
                        <select id="preparationTime">
                            <option value="asap">Как можно скорее</option>
                            ${timeSlots.map(time => `<option value="${time}">${time}</option>`).join('')}
                        </select>
                    </div>
                `}
                
                <div style="margin:20px 0; padding:15px; background:var(--bg-secondary); border-radius:10px;">
                    <h3 style="margin-bottom:10px;">Способ оплаты</h3>
                    <div style="display:flex; gap:20px; margin-bottom:15px;">
                        <label style="display:flex; align-items:center; gap:5px;">
                            <input type="radio" name="paymentMethod" value="cash" ${AppState.paymentMethod === 'cash' ? 'checked' : ''} onchange="setPaymentMethod('cash')"> Наличные
                        </label>
                        <label style="display:flex; align-items:center; gap:5px;">
                            <input type="radio" name="paymentMethod" value="card" ${AppState.paymentMethod === 'card' ? 'checked' : ''} onchange="setPaymentMethod('card')"> Карта
                        </label>
                    </div>
                    
                    ${AppState.paymentMethod === 'card' && AppState.currentUser ? `
                        <div>
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                                <span style="font-weight:600;">Выберите карту:</span>
                                <button class="btn btn-secondary" onclick="openCardsModal()" style="padding:5px 10px;">
                                    <i class="fas fa-plus"></i> Добавить
                                </button>
                            </div>
                            ${userCards.length === 0 ? 
                                '<p style="text-align:center; color:var(--text-secondary);">Нет сохраненных карт</p>' : 
                                userCards.map(card => `
                                    <div style="display:flex; align-items:center; gap:10px; padding:10px; border:2px solid ${AppState.selectedCardId === card.id ? 'var(--accent)' : 'transparent'}; border-radius:8px; margin-bottom:5px; cursor:pointer; background:var(--card-bg);" onclick="selectCard(${card.id})">
                                        <i class="fas fa-credit-card" style="color:var(--accent);"></i>
                                        <div style="flex:1;">
                                            <div><strong>${card.cardNumber}</strong></div>
                                            <div style="font-size:11px; color:var(--text-secondary);">${card.cardHolder}</div>
                                        </div>
                                        ${AppState.selectedCardId === card.id ? '<i class="fas fa-check-circle" style="color:var(--success);"></i>' : ''}
                                    </div>
                                `).join('')
                            }
                            ${AppState.paymentMethod === 'card' && AppState.selectedCardId ? 
                                `<p style="margin-top:10px; font-size:12px; color:var(--success);"><i class="fas fa-check-circle"></i> Карта выбрана</p>` : 
                                AppState.paymentMethod === 'card' && userCards.length > 0 ?
                                `<p style="margin-top:10px; font-size:12px; color:var(--warning);"><i class="fas fa-exclamation-triangle"></i> Выберите карту</p>` : ''}
                        </div>
                    ` : ''}
                </div>
                
                <button class="btn btn-primary" style="width:100%; margin-top:20px;" onclick="finalizeOrder()">
                    Подтвердить заказ
                </button>
            </div>
        </div>
    `;
}

// Открытие/закрытие модалки оформления
function openCheckoutModal() {
    if (!AppState.currentUser) return openAuthModal();
    if (!AppState.cart.length) return showNotification('Корзина пуста', 'error');
    
    const total = AppState.cart.reduce((s, i) => s + i.price * i.quantity, 0) - AppState.bonusUsed + 
                  (AppState.deliveryType === 'delivery' ? 200 : 0);
    
    if (AppState.deliveryType === 'delivery' && total < AppState.minDeliverySum) {
        return showNotification(`Минимальная сумма заказа для доставки ${AppState.minDeliverySum} ₽`, 'error');
    }
    
    if (AppState.deliveryType === 'dinein' && !AppState.selectedTable) {
        return showNotification('Выберите столик', 'error');
    }
    
    // Если выбрана оплата картой, но нет выбранной карты
    if (AppState.paymentMethod === 'card') {
        const userCards = AppState.currentUser?.cards || [];
        if (userCards.length === 0) {
            if (!confirm('У вас нет сохраненных карт. Хотите добавить карту сейчас?')) {
                return;
            }
            openCardsModal();
            return;
        }
        if (!AppState.selectedCardId) {
            showNotification('Выберите карту для оплаты', 'warning');
            return;
        }
    }
    
    AppState.showCheckoutModal = true;
    renderApp();
}

function closeCheckoutModal() {
    AppState.showCheckoutModal = false;
    renderApp();
}

// Установка способа оплаты
function setPaymentMethod(method) {
    AppState.paymentMethod = method;
    renderApp();
}

// Установка типа доставки
function setDeliveryType(type) {
    AppState.deliveryType = type;
    if (type !== 'dinein') {
        AppState.selectedTable = null;
    }
    renderApp();
}

// Финализация заказа
function finalizeOrder() {
    const address = AppState.deliveryType === 'delivery' ? document.getElementById('checkoutAddress')?.value : '';
    const phone = document.getElementById('checkoutPhone')?.value;
    const date = document.getElementById('checkoutDate')?.value;
    const time = document.getElementById('checkoutTime')?.value;
    const preparationTime = document.getElementById('preparationTime')?.value;
    
    if (!phone) return showNotification('Введите телефон', 'error');
    if (!validatePhone(phone)) return showNotification('Введите корректный телефон (только цифры, 10-15 символов)', 'error');
    
    if (AppState.deliveryType === 'delivery') {
        if (!address) return showNotification('Введите адрес доставки', 'error');
        if (!validateAddress(address)) return showNotification('Введите корректный адрес', 'error');
    }
    
    // Проверка способа оплаты
    if (AppState.paymentMethod === 'card') {
        const userCards = AppState.currentUser?.cards || [];
        if (userCards.length === 0) {
            return showNotification('Добавьте карту для оплаты', 'error');
        }
        if (!AppState.selectedCardId) {
            return showNotification('Выберите карту для оплаты', 'error');
        }
    }
    
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    if (address) {
        AppState.lastAddress = address;
        Storage.set('lastAddress', address);
    }
    AppState.lastPhone = cleanPhone;
    Storage.set('lastPhone', cleanPhone);
    
    const subtotal = AppState.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const delivery = AppState.deliveryType === 'delivery' ? 200 : 0;
    const total = subtotal - AppState.bonusUsed + delivery;
    
    const newOrder = {
        id: ORDERS.length + 1,
        userId: AppState.currentUser.id,
        items: AppState.cart.map(i => ({
            id: i.id,
            name: i.name,
            price: i.price,
            quantity: i.quantity
        })),
        subtotal: subtotal,
        bonusUsed: AppState.bonusUsed,
        total: total,
        status: 'pending',
        date: new Date().toISOString(),
        deliveryType: AppState.deliveryType,
        deliveryAddress: address,
        deliveryPhone: cleanPhone,
        deliveryDate: date,
        deliveryTime: time,
        preparationTime: preparationTime,
        tableNumber: AppState.selectedTable,
        paymentMethod: AppState.paymentMethod,
        cardId: AppState.paymentMethod === 'card' ? AppState.selectedCardId : null
    };
    
    ORDERS.unshift(newOrder);
    
    // Если заказ в зале, добавляем бронирование
    if (AppState.deliveryType === 'dinein' && AppState.selectedTable) {
        if (typeof TABLE_BOOKINGS !== 'undefined') {
            TABLE_BOOKINGS.push({
                tableNumber: AppState.selectedTable,
                date: date || new Date().toISOString().split('T')[0],
                time: preparationTime || '18:00',
                userId: AppState.currentUser.id,
                orderId: newOrder.id
            });
        }
        AppState.bookedTables.push(AppState.selectedTable);
    }
    
    const earnedBonus = Math.floor(subtotal * 0.05);
    AppState.currentUser.bonus = (AppState.currentUser.bonus || 0) - AppState.bonusUsed + earnedBonus;
    Storage.set('user', AppState.currentUser);
    
    AppState.cart = [];
    AppState.bonusUsed = 0;
    AppState.cartOpen = false;
    AppState.showCheckoutModal = false;
    AppState.selectedTable = null;
    
    showNotification(`Заказ №${newOrder.id} оформлен! Начислено ${earnedBonus} бонусов`, 'success');
    renderApp();
}

// Авторизация
function renderAuthModal() {
    if (!AppState.showAuthModal) return '';
    
    return `
        <div class="modal-overlay" onclick="closeAuthModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-close" onclick="closeAuthModal()">✕</div>
                
                <div class="auth-tabs">
                    <div class="auth-tab ${AppState.authTab === 'login' ? 'active' : ''}" 
                         onclick="switchAuthTab('login')">Вход</div>
                    <div class="auth-tab ${AppState.authTab === 'register' ? 'active' : ''}" 
                         onclick="switchAuthTab('register')">Регистрация</div>
                </div>
                
                ${AppState.authTab === 'login' ? renderLoginForm() : renderRegisterForm()}
            </div>
        </div>
    `;
}

function renderLoginForm() {
    return `
        <form class="auth-form" onsubmit="handleLogin(event)">
            <div class="form-group">
                <label>Email</label>
                <input type="email" id="loginEmail" placeholder="user@example.com" required>
            </div>
            <div class="form-group">
                <label>Пароль</label>
                <input type="password" id="loginPassword" placeholder="••••••••" required>
            </div>
            <button type="submit" class="btn btn-primary">Войти</button>
        </form>
    `;
}

function renderRegisterForm() {
    return `
        <form class="auth-form" onsubmit="handleRegister(event)">
            <div class="form-group">
                <label>Имя *</label>
                <input type="text" id="regName" placeholder="Иван Петров" required>
            </div>
            <div class="form-group">
                <label>Email *</label>
                <input type="email" id="regEmail" placeholder="user@example.com" required>
            </div>
            <div class="form-group">
                <label>Телефон</label>
                <input type="tel" id="regPhone" placeholder="+79991234567">
            </div>
            <div class="form-group">
                <label>Адрес</label>
                <input type="text" id="regAddress" placeholder="ул. Пушкина, 10">
            </div>
            <div class="form-group">
                <label>Пароль *</label>
                <input type="password" id="regPassword" placeholder="••••••••" required>
            </div>
            <div class="form-group">
                <label>Подтверждение пароля *</label>
                <input type="password" id="regConfirm" placeholder="••••••••" required>
            </div>
            <button type="submit" class="btn btn-primary">Зарегистрироваться</button>
        </form>
    `;
}

// Обработчики авторизации
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const pass = document.getElementById('loginPassword').value;
    
    const user = USERS.find(u => u.email === email && u.password === pass);
    
    if (user) {
        AppState.currentUser = { ...user, cards: user.cards || [] };
        delete AppState.currentUser.password;
        Storage.set('user', AppState.currentUser);
        closeAuthModal();
        showNotification(`Добро пожаловать, ${user.name}!`, 'success');
        renderApp();
    } else {
        showNotification('Неверный email или пароль', 'error');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const phone = document.getElementById('regPhone').value;
    const address = document.getElementById('regAddress').value;
    const pass = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regConfirm').value;
    
    if (!name || !email || !pass) {
        return showNotification('Заполните все обязательные поля', 'error');
    }
    
    if (!validateEmail(email)) {
        return showNotification('Введите корректный email', 'error');
    }
    
    if (pass !== confirm) {
        return showNotification('Пароли не совпадают', 'error');
    }
    
    if (phone && !validatePhone(phone)) {
        return showNotification('Введите корректный телефон (только цифры, 10-15 символов)', 'error');
    }
    
    if (USERS.some(u => u.email === email)) {
        return showNotification('Пользователь с таким email уже существует', 'error');
    }
    
    const newUser = {
        id: USERS.length + 1,
        name,
        email,
        phone: phone || '',
        address: address || '',
        password: pass,
        role: 'user',
        bonus: 100,
        cards: []
    };
    
    USERS.push(newUser);
    AppState.currentUser = { ...newUser };
    delete AppState.currentUser.password;
    Storage.set('user', AppState.currentUser);
    
    closeAuthModal();
    showNotification('Регистрация успешна! Вы получили 100 бонусов', 'success');
    renderApp();
}

function logout() {
    if (confirm('Вы уверены, что хотите выйти?')) {
        AppState.currentUser = null;
        AppState.cart = [];
        AppState.bonusUsed = 0;
        AppState.selectedCardId = null;
        Storage.remove('user');
        Storage.remove('lastCardId');
        showNotification('Вы вышли из аккаунта', 'info');
        navigateTo('home');
    }
}

// Функции корзины
function toggleCart() { AppState.cartOpen = !AppState.cartOpen; renderApp(); }
function toggleTheme() { 
    AppState.isDark = !AppState.isDark; 
    document.body.classList.toggle('dark', AppState.isDark);
    Storage.set('theme', AppState.isDark ? 'dark' : 'light');
    renderApp();
}
function toggleBonusPopup() { AppState.showBonusPopup = !AppState.showBonusPopup; renderApp(); }

function addToCart(e, itemId) {
    e.stopPropagation();
    const item = MENU_ITEMS.find(i => i.id === itemId);
    const existing = AppState.cart.find(i => i.id === itemId);
    
    if (existing) {
        existing.quantity++;
    } else {
        AppState.cart.push({ ...item, quantity: 1 });
    }
    
    renderApp();
    showNotification(`${item.name} добавлен в корзину`, 'success');
}

function updateCartQuantity(itemId, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(itemId);
        return;
    }
    const item = AppState.cart.find(i => i.id === itemId);
    if (item) {
        item.quantity = newQuantity;
        renderApp();
    }
}

function removeFromCart(itemId) {
    AppState.cart = AppState.cart.filter(i => i.id !== itemId);
    if (!AppState.cart.length) AppState.bonusUsed = 0;
    renderApp();
    showNotification('Товар удален из корзины', 'warning');
}

function applyBonuses(value) {
    const bonusValue = parseInt(value) || 0;
    const subtotal = AppState.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const maxBonus = Math.min(
        AppState.currentUser?.bonus || 0,
        Math.floor(subtotal * 0.3)
    );
    AppState.bonusUsed = Math.min(bonusValue, maxBonus);
    renderApp();
}

function applyBonusesMax() {
    const subtotal = AppState.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const maxBonus = Math.min(
        AppState.currentUser?.bonus || 0,
        Math.floor(subtotal * 0.3)
    );
    AppState.bonusUsed = maxBonus;
    const input = document.getElementById('bonusInput');
    if (input) input.value = maxBonus;
    renderApp();
}

// Функции меню
function filterByCategory(category) {
    AppState.selectedCategory = category;
    renderApp();
}

function changeSort(sortBy) {
    AppState.sortBy = sortBy;
    renderApp();
}

// Навигация
function navigateTo(page) {
    AppState.currentPage = page;
    AppState.cartOpen = false;
    AppState.showBonusPopup = false;
    renderApp();
}

// Уведомления
function showNotification(message, type = 'success') {
    const id = Date.now();
    AppState.notifications.push({ id, message, type });
    renderApp();
    
    setTimeout(() => {
        AppState.notifications = AppState.notifications.filter(n => n.id !== id);
        renderApp();
    }, 3000);
}

function renderNotifications() {
    return AppState.notifications.map(n => 
        `<div class="notification ${n.type}">${n.message}</div>`
    ).join('');
}

// Функции для чека
function printReceipt(orderId) {
    const order = ORDERS.find(o => o.id === orderId);
    const user = USERS.find(u => u.id === order.userId);
    if (order && user) {
        generateReceipt(order, user);
    } else {
        showNotification('Ошибка при создании чека', 'error');
    }
}

// Экспорт функций
window.navigateTo = navigateTo;
window.toggleCart = toggleCart;
window.toggleTheme = toggleTheme;
window.toggleBonusPopup = toggleBonusPopup;
window.openAuthModal = () => { AppState.showAuthModal = true; renderApp(); };
window.closeAuthModal = () => { AppState.showAuthModal = false; renderApp(); };
window.switchAuthTab = (tab) => { AppState.authTab = tab; renderApp(); };
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.logout = logout;
window.filterByCategory = filterByCategory;
window.changeSort = changeSort;
window.addToCart = addToCart;
window.updateCartQuantity = updateCartQuantity;
window.removeFromCart = removeFromCart;
window.setDeliveryType = setDeliveryType;
window.setPaymentMethod = setPaymentMethod;
window.selectTable = selectTable;
window.applyBonuses = applyBonuses;
window.applyBonusesMax = applyBonusesMax;
window.openCheckoutModal = openCheckoutModal;
window.closeCheckoutModal = closeCheckoutModal;
window.finalizeOrder = finalizeOrder;
window.openDishModal = openDishModal;
window.repeatOrder = repeatOrder;
window.updateOrderStatus = updateOrderStatus;
window.printReceipt = printReceipt;
window.deleteReview = deleteReview;
window.openEditProfileModal = openEditProfileModal;
window.closeEditProfileModal = closeEditProfileModal;
window.saveProfile = saveProfile;
window.performSearch = performSearch;
window.clearSearch = clearSearch;
window.handleSearchKeyPress = handleSearchKeyPress;
window.openCardsModal = openCardsModal;
window.closeCardsModal = closeCardsModal;
window.addCard = addCard;
window.selectCard = selectCard;
window.deleteCard = deleteCard;