// Placeholder SVG для демонстрации (если изображение не загружается)
const createPlaceholder = (text) => {
    const svg = `<svg width="1000" height="1333" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="grad${text.replace(/\s/g, '')}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#8B0000;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#5C0000;stop-opacity:1" />
            </linearGradient>
        </defs>
        <rect width="1000" height="1333" fill="url(#grad${text.replace(/\s/g, '')})"/>
        <text x="500" y="650" font-family="Arial, sans-serif" font-size="50" font-weight="bold" fill="white" text-anchor="middle">FLEEXSTORE</text>
        <text x="500" y="720" font-family="Arial, sans-serif" font-size="35" fill="rgba(255,255,255,0.9)" text-anchor="middle">${text}</text>
    </svg>`;
    return 'data:image/svg+xml;base64,' + btoa(svg);
};

// Функция для создания пустых категорий товаров
function createDefaultProducts() {
    return {
        jeans: [],
        zipHoodie: []
    };
}

// Состояние приложения
let products = { jeans: [], zipHoodie: [] };
let cart = [];
let currentProduct = null;
let isAdmin = false;
let salesData = [];

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    loadProductsFromStorage();
    initializeProducts();
    initializeEventListeners();
    loadCartFromStorage();
    loadSalesData();
});

// Загрузка товаров из localStorage или использование дефолтных (ПУСТЫХ!)
function loadProductsFromStorage() {
    const saved = localStorage.getItem('fleexstore_products');
    if (saved) {
        try {
            const savedProducts = JSON.parse(saved);
            products.jeans = savedProducts.jeans || [];
            products.zipHoodie = savedProducts.zipHoodie || [];
        } catch (e) {
            console.error('Ошибка загрузки товаров:', e);
            products.jeans = [];
            products.zipHoodie = [];
        }
    } else {
        // Если нет сохраненных данных, используем ПУСТЫЕ массивы
        products.jeans = [];
        products.zipHoodie = [];
    }
}

// Инициализация товаров
function initializeProducts() {
    const jeansGrid = document.getElementById('jeansGrid');
    const zipHoodieGrid = document.getElementById('zipHoodieGrid');
    
    // Очищаем сетки перед добавлением
    jeansGrid.innerHTML = '';
    zipHoodieGrid.innerHTML = '';
    
    // Добавляем товары только если они есть
    products.jeans.forEach(product => {
        jeansGrid.appendChild(createProductCard(product));
    });
    
    products.zipHoodie.forEach(product => {
        zipHoodieGrid.appendChild(createProductCard(product));
    });
}

// Создание карточки товара
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <img src="${product.images[0]}" alt="${product.name}" class="product-image" onerror="this.src='${createPlaceholder(product.name)}'">
        <div class="product-card-info">
            <h3 class="product-name">${product.name}</h3>
            <p class="product-card-price">${product.price}₽</p>
        </div>
    `;
    
    card.addEventListener('click', () => openProductModal(product));
    
    return card;
}

// Открытие модала товара
function openProductModal(product) {
    currentProduct = product;
    const modal = document.getElementById('productModal');
    const mainImage = document.getElementById('modalMainImage');
    const thumbsContainer = document.getElementById('galleryThumbs');
    const productName = document.getElementById('modalProductName');
    const productPrice = document.getElementById('modalProductPrice');
    
    // Устанавливаем основное изображение
    mainImage.src = product.images[0];
    mainImage.onerror = () => { mainImage.src = createPlaceholder(product.name); };
    
    // Создаем превью
    thumbsContainer.innerHTML = '';
    product.images.forEach((img, index) => {
        const thumb = document.createElement('div');
        thumb.className = `gallery-thumb ${index === 0 ? 'active' : ''}`;
        thumb.innerHTML = `<img src="${img}" alt="${product.name}" onerror="this.src='${createPlaceholder(product.name)}'">`;
        thumb.addEventListener('click', () => {
            mainImage.src = img;
            mainImage.onerror = () => { mainImage.src = createPlaceholder(product.name); };
            document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
            thumb.classList.add('active');
        });
        thumbsContainer.appendChild(thumb);
    });
    
    productName.textContent = product.name;
    productPrice.textContent = `${product.price}₽`;
    
    modal.classList.add('active');
}

// Инициализация обработчиков событий
function initializeEventListeners() {
    // Кнопки навигации
    document.getElementById('searchBtn').addEventListener('click', openSearchModal);
    document.getElementById('cartBtn').addEventListener('click', openCartModal);
    
    // Закрытие модалов
    document.getElementById('closeSearch').addEventListener('click', closeSearchModal);
    document.getElementById('closeCart').addEventListener('click', closeCartModal);
    document.getElementById('closeProduct').addEventListener('click', closeProductModal);
    document.getElementById('closeCheckout').addEventListener('click', closeCheckoutModal);
    
    // Закрытие по клику вне модала
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('search-modal')) closeSearchModal();
        if (e.target.classList.contains('cart-modal')) closeCartModal();
        if (e.target.classList.contains('product-modal')) closeProductModal();
        if (e.target.classList.contains('checkout-modal')) closeCheckoutModal();
    });
    
    // Поиск
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    
    // Добавление в корзину
    document.getElementById('addToCartBtn').addEventListener('click', addToCart);
    
    // Оформление заказа
    document.getElementById('checkoutBtn').addEventListener('click', openCheckoutModal);
    document.getElementById('orderForm').addEventListener('submit', handleOrder);
    
    // Информация о размерах
    document.getElementById('sizeInfoBtn').addEventListener('click', toggleSizeInfo);
    
    // Админ панель
    document.getElementById('adminLoginBtn').addEventListener('click', toggleAdminPanel);
    document.getElementById('closeAdmin').addEventListener('click', closeAdminPanel);
    document.getElementById('addProductBtn').addEventListener('click', openProductAddModal);
    document.getElementById('closeProductAdd').addEventListener('click', closeProductAddModal);
    document.getElementById('addProductForm').addEventListener('submit', handleAddProduct);
}

// Поиск
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    const resultsContainer = document.getElementById('searchResults');
    
    if (!query) {
        resultsContainer.innerHTML = '';
        return;
    }
    
    const allProducts = [...products.jeans, ...products.zipHoodie];
    const results = allProducts.filter(p => 
        p.name.toLowerCase().includes(query) || 
        p.category.includes(query)
    );
    
    if (results.length === 0) {
        resultsContainer.innerHTML = '<p style="color: var(--gray-text); padding: 20px;">Ничего не найдено</p>';
        return;
    }
    
    resultsContainer.innerHTML = results.map(p => {
        const productJson = JSON.stringify(p).replace(/"/g, '&quot;');
        return `
            <div class="search-result-item" style="display: flex; gap: 15px; padding: 15px; background: var(--black); border-radius: 8px; margin-bottom: 10px; cursor: pointer; transition: all 0.3s ease;" 
                 onmouseover="this.style.background='var(--dark-bg)'" 
                 onmouseout="this.style.background='var(--black)'"
                 onclick='openProductModal(${productJson})'>
                <img src="${p.images[0]}" alt="${p.name}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 6px;" onerror="this.src='${createPlaceholder(p.name)}'">
                <div>
                    <h4 style="margin-bottom: 5px;">${p.name}</h4>
                    <p style="color: var(--primary-red); font-family: 'Bebas Neue', cursive; font-size: 18px;">${p.price}₽</p>
                </div>
            </div>
        `;
    }).join('');
}

// Модалы
function openSearchModal() {
    document.getElementById('searchModal').classList.add('active');
    document.getElementById('searchInput').focus();
}

function closeSearchModal() {
    document.getElementById('searchModal').classList.remove('active');
    document.getElementById('searchInput').value = '';
    document.getElementById('searchResults').innerHTML = '';
}

function openCartModal() {
    document.getElementById('cartModal').classList.add('active');
    updateCartDisplay();
}

function closeCartModal() {
    document.getElementById('cartModal').classList.remove('active');
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
}

function openCheckoutModal() {
    if (cart.length === 0) {
        showNotification('Корзина пуста!');
        return;
    }
    
    // Формируем текст с товарами из корзины
    const cartItemsText = cart.map(item => `${item.name} - ${item.price}₽`).join('\n');
    const totalPrice = cart.reduce((sum, item) => sum + item.price, 0);
    
    const prefilledText = `Здравствуйте, хочу заказать:\n\n${cartItemsText}\n\nИтого: ${totalPrice.toLocaleString('ru-RU')}₽\n\nМои замеры:\nРост: \nВес: \nДлина: \nПолупояс: `;
    
    // Заполняем текстовое поле
    document.querySelector('textarea[name="measurements"]').value = prefilledText;
    
    closeCartModal();
    document.getElementById('checkoutModal').classList.add('active');
}

function closeCheckoutModal() {
    document.getElementById('checkoutModal').classList.remove('active');
}

function toggleSizeInfo() {
    const sizeInfoText = document.getElementById('sizeInfoText');
    sizeInfoText.classList.toggle('active');
}

// Корзина
function addToCart() {
    if (!currentProduct) return;
    
    cart.push({
        ...currentProduct,
        cartId: Date.now()
    });
    
    updateCartCount();
    saveCartToStorage();
    closeProductModal();
    showNotification('Товар добавлен в корзину!');
}

function removeFromCart(cartId) {
    cart = cart.filter(item => item.cartId !== cartId);
    updateCartCount();
    updateCartDisplay();
    saveCartToStorage();
    showNotification('Товар удален из корзины');
}

function updateCartCount() {
    document.getElementById('cartCount').textContent = cart.length;
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p style="color: var(--gray-text); padding: 20px; text-align: center;">Корзина пуста</p>';
        cartTotal.textContent = '0₽';
        return;
    }
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.images[0]}" alt="${item.name}" class="cart-item-image" onerror="this.src='${createPlaceholder(item.name)}'">
            <div class="cart-item-info">
                <h4 class="cart-item-name">${item.name}</h4>
                <p class="cart-item-price">${item.price}₽</p>
            </div>
            <button class="cart-item-remove" onclick="removeFromCart(${item.cartId})">×</button>
        </div>
    `).join('');
    
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    cartTotal.textContent = `${total.toLocaleString('ru-RU')}₽`;
}

function saveCartToStorage() {
    localStorage.setItem('fleexstore_cart', JSON.stringify(cart));
}

function loadCartFromStorage() {
    const saved = localStorage.getItem('fleexstore_cart');
    if (saved) {
        cart = JSON.parse(saved);
        updateCartCount();
    }
}

// Оформление заказа
function handleOrder(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const orderData = {
        fullName: formData.get('fullName'),
        telegram: formData.get('telegram'),
        phone: formData.get('phone'),
        measurements: formData.get('measurements'),
        items: cart,
        total: cart.reduce((sum, item) => sum + item.price, 0)
    };
    
    // Формируем сообщение для отправки
    const message = `🛍 НОВЫЙ ЗАКАЗ\n\n👤 ${orderData.fullName}\n📱 ${orderData.telegram}\n☎️ ${orderData.phone}\n\n${orderData.measurements}`;
    
    // Открываем Telegram с предзаполненным сообщением
    const telegramUsername = 'flex_sn';
    const telegramUrl = `https://t.me/${telegramUsername}?text=${encodeURIComponent(message)}`;
    window.open(telegramUrl, '_blank');
    
    // Сохраняем заказ в статистику
    saveSaleData(orderData);
    
    // Очищаем корзину
    cart = [];
    updateCartCount();
    saveCartToStorage();
    
    // Закрываем модал и показываем уведомление
    closeCheckoutModal();
    showNotification('Переадресация в Telegram для отправки заказа!');
    
    // Сбрасываем форму
    e.target.reset();
}

// Уведомления
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--primary-red);
        color: white;
        padding: 20px 30px;
        border-radius: 12px;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        font-weight: 600;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Сохранение товаров в localStorage
function saveProductsToStorage() {
    localStorage.setItem('fleexstore_products', JSON.stringify({
        jeans: products.jeans,
        zipHoodie: products.zipHoodie
    }));
}

function saveSaleData(orderData) {
    salesData.push({
        ...orderData,
        date: new Date().toISOString()
    });
    localStorage.setItem('fleexstore_sales', JSON.stringify(salesData));
}

function loadSalesData() {
    const saved = localStorage.getItem('fleexstore_sales');
    if (saved) {
        salesData = JSON.parse(saved);
    }
}

// Админ панель
function toggleAdminPanel() {
    const password = prompt('Введите пароль администратора:');
    if (password === 'admin123') {
        isAdmin = true;
        document.getElementById('adminPanel').classList.add('active');
        updateAdminPanel();
    } else {
        alert('Неверный пароль!');
    }
}

function closeAdminPanel() {
    document.getElementById('adminPanel').classList.remove('active');
    isAdmin = false;
}

function openProductAddModal() {
    document.getElementById('productAddModal').style.display = 'flex';
}

function closeProductAddModal() {
    document.getElementById('productAddModal').style.display = 'none';
    document.getElementById('addProductForm').reset();
}

// Конвертация файла в Base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Обработка добавления товара
async function handleAddProduct(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const name = formData.get('productName');
    const price = parseInt(formData.get('productPrice'));
    const category = formData.get('productCategory');
    
    // Получаем файлы изображений
    const image1 = formData.get('productImage1');
    const image2 = formData.get('productImage2');
    const image3 = formData.get('productImage3');
    
    try {
        // Конвертируем изображения в Base64
        const images = await Promise.all([
            fileToBase64(image1),
            fileToBase64(image2),
            fileToBase64(image3)
        ]);
        
        // Генерируем новый ID
        const allProducts = [...products.jeans, ...products.zipHoodie];
        const maxId = allProducts.length > 0 ? Math.max(...allProducts.map(p => p.id), 0) : 0;
        const newId = maxId + 1;
        
        // Создаем новый товар
        const newProduct = {
            id: newId,
            name: name,
            price: price,
            category: category,
            images: images
        };
        
        // Добавляем в соответствующую категорию
        if (category === 'jeans') {
            products.jeans.push(newProduct);
        } else if (category === 'zip-hoodie') {
            products.zipHoodie.push(newProduct);
        }
        
        // Сохраняем в localStorage
        saveProductsToStorage();
        
        // Обновляем отображение
        initializeProducts();
        updateAdminPanel();
        closeProductAddModal();
        
        showNotification('Товар успешно добавлен!');
    } catch (error) {
        console.error('Ошибка при добавлении товара:', error);
        showNotification('Ошибка при добавлении товара!');
    }
}

function deleteProduct(productId, category) {
    if (!confirm('Вы уверены, что хотите удалить этот товар?')) return;
    
    if (category === 'jeans') {
        products.jeans = products.jeans.filter(p => p.id !== productId);
    } else if (category === 'zip-hoodie') {
        products.zipHoodie = products.zipHoodie.filter(p => p.id !== productId);
    }
    
    // Сохраняем в localStorage
    saveProductsToStorage();
    
    // Обновляем отображение
    initializeProducts();
    updateAdminPanel();
    
    showNotification('Товар удален!');
}

function updateAdminPanel() {
    const statsContainer = document.getElementById('salesStats');
    const productsContainer = document.getElementById('adminProductsList');
    
    // Статистика продаж
    const totalSales = salesData.reduce((sum, sale) => sum + sale.total, 0);
    const totalOrders = salesData.length;
    
    statsContainer.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 20px;">
            <div style="background: var(--black); padding: 20px; border-radius: 12px;">
                <h4 style="color: var(--gray-text); margin-bottom: 10px;">Всего заказов</h4>
                <p style="font-size: 32px; font-family: 'Bebas Neue', cursive; color: var(--primary-red);">${totalOrders}</p>
            </div>
            <div style="background: var(--black); padding: 20px; border-radius: 12px;">
                <h4 style="color: var(--gray-text); margin-bottom: 10px;">Общая сумма</h4>
                <p style="font-size: 32px; font-family: 'Bebas Neue', cursive; color: var(--primary-red);">${totalSales.toLocaleString('ru-RU')}₽</p>
            </div>
        </div>
        <div style="max-height: 400px; overflow-y: auto;">
            ${salesData.length > 0 ? salesData.map(sale => `
                <div style="background: var(--black); padding: 15px; border-radius: 8px; margin-bottom: 10px;">
                    <p><strong>${sale.fullName}</strong> - ${sale.total}₽</p>
                    <p style="font-size: 12px; color: var(--gray-text);">${new Date(sale.date).toLocaleString('ru-RU')}</p>
                </div>
            `).join('') : '<p style="color: var(--gray-text); padding: 20px;">Нет продаж</p>'}
        </div>
    `;
    
    // Список товаров
    const allProducts = [...products.jeans, ...products.zipHoodie];
    productsContainer.innerHTML = allProducts.length > 0 ? allProducts.map(p => `
        <div style="background: var(--black); padding: 15px; border-radius: 8px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 15px;">
                <img src="${p.images[0]}" alt="${p.name}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px;" onerror="this.src='${createPlaceholder(p.name)}'">
                <div>
                    <p><strong>${p.name}</strong></p>
                    <p style="color: var(--primary-red);">${p.price}₽</p>
                    <p style="font-size: 12px; color: var(--gray-text);">${p.category}</p>
                </div>
            </div>
            <button onclick="deleteProduct(${p.id}, '${p.category}')" style="background: var(--primary-red); border: none; color: white; padding: 8px 16px; border-radius: 6px; cursor: pointer;">Удалить</button>
        </div>
    `).join('') : '<p style="color: var(--gray-text); padding: 20px;">Нет товаров. Добавьте первый товар через кнопку выше!</p>';
}

// ФУНКЦИЯ ДЛЯ ПОЛНОЙ ОЧИСТКИ - используйте в консоли браузера если нужно
function clearAllData() {
    if (confirm('Вы уверены? Это удалит ВСЕ товары и заказы!')) {
        localStorage.removeItem('fleexstore_products');
        localStorage.removeItem('fleexstore_cart');
        localStorage.removeItem('fleexstore_sales');
        location.reload();
    }
}

// Добавляем анимации в CSS через JavaScript
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Глобальные функции для использования в HTML
window.openProductModal = openProductModal;
window.removeFromCart = removeFromCart;
window.deleteProduct = deleteProduct;
window.clearAllData = clearAllData;
