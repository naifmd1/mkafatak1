let installmentCount = 0;

// ===== التنقل بين الصفحات =====
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== مخطط السداد =====
function addInstallment() {
    installmentCount++;
    const container = document.getElementById('installments-container');
    const div = document.createElement('div');
    div.className = 'installment-item';
    div.id = `inst-${installmentCount}`;
    div.innerHTML = `
        <div class="inst-header">
            <div class="inst-num">قسط #${installmentCount}</div>
            <button class="btn-delete" onclick="removeInstallment(${installmentCount})">🗑️ حذف</button>
        </div>
        <div class="inst-inputs">
            <div>
                <label>اسم القسط</label>
                <input type="text" class="inst-name" placeholder="مثال: تابي - آيفون 15">
            </div>
            <div>
                <label>قيمة القسط الشهري (ر.س)</label>
                <input type="number" class="inst-amount" placeholder="500" min="0">
            </div>
            <div>
                <label>عدد الأقساط المتبقية</label>
                <input type="number" class="inst-months" placeholder="4" min="1">
            </div>
        </div>
    `;
    container.appendChild(div);
}

function removeInstallment(id) {
    const el = document.getElementById(`inst-${id}`);
    el.style.opacity = '0';
    el.style.transform = 'translateY(-10px)';
    el.style.transition = 'all 0.3s';
    setTimeout(() => el.remove(), 300);
}

function calculateDebt() {
    const income = parseFloat(document.getElementById('debt-income').value);
    const alertsDiv = document.getElementById('debt-alerts');
    const resultsDiv = document.getElementById('debt-results');
    alertsDiv.innerHTML = '';

    if (!income || income <= 0) {
        showAlert(alertsDiv, 'danger', '⚠️', 'يرجى إدخال الدخل الشهري');
        resultsDiv.classList.add('hidden');
        return;
    }

    const installments = [];
    document.querySelectorAll('.installment-item').forEach(item => {
        const name = item.querySelector('.inst-name').value;
        const amount = parseFloat(item.querySelector('.inst-amount').value);
        const months = parseInt(item.querySelector('.inst-months').value);
        if (name && amount > 0 && months > 0) {
            installments.push({ name, amount, months });
        }
    });

    if (installments.length === 0) {
        showAlert(alertsDiv, 'danger', '⚠️', 'يرجى إضافة قسط واحد على الأقل');
        resultsDiv.classList.add('hidden');
        return;
    }

    const maxMonths = Math.max(...installments.map(i => i.months));
    const schedule = [];

    for (let m = 1; m <= maxMonths; m++) {
        const monthData = { month: m, total: 0, installments: [] };
        installments.forEach(inst => {
            if (m <= inst.months) {
                monthData.total += inst.amount;
                monthData.installments.push({ name: inst.name, amount: inst.amount });
            }
        });
        schedule.push(monthData);
    }

    const totalDebt = installments.reduce((s, i) => s + (i.amount * i.months), 0);
    const maxMonth = Math.max(...schedule.map(m => m.total));
    const avgMonth = schedule.reduce((s, m) => s + m.total, 0) / schedule.length;

    // الإحصائيات
    document.getElementById('debt-stats').innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${totalDebt.toLocaleString('ar-SA', {maximumFractionDigits:0})} ر.س</div>
            <div class="stat-label">إجمالي المتبقي</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${maxMonth.toLocaleString('ar-SA', {maximumFractionDigits:0})} ر.س</div>
            <div class="stat-label">أعلى شهر</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${avgMonth.toLocaleString('ar-SA', {maximumFractionDigits:0})} ر.س</div>
            <div class="stat-label">متوسط شهري</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${schedule.length}</div>
            <div class="stat-label">شهر حتى الانتهاء</div>
        </div>
    `;

    // الجدول الشهري
    const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const curMonth = new Date().getMonth();
    const schedDiv = document.getElementById('debt-schedule');
    schedDiv.innerHTML = '';

    schedule.forEach((md, idx) => {
        const pct = ((md.total / income) * 100).toFixed(1);
        const heavy = md.total > income * 0.4;
        const row = document.createElement('div');
        row.className = 'month-row';
        if (heavy) { 
            row.style.borderColor = '#f59e0b';
            row.style.background = '#fffbeb';
        }

        row.innerHTML = `
            <div class="month-header">
                <div class="month-name">الشهر ${md.month} · ${months[(curMonth + idx) % 12]}</div>
                <div class="month-total">${md.total.toLocaleString('ar-SA', {maximumFractionDigits:0})} ر.س ${heavy ? '⚠️' : ''}</div>
            </div>
            <div class="month-tags">
                ${md.installments.map(i => `<span class="month-tag">${i.name}: ${i.amount.toLocaleString('ar-SA')} ر.س</span>`).join('')}
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width:${Math.min(pct, 100)}%"></div>
            </div>
            <div class="month-info">${pct}% من الدخل | المتبقي: ${(income - md.total).toLocaleString('ar-SA', {maximumFractionDigits:0})} ر.س</div>
        `;
        schedDiv.appendChild(row);
    });

    // الخط الزمني
    const timeDiv = document.getElementById('debt-timeline');
    timeDiv.innerHTML = '';
    [...installments].sort((a,b) => a.months - b.months).forEach((inst, i) => {
        timeDiv.innerHTML += `
            <div class="timeline-item">
                <div class="timeline-dot">${i+1}</div>
                <div class="timeline-content">
                    <h4>${inst.name}</h4>
                    <p>ينتهي بعد ${inst.months} ${inst.months === 1 ? 'شهر' : 'أشهر'} | إجمالي: ${(inst.amount * inst.months).toLocaleString('ar-SA')} ر.س</p>
                </div>
            </div>
        `;
    });

    // التنبيهات
    if (maxMonth > income) {
        showAlert(alertsDiv, 'danger', '🚨', `تحذير! في بعض الأشهر أقساطك (${maxMonth.toLocaleString('ar-SA')} ر.س) تتجاوز دخلك! يجب إعادة الجدولة.`);
    } else if (maxMonth > income * 0.4) {
        showAlert(alertsDiv, 'warning', '⚠️', `أعلى شهر يتطلب ${maxMonth.toLocaleString('ar-SA')} ر.س (${((maxMonth/income)*100).toFixed(1)}% من دخلك). لا يُنصح بأقساط إضافية.`);
    } else {
        showAlert(alertsDiv, 'success', '✅', `ممتاز! أقساطك تحت السيطرة. يمكنك إضافة أقساط بحد ${((income * 0.4) - maxMonth).toLocaleString('ar-SA', {maximumFractionDigits:0})} ر.س شهرياً.`);
    }

    resultsDiv.classList.remove('hidden');
    setTimeout(() => resultsDiv.scrollIntoView({ behavior: 'smooth' }), 100);
}

// ===== حاسبة التقسيم =====
function calculateBudget() {
    const income = parseFloat(document.getElementById('budget-income').value);
    const resultsDiv = document.getElementById('budget-results');
    const alertsDiv = document.getElementById('budget-alerts');
    alertsDiv.innerHTML = '';

    if (!income || income <= 0) {
        alert('يرجى إدخال الدخل الشهري');
        return;
    }

    const needs = income * 0.50;
    const wants = income * 0.30;
    const savings = income * 0.20;

    document.getElementById('needs-amount').textContent = needs.toLocaleString('ar-SA', {maximumFractionDigits: 0});
    document.getElementById('wants-amount').textContent = wants.toLocaleString('ar-SA', {maximumFractionDigits: 0});
    document.getElementById('savings-amount').textContent = savings.toLocaleString('ar-SA', {maximumFractionDigits: 0});

    if (income < 2000) {
        showAlert(alertsDiv, 'warning', '💡', `دخلك ${income.toLocaleString('ar-SA')} ر.س. ننصحك بالتركيز على الاحتياجات الأساسية وزيادة نسبة الادخار تدريجياً.`);
    } else if (income >= 5000) {
        showAlert(alertsDiv, 'success', '🌟', `ممتاز! بدخل ${income.toLocaleString('ar-SA')} ر.س يمكنك تحقيق أهداف مالية كبيرة. ادخارك السنوي سيصل لـ ${(savings * 12).toLocaleString('ar-SA', {maximumFractionDigits: 0})} ر.س!`);
    } else {
        showAlert(alertsDiv, 'success', '✅', `توزيع ممتاز! ادخارك الشهري ${savings.toLocaleString('ar-SA', {maximumFractionDigits: 0})} ر.س يعني ${(savings * 12).toLocaleString('ar-SA', {maximumFractionDigits: 0})} ر.س سنوياً.`);
    }

    resultsDiv.classList.remove('hidden');
    setTimeout(() => resultsDiv.scrollIntoView({ behavior: 'smooth' }), 100);
}

// ===== عرض التنبيهات =====
function showAlert(container, type, icon, msg) {
    const el = document.createElement('div');
    el.className = `alert alert-${type}`;
    el.innerHTML = `<div class="alert-icon">${icon}</div><div>${msg}</div>`;
    container.appendChild(el);
}

// ===== عند تحميل الصفحة =====
window.addEventListener('DOMContentLoaded', () => {
    addInstallment();
});
