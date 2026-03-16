// ============================================================
// VELO 07 | ПОЛНАЯ ЛОГИКА
// ============================================================

let master = "";
let masterCart = [];
let editCart = [];
let currentWorkPrice = 0;
let currentEditWorkPrice = 0;
let chart = null;

const SYSTEM_PASSWORD = "0907";

// ===== АВТОРИЗАЦИЯ =====
function checkPassword() {
    const password = document.getElementById('passwordInput').value;
    const errorDiv = document.getElementById('passwordError');
    
    if (password === SYSTEM_PASSWORD) {
        document.getElementById('passwordContainer').style.display = 'none';
        document.getElementById('loginSuccess').classList.remove('d-none');
        document.getElementById('masterSelection').classList.remove('d-none');
        document.getElementById('passwordInput').value = '';
        errorDiv.classList.add('d-none');
    } else {
        errorDiv.classList.remove('d-none');
    }
}

function logout() {
    document.getElementById('masterDashboard').classList.add('d-none');
    document.getElementById('adminDashboard').classList.add('d-none');
    document.getElementById('auth').classList.remove('d-none');
    document.getElementById('masterSelection').classList.remove('d-none');
    
    masterCart = [];
    editCart = [];
    currentWorkPrice = 0;
    currentEditWorkPrice = 0;
    
    document.getElementById('masterDiscount').value = '';
    document.getElementById('editDiscount').value = '';
}

function selectMaster(name) {
    master = name;
    document.getElementById('auth').classList.add('d-none');
    
    if (master === 'ADMIN') {
        document.getElementById('adminDashboard').classList.remove('d-none');
        
        const today = new Date();
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        
        document.getElementById('startDate').value = formatDate(firstDay);
        document.getElementById('endDate').value = formatDate(lastDay);
        
        setupEditSearch();
        loadStatsByDate();
    } else {
        document.getElementById('masterDashboard').classList.remove('d-none');
        document.getElementById('currentMaster').innerText = master;
        
        setupMasterSearch();
        resetWork();
        document.getElementById('masterDiscount').value = '';
        updateMasterTotals();
    }
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// ===== РАБОТА =====
function addWork(amount) {
    currentWorkPrice += amount;
    document.getElementById('workAmount').innerText = currentWorkPrice + ' сом';
    updateMasterTotals();
}

function resetWork() {
    currentWorkPrice = 0;
    document.getElementById('workAmount').innerText = '0 сом';
    updateMasterTotals();
}

function addEditWork(amount) {
    currentEditWorkPrice += amount;
    document.getElementById('editWorkAmount').innerText = currentEditWorkPrice + ' сом';
    updateEditTotals();
}

function resetEditWork() {
    currentEditWorkPrice = 0;
    document.getElementById('editWorkAmount').innerText = '0 сом';
    updateEditTotals();
}

// ===== ПОИСК =====
function setupMasterSearch() {
    const searchInput = document.getElementById('masterPartSearch');
    const resultsDiv = document.getElementById('masterSearchResults');
    if (!searchInput) return;
    
    searchInput.addEventListener('input', async (e) => {
        const query = e.target.value.trim();
        if (query.length < 1) {
            resultsDiv.classList.add('d-none');
            return;
        }
        
        try {
            const res = await fetch(`/api/parts/search?q=${query}`);
            const parts = await res.json();
            
            if (parts.length === 0) {
                resultsDiv.classList.add('d-none');
                return;
            }
            
            resultsDiv.innerHTML = parts.map(p => `
                <div class="search-result-item">
                    <div>
                        <div class="fw-bold">${p.name}</div>
                        <div class="small">ШК: ${p.barcode} | В наличии: ${p.stock} шт</div>
                        <div class="price-tag">${p.price} сом/шт</div>
                    </div>
                    <button class="search-result-add" onclick="addToMasterCart(${p.id}, '${p.name}', ${p.price})">➕</button>
                </div>
            `).join('');
            
            resultsDiv.classList.remove('d-none');
        } catch (error) {
            console.error("Ошибка поиска:", error);
        }
    });
    
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !resultsDiv.contains(e.target)) {
            resultsDiv.classList.add('d-none');
        }
    });
}

function setupEditSearch() {
    const searchInput = document.getElementById('editPartSearch');
    const resultsDiv = document.getElementById('editSearchResults');
    if (!searchInput) return;
    
    searchInput.addEventListener('input', async (e) => {
        const query = e.target.value.trim();
        if (query.length < 1) {
            resultsDiv.classList.add('d-none');
            return;
        }
        
        try {
            const res = await fetch(`/api/parts/search?q=${query}`);
            const parts = await res.json();
            
            if (parts.length === 0) {
                resultsDiv.classList.add('d-none');
                return;
            }
            
            resultsDiv.innerHTML = parts.map(p => `
                <div class="search-result-item">
                    <div>
                        <div class="fw-bold">${p.name}</div>
                        <div class="small">ШК: ${p.barcode} | В наличии: ${p.stock} шт</div>
                        <div class="price-tag">${p.price} сом/шт</div>
                    </div>
                    <button class="search-result-add" onclick="addToEditCart(${p.id}, '${p.name}', ${p.price})">➕</button>
                </div>
            `).join('');
            
            resultsDiv.classList.remove('d-none');
        } catch (error) {
            console.error("Ошибка поиска:", error);
        }
    });
    
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !resultsDiv.contains(e.target)) {
            resultsDiv.classList.add('d-none');
        }
    });
}

function handleMasterSearchKey(e) {
    if (e.key === 'Enter') {
        setTimeout(() => {
            const firstResult = document.querySelector('#masterSearchResults .search-result-add');
            if (firstResult) firstResult.click();
        }, 100);
    }
}

function handleEditSearchKey(e) {
    if (e.key === 'Enter') {
        setTimeout(() => {
            const firstResult = document.querySelector('#editSearchResults .search-result-add');
            if (firstResult) firstResult.click();
        }, 100);
    }
}

// ===== КОРЗИНА =====
function addToMasterCart(id, name, price) {
    const existing = masterCart.find(item => item.id === id);
    if (existing) {
        existing.quantity++;
    } else {
        masterCart.push({ id, name, price, quantity: 1 });
    }
    
    renderMasterCart();
    document.getElementById('masterSearchResults').classList.add('d-none');
    document.getElementById('masterPartSearch').value = '';
    updateMasterTotals();
}

function addToEditCart(id, name, price) {
    const existing = editCart.find(item => item.id === id);
    if (existing) {
        existing.quantity++;
    } else {
        editCart.push({ id, name, price, quantity: 1 });
    }
    
    renderEditCart();
    document.getElementById('editSearchResults').classList.add('d-none');
    document.getElementById('editPartSearch').value = '';
    updateEditTotals();
}

function renderMasterCart() {
    const container = document.getElementById('masterCartContainer');
    if (!container) return;
    
    if (masterCart.length === 0) {
        container.innerHTML = '<div class="text-center opacity-50">Запчасти не выбраны</div>';
        return;
    }
    
    let total = 0;
    const itemsHtml = masterCart.map((item, index) => {
        const itemSum = item.price * item.quantity;
        total += itemSum;
        return `
            <div class="part-item">
                <div><span class="fw-bold">${item.name}</span><br><small>${item.price} сом/шт</small></div>
                <div>
                    <div class="cart-controls">
                        <button onclick="changeMasterQuantity(${index}, -1)">−</button>
                        <span>${item.quantity}</span>
                        <button onclick="changeMasterQuantity(${index}, 1)">+</button>
                        <button class="btn-del" onclick="removeFromMasterCart(${index})">✕</button>
                    </div>
                    <div class="text-end price-tag">=${itemSum} сом</div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = itemsHtml + `<div class="cart-summary">ВСЕГО: <span class="price-tag">${total} сом</span></div>`;
}

function renderEditCart() {
    const container = document.getElementById('editCartContainer');
    if (!container) return;
    
    if (editCart.length === 0) {
        container.innerHTML = '<div class="text-center opacity-50">Запчасти не выбраны</div>';
        return;
    }
    
    let total = 0;
    const itemsHtml = editCart.map((item, index) => {
        const itemSum = item.price * item.quantity;
        total += itemSum;
        return `
            <div class="part-item">
                <div><span class="fw-bold">${item.name}</span><br><small>${item.price} сом/шт</small></div>
                <div>
                    <div class="cart-controls">
                        <button onclick="changeEditQuantity(${index}, -1)">−</button>
                        <span>${item.quantity}</span>
                        <button onclick="changeEditQuantity(${index}, 1)">+</button>
                        <button class="btn-del" onclick="removeFromEditCart(${index})">✕</button>
                    </div>
                    <div class="text-end price-tag">=${itemSum} сом</div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = itemsHtml + `<div class="cart-summary">ВСЕГО: <span class="price-tag">${total} сом</span></div>`;
}

function changeMasterQuantity(index, delta) {
    const item = masterCart[index];
    if (!item) return;
    
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
        removeFromMasterCart(index);
    } else {
        item.quantity = newQty;
        renderMasterCart();
        updateMasterTotals();
    }
}

function changeEditQuantity(index, delta) {
    const item = editCart[index];
    if (!item) return;
    
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
        removeFromEditCart(index);
    } else {
        item.quantity = newQty;
        renderEditCart();
        updateEditTotals();
    }
}

function removeFromMasterCart(index) {
    masterCart.splice(index, 1);
    renderMasterCart();
    updateMasterTotals();
}

function removeFromEditCart(index) {
    editCart.splice(index, 1);
    renderEditCart();
    updateEditTotals();
}

// ===== РАСЧЕТЫ =====
function updateMasterTotals() {
    const workPrice = currentWorkPrice;
    const partsPrice = masterCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discountInput = document.getElementById('masterDiscount')?.value;
    const discount = discountInput === '' ? 0 : parseFloat(discountInput) || 0;
    const total = workPrice + partsPrice - discount;
    
    document.getElementById('masterWorkTotal').innerText = workPrice + ' сом';
    document.getElementById('masterPartsTotal').innerText = partsPrice + ' сом';
    document.getElementById('masterDiscountTotal').innerText = discount === 0 ? '-' : discount + ' сом';
    document.getElementById('masterTotalDisplay').innerText = total + ' сом';
}

function updateEditTotals() {
    const workPrice = currentEditWorkPrice;
    const partsPrice = editCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discountInput = document.getElementById('editDiscount')?.value;
    const discount = discountInput === '' ? 0 : parseFloat(discountInput) || 0;
    const total = workPrice + partsPrice - discount;
    
    document.getElementById('editWorkTotal').innerText = workPrice + ' сом';
    document.getElementById('editPartsTotal').innerText = partsPrice + ' сом';
    document.getElementById('editDiscountTotal').innerText = discount === 0 ? '-' : discount + ' сом';
    document.getElementById('editTotalDisplay').innerText = total + ' сом';
}

// ===== СОХРАНЕНИЕ ЗАКАЗА =====
async function saveMasterOrder() {
    const discountInput = document.getElementById('masterDiscount')?.value;
    const discount = discountInput === '' ? 0 : parseFloat(discountInput) || 0;
    
    if (currentWorkPrice === 0 && masterCart.length === 0) {
        alert("Укажите работу или добавьте запчасти");
        return;
    }
    
    const orderData = {
        master: master,
        work_price: currentWorkPrice,
        discount: discount,
        parts: masterCart.map(item => ({ id: item.id, quantity: item.quantity }))
    };
    
    try {
        const res = await fetch('/api/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        
        const result = await res.json();
        
        if (result.success) {
            masterCart = [];
            currentWorkPrice = 0;
            document.getElementById('masterDiscount').value = '';
            document.getElementById('workAmount').innerText = '0 сом';
            renderMasterCart();
            updateMasterTotals();
            alert("✅ Заказ сохранён");
        } else {
            alert("Ошибка: " + (result.error || "Неизвестная ошибка"));
        }
    } catch (error) {
        alert("Ошибка соединения с сервером");
    }
}

// ===== СТАТИСТИКА И ГРАФИК =====
async function loadStatsByDate() {
    const startDate = document.getElementById('startDate')?.value;
    const endDate = document.getElementById('endDate')?.value;
    
    if (!startDate || !endDate) {
        alert("Выберите даты");
        return;
    }
    
    try {
        const res = await fetch('/api/stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ start_date: startDate, end_date: endDate })
        });
        
        const data = await res.json();
        
        document.getElementById('totalWork').innerText = (data.summary?.total_work || 0) + ' сом';
        document.getElementById('totalParts').innerText = (data.summary?.total_parts || 0) + ' сом';
        document.getElementById('totalRevenue').innerText = (data.summary?.total_revenue || 0) + ' сом';
        document.getElementById('totalOrders').innerText = data.summary?.total_orders || 0;
        
        // Статистика по мастерам
        const mastersStats = document.getElementById('mastersStats');
        if (data.masters) {
            let html = '<div class="row">';
            for (const [name, stats] of Object.entries(data.masters)) {
                html += `
                    <div class="col-md-6 mb-2">
                        <div class="master-stats">
                            <div class="fw-bold">👤 ${name}</div>
                            <div class="row small">
                                <div class="col-6">💰 Работа:</div><div class="col-6 text-end">${stats.work} сом</div>
                                <div class="col-6">📦 Запчасти:</div><div class="col-6 text-end">${stats.parts} сом</div>
                                <div class="col-6">💳 Итого:</div><div class="col-6 text-end price-tag">${stats.total} сом</div>
                                <div class="col-6">📋 Заказов:</div><div class="col-6 text-end">${stats.orders}</div>
                            </div>
                        </div>
                    </div>
                `;
            }
            html += '</div>';
            mastersStats.innerHTML = html;
        }
        
        // Отрисовка заказов
        const ordersList = document.getElementById('ordersList');
        if (!data.orders || data.orders.length === 0) {
            ordersList.innerHTML = '<p class="text-center opacity-50 py-3">Заказов нет</p>';
        } else {
            let html = '';
            let currentDate = '';
            
            data.orders.forEach(order => {
                const orderDate = order.date.split(' ')[0];
                
                if (orderDate !== currentDate) {
                    if (currentDate) html += '<div class="mb-2"></div>';
                    html += `<div class="date-separator">📅 ${orderDate}</div>`;
                    currentDate = orderDate;
                }
                
                let partsHtml = '';
                if (order.parts?.length) {
                    order.parts.forEach(p => {
                        partsHtml += `<div class="small ms-3">📦 ${p.name} x${p.quantity} = ${p.price * p.quantity} сом</div>`;
                    });
                }
                
                html += `
                    <div class="order-card">
                        <div class="d-flex justify-content-between">
                            <span class="badge bg-secondary">${order.date}</span>
                            <span class="fw-bold">${order.master}</span>
                        </div>
                        ${partsHtml}
                        <div class="detail-row mt-2"><span>💰 РАБОТА:</span><span>${order.work_price} сом</span></div>
                        <div class="detail-row"><span>📦 ЗАПЧАСТИ:</span><span>+${order.parts_price} сом</span></div>
                        <div class="detail-row"><span>🏷️ СКИДКА:</span><span>-${order.discount} сом</span></div>
                        <div class="detail-row gold-label"><span>💳 ИТОГО:</span><span>${order.total} сом</span></div>
                        <div class="d-flex justify-content-end mt-2">
                            <button class="btn-edit me-1" onclick="editOrder(${order.id})">✏️</button>
                            <button class="btn-del" onclick="deleteOrder(${order.id})">🗑️</button>
                        </div>
                    </div>
                `;
            });
            
            ordersList.innerHTML = html;
        }
        
        // ГРАФИК APEXCHARTS - ПОСЛЕДНИЕ 10 ТОЧЕК
        const profits = data.orders.map(o => o.profit || o.total).slice(-10);
        renderChart(profits);
        
    } catch (error) {
        console.error("Ошибка:", error);
        alert("Ошибка загрузки данных");
    }
}

// ===== ГРАФИК APEXCHARTS =====
function renderChart(points) {
    const chartElement = document.querySelector("#chart");
    if (!chartElement) return;
    
    const options = {
        series: [{ 
            name: 'Прибыль', 
            data: points 
        }],
        chart: { 
            type: 'area', 
            height: 280, 
            toolbar: { show: false }, 
            background: 'transparent' 
        },
        stroke: { 
            curve: 'smooth', 
            colors: ['#d4af37'], 
            width: 3 
        },
        fill: { 
            type: 'gradient', 
            gradient: { 
                opacityFrom: 0.5, 
                opacityTo: 0 
            } 
        },
        theme: { 
            mode: 'dark' 
        },
        grid: { 
            borderColor: 'rgba(212,175,55,0.1)' 
        },
        xaxis: { 
            labels: { 
                show: true,
                style: { colors: '#e0aaff' }
            } 
        },
        yaxis: {
            labels: {
                style: { colors: '#e0aaff' }
            }
        }
    };

    if (chart) chart.destroy();
    chart = new ApexCharts(chartElement, options);
    chart.render();
}

// ===== РЕДАКТИРОВАНИЕ =====
async function editOrder(orderId) {
    try {
        const res = await fetch(`/api/order/${orderId}`);
        const order = await res.json();
        
        document.getElementById('editOrderId').value = order.id;
        document.getElementById('editDiscount').value = order.discount || '';
        
        currentEditWorkPrice = order.work_price || 0;
        document.getElementById('editWorkAmount').innerText = currentEditWorkPrice + ' сом';
        
        editCart = order.parts.map(p => ({
            id: p.id,
            name: p.name,
            price: p.price,
            quantity: p.quantity
        }));
        
        renderEditCart();
        updateEditTotals();
        document.getElementById('editOrderModal').classList.add('active');
    } catch (error) {
        alert("Ошибка загрузки заказа");
    }
}

async function updateOrder() {
    const orderId = document.getElementById('editOrderId').value;
    const discountInput = document.getElementById('editDiscount').value;
    const discount = discountInput === '' ? 0 : parseFloat(discountInput) || 0;
    
    if (currentEditWorkPrice === 0 && editCart.length === 0) {
        alert("Укажите работу или запчасти");
        return;
    }
    
    const orderData = {
        work_price: currentEditWorkPrice,
        discount: discount,
        parts: editCart.map(item => ({ id: item.id, quantity: item.quantity }))
    };
    
    try {
        const res = await fetch(`/api/order/${orderId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        
        const result = await res.json();
        
        if (result.success) {
            alert("✅ Заказ обновлён");
            closeModal('editOrderModal');
            loadStatsByDate();
        } else {
            alert("Ошибка: " + (result.error || "Неизвестная ошибка"));
        }
    } catch (error) {
        alert("Ошибка соединения с сервером");
    }
}

async function deleteOrder(orderId) {
    if (!confirm("Удалить заказ?")) return;
    
    try {
        const res = await fetch(`/api/order/${orderId}`, { method: 'DELETE' });
        const result = await res.json();
        
        if (result.success) {
            alert("✅ Заказ удалён");
            closeModal('editOrderModal');
            loadStatsByDate();
        } else {
            alert("Ошибка при удалении");
        }
    } catch (error) {
        alert("Ошибка соединения с сервером");
    }
}

// ===== СКЛАД =====
async function showMasterStock() {
    document.getElementById('stockModalTitle').innerText = '📦 СКЛАД (ПРОСМОТР)';
    document.getElementById('stockModal').classList.add('active');
    document.getElementById('stockAddForm').style.display = 'none';
    await loadStock();
}

async function showStock() {
    document.getElementById('stockModalTitle').innerText = '📦 УПРАВЛЕНИЕ СКЛАДОМ';
    document.getElementById('stockModal').classList.add('active');
    document.getElementById('stockAddForm').style.display = 'flex';
    await loadStock();
}

async function loadStock() {
    try {
        const res = await fetch('/api/stock');
        const items = await res.json();
        
        const isAdmin = document.getElementById('stockModalTitle').innerText.includes('УПРАВЛЕНИЕ');
        let html = '<table><thead><tr><th>Штрихкод</th><th>Название</th><th>Цена</th><th>Кол-во</th>';
        if (isAdmin) html += '<th>Действия</th>';
        html += '</tr></thead><tbody>';
        
        items.forEach(item => {
            html += `<tr>
                <td>${item.barcode}</td>
                <td>${item.name}</td>
                <td class="price-tag">${item.price} сом</td>
                <td>${item.quantity} шт</td>
                ${isAdmin ? `
                <td>
                    <button class="btn-edit btn-sm" onclick="editStockItem(${item.id})">✏️</button>
                    <button class="btn-del btn-sm" onclick="deleteStockItem(${item.id})">🗑️</button>
                </td>` : ''}
            </tr>`;
        });
        
        html += '</tbody></table>';
        document.getElementById('stockList').innerHTML = html;
    } catch (error) {
        console.error("Ошибка загрузки склада:", error);
    }
}

async function editStockItem(stockId) {
    try {
        const res = await fetch(`/api/stock/${stockId}`);
        const item = await res.json();
        
        document.getElementById('editStockId').value = item.id;
        document.getElementById('editStockBarcode').value = item.barcode;
        document.getElementById('editStockName').value = item.name;
        document.getElementById('editStockPrice').value = item.price;
        document.getElementById('editStockQuantity').value = item.quantity;
        
        document.getElementById('editStockModal').classList.add('active');
    } catch (error) {
        alert("Ошибка загрузки");
    }
}

async function updateStockItem() {
    const stockId = document.getElementById('editStockId').value;
    const barcode = document.getElementById('editStockBarcode').value;
    const name = document.getElementById('editStockName').value;
    const price = document.getElementById('editStockPrice').value;
    const quantity = document.getElementById('editStockQuantity').value;
    
    if (!barcode || !name || !price || !quantity) {
        alert("Заполните все поля");
        return;
    }
    
    try {
        const res = await fetch(`/api/stock/${stockId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ barcode, name, price: parseFloat(price), quantity: parseInt(quantity) })
        });
        
        const result = await res.json();
        
        if (result.success) {
            alert("✅ Запчасть обновлена");
            closeModal('editStockModal');
            showStock();
        } else {
            alert("Ошибка: " + (result.error || "Неизвестная ошибка"));
        }
    } catch (error) {
        alert("Ошибка соединения с сервером");
    }
}

async function deleteStockItem(stockId) {
    if (!confirm("Удалить запчасть?")) return;
    
    try {
        const res = await fetch(`/api/stock/${stockId}`, { method: 'DELETE' });
        const result = await res.json();
        
        if (result.success) {
            alert("✅ Запчасть удалена");
            showStock();
        } else {
            alert("Ошибка: " + (result.error || "Неизвестная ошибка"));
        }
    } catch (error) {
        alert("Ошибка соединения с сервером");
    }
}

async function addStockItem() {
    const barcode = document.getElementById('stBarcode')?.value;
    const name = document.getElementById('stName')?.value;
    const price = document.getElementById('stPrice')?.value;
    const quantity = document.getElementById('stQty')?.value;
    
    if (!barcode || !name || !price || !quantity) {
        alert("Заполните все поля");
        return;
    }
    
    try {
        const res = await fetch('/api/stock/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ barcode, name, price: parseFloat(price), quantity: parseInt(quantity) })
        });
        
        const result = await res.json();
        
        if (result.success) {
            alert("✅ Запчасть добавлена");
            document.getElementById('stBarcode').value = '';
            document.getElementById('stName').value = '';
            document.getElementById('stPrice').value = '';
            document.getElementById('stQty').value = '';
            showStock();
        } else {
            alert("Ошибка: " + (result.error || "Неизвестная ошибка"));
        }
    } catch (error) {
        alert("Ошибка соединения с сервером");
    }
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}