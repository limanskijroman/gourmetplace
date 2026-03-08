// Генерация чека
function generateReceipt(order, user) {
    // Создаем контейнер для чека
    const receiptContainer = document.createElement('div');
    receiptContainer.style.position = 'fixed';
    receiptContainer.style.top = '0';
    receiptContainer.style.left = '0';
    receiptContainer.style.width = '100%';
    receiptContainer.style.height = '100%';
    receiptContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    receiptContainer.style.display = 'flex';
    receiptContainer.style.alignItems = 'center';
    receiptContainer.style.justifyContent = 'center';
    receiptContainer.style.zIndex = '9999';
    
    // Создаем сам чек
    const receipt = document.createElement('div');
    receipt.style.backgroundColor = '#fff';
    receipt.style.color = '#333';
    receipt.style.width = '400px';
    receipt.style.maxHeight = '90vh';
    receipt.style.overflowY = 'auto';
    receipt.style.borderRadius = '10px';
    receipt.style.padding = '20px';
    receipt.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.2)';
    receipt.style.fontFamily = 'Courier New, monospace';
    receipt.style.position = 'relative';
    
    // Кнопка закрытия
    const closeButton = document.createElement('button');
    closeButton.innerHTML = '✕';
    closeButton.style.position = 'absolute';
    closeButton.style.top = '10px';
    closeButton.style.right = '10px';
    closeButton.style.width = '30px';
    closeButton.style.height = '30px';
    closeButton.style.borderRadius = '50%';
    closeButton.style.border = 'none';
    closeButton.style.backgroundColor = '#f0f0f0';
    closeButton.style.cursor = 'pointer';
    closeButton.style.fontSize = '16px';
    closeButton.style.display = 'flex';
    closeButton.style.alignItems = 'center';
    closeButton.style.justifyContent = 'center';
    closeButton.onclick = () => document.body.removeChild(receiptContainer);
    
    // Заголовок чека
    const title = document.createElement('h2');
    title.style.textAlign = 'center';
    title.style.color = '#c0392b';
    title.style.marginBottom = '10px';
    title.style.fontFamily = 'Arial, sans-serif';
    title.textContent = 'GOURMETPLACE';
    
    const subtitle = document.createElement('div');
    subtitle.style.textAlign = 'center';
    subtitle.style.marginBottom = '20px';
    subtitle.style.fontSize = '14px';
    subtitle.style.color = '#666';
    subtitle.textContent = 'Ресторан премиум-класса';
    
    // Линия-разделитель
    const line = document.createElement('hr');
    line.style.border = 'none';
    line.style.borderTop = '2px dashed #c0392b';
    line.style.margin = '15px 0';
    
    // Информация о заказе
    const info = document.createElement('div');
    info.style.marginBottom = '20px';
    info.style.fontSize = '14px';
    
    const date = new Date(order.date);
    const formattedDate = date.toLocaleDateString('ru-RU', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
    
    const paymentMethodText = order.paymentMethod === 'cash' ? 'Наличные' : 'Банковская карта';
    const deliveryTypeText = order.deliveryType === 'delivery' ? 'Доставка' : 
                            order.deliveryType === 'dinein' ? 'В зале' : 'Самовывоз';
    
    info.innerHTML = `
        <p><strong>ЗАКАЗ № ${order.id}</strong></p>
        <p>от ${formattedDate}</p>
        <p>Клиент: ${user.name}</p>
        <p>Телефон: ${order.deliveryPhone || user.phone || 'Не указан'}</p>
        ${order.deliveryAddress ? `<p>Адрес доставки: ${order.deliveryAddress}</p>` : ''}
        ${order.tableNumber ? `<p>Столик №: ${order.tableNumber}</p>` : ''}
        <p>Тип заказа: ${deliveryTypeText}</p>
        <p>Оплата: ${paymentMethodText}</p>
        ${order.preparationTime ? `<p>Время готовности: ${order.preparationTime}</p>` : ''}
    `;
    
    // Таблица товаров
    const table = document.createElement('div');
    table.style.marginBottom = '20px';
    
    // Заголовки таблицы
    const header = document.createElement('div');
    header.style.display = 'grid';
    header.style.gridTemplateColumns = '2fr 0.5fr 0.8fr 0.8fr';
    header.style.fontWeight = 'bold';
    header.style.borderBottom = '2px solid #c0392b';
    header.style.paddingBottom = '5px';
    header.style.marginBottom = '10px';
    header.innerHTML = `
        <span>Наименование</span>
        <span style="text-align: center;">Кол-во</span>
        <span style="text-align: right;">Цена</span>
        <span style="text-align: right;">Сумма</span>
    `;
    
    table.appendChild(header);
    
    // Товары
    let subtotal = 0;
    
    order.items.forEach(item => {
        const itemSum = item.price * item.quantity;
        subtotal += itemSum;
        
        const row = document.createElement('div');
        row.style.display = 'grid';
        row.style.gridTemplateColumns = '2fr 0.5fr 0.8fr 0.8fr';
        row.style.marginBottom = '5px';
        row.style.fontSize = '13px';
        row.innerHTML = `
            <span>${item.name}</span>
            <span style="text-align: center;">${item.quantity}</span>
            <span style="text-align: right;">${item.price} ₽</span>
            <span style="text-align: right;">${itemSum} ₽</span>
        `;
        
        table.appendChild(row);
    });
    
    // Разделитель
    const separator = document.createElement('hr');
    separator.style.border = 'none';
    separator.style.borderTop = '1px dashed #999';
    separator.style.margin = '10px 0';
    
    // Итоги
    const deliveryCost = order.deliveryType === 'delivery' ? 200 : 0;
    
    const totals = document.createElement('div');
    totals.style.marginBottom = '20px';
    totals.style.fontSize = '14px';
    
    let totalsHtml = `
        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
            <span>Подытог:</span>
            <span>${subtotal} ₽</span>
        </div>
    `;
    
    if (order.bonusUsed) {
        totalsHtml += `
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px; color: #27ae60;">
                <span>Бонусы:</span>
                <span>-${order.bonusUsed} ₽</span>
            </div>
        `;
    }
    
    if (deliveryCost > 0) {
        totalsHtml += `
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <span>Доставка:</span>
                <span>${deliveryCost} ₽</span>
            </div>
        `;
    }
    
    totalsHtml += `
        <div style="display: flex; justify-content: space-between; margin-top: 10px; padding-top: 10px; border-top: 2px solid #c0392b; font-weight: bold; font-size: 16px;">
            <span>ИТОГО:</span>
            <span style="color: #c0392b;">${order.total} ₽</span>
        </div>
    `;
    
    totals.innerHTML = totalsHtml;
    
    // Информация о карте (если оплата картой)
    if (order.paymentMethod === 'card' && order.cardId && user.cards) {
        const card = user.cards.find(c => c.id === order.cardId);
        if (card) {
            const cardInfo = document.createElement('div');
            cardInfo.style.marginBottom = '15px';
            cardInfo.style.padding = '10px';
            cardInfo.style.backgroundColor = '#f9f9f9';
            cardInfo.style.borderRadius = '5px';
            cardInfo.style.fontSize = '13px';
            cardInfo.innerHTML = `
                <p><strong>Карта:</strong> ${card.cardNumber}</p>
                <p><strong>Владелец:</strong> ${card.cardHolder}</p>
            `;
            receipt.appendChild(cardInfo);
        }
    }
    
    // НДС
    const payment = document.createElement('div');
    payment.style.marginBottom = '15px';
    payment.style.fontSize = '13px';
    payment.style.padding = '10px';
    payment.style.backgroundColor = '#f9f9f9';
    payment.style.borderRadius = '5px';
    payment.innerHTML = `
        <p><strong>Способ оплаты:</strong> ${paymentMethodText}</p>
        <p><strong>НДС итога:</strong> ${Math.round(order.total * 0.1)} ₽</p>
    `;
    
    // Благодарность
    const thanks = document.createElement('div');
    thanks.style.textAlign = 'center';
    thanks.style.marginTop = '20px';
    thanks.style.paddingTop = '15px';
    thanks.style.borderTop = '2px dashed #c0392b';
    thanks.style.fontWeight = 'bold';
    thanks.style.color = '#c0392b';
    thanks.style.fontSize = '16px';
    thanks.innerHTML = `
        <p>СПАСИБО ЗА ПОКУПКУ!</p>
        <p style="font-size: 12px; font-weight: normal; color: #666;">Ждем вас снова в GourmetPlace</p>
    `;
    
    // Кнопка печати
    const printBtn = document.createElement('button');
    printBtn.textContent = 'Распечатать чек';
    printBtn.style.display = 'block';
    printBtn.style.width = '100%';
    printBtn.style.padding = '12px';
    printBtn.style.marginTop = '20px';
    printBtn.style.backgroundColor = '#c0392b';
    printBtn.style.color = 'white';
    printBtn.style.border = 'none';
    printBtn.style.borderRadius = '5px';
    printBtn.style.fontSize = '16px';
    printBtn.style.cursor = 'pointer';
    printBtn.onclick = () => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Чек №${order.id}</title>
                    <style>
                        body { font-family: 'Courier New', monospace; padding: 20px; max-width: 400px; margin: 0 auto; }
                        h2 { text-align: center; color: #c0392b; }
                        hr { border: none; border-top: 2px dashed #c0392b; }
                        table { width: 100%; border-collapse: collapse; }
                        th { text-align: left; border-bottom: 2px solid #c0392b; }
                        td { padding: 3px 0; }
                        .total { font-weight: bold; border-top: 2px solid #c0392b; }
                        .thanks { text-align: center; margin-top: 20px; color: #c0392b; }
                    </style>
                </head>
                <body>
                    ${receipt.outerHTML}
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
    };
    
    // Собираем все вместе
    receipt.appendChild(closeButton);
    receipt.appendChild(title);
    receipt.appendChild(subtitle);
    receipt.appendChild(line.cloneNode(true));
    receipt.appendChild(info);
    receipt.appendChild(line.cloneNode(true));
    receipt.appendChild(table);
    receipt.appendChild(separator.cloneNode(true));
    receipt.appendChild(totals);
    receipt.appendChild(payment);
    receipt.appendChild(thanks);
    receipt.appendChild(printBtn);
    
    receiptContainer.appendChild(receipt);
    document.body.appendChild(receiptContainer);
}

// Форматирование цены
function formatPrice(price) {
    return new Intl.NumberFormat('ru-RU', { 
        style: 'currency', 
        currency: 'RUB',
        minimumFractionDigits: 0 
    }).format(price);
}

// Форматирование даты
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

// Валидация email
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Валидация телефона
function validatePhone(phone) {
    const re = /^\+?[\d\s\-\(\)]{10,}$/;
    return re.test(phone);
}

// Валидация адреса
function validateAddress(address) {
    return address && address.trim().length > 5;
}

// Локальное хранилище
const Storage = {
    get: (key) => {
        try { return JSON.parse(localStorage.getItem(key)); }
        catch { return null; }
    },
    set: (key, value) => {
        localStorage.setItem(key, JSON.stringify(value));
    },
    remove: (key) => {
        localStorage.removeItem(key);
    }
};

// Сортировка меню
function sortMenuItems(items, sortBy) {
    const sorted = [...items];
    switch(sortBy) {
        case 'price-asc': return sorted.sort((a, b) => a.price - b.price);
        case 'price-desc': return sorted.sort((a, b) => b.price - a.price);
        case 'rating': return sorted.sort((a, b) => b.rating - a.rating);
        case 'popular': return sorted.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
        default: return sorted;
    }
}

// Фильтрация меню
function filterMenuItems(items, category, searchQuery) {
    let filtered = [...items];
    if (category && category !== 'all') {
        filtered = filtered.filter(item => item.category === category);
    }
    if (searchQuery && searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        filtered = filtered.filter(item => 
            item.name.toLowerCase().includes(query) || 
            item.description.toLowerCase().includes(query) ||
            (item.ingredients && item.ingredients.some(i => i.toLowerCase().includes(query)))
        );
    }
    return filtered;
}

// Экспорт функций
window.formatPrice = formatPrice;
window.formatDate = formatDate;
window.validateEmail = validateEmail;
window.validatePhone = validatePhone;
window.validateAddress = validateAddress;
window.Storage = Storage;
window.sortMenuItems = sortMenuItems;
window.filterMenuItems = filterMenuItems;
window.generateReceipt = generateReceipt;