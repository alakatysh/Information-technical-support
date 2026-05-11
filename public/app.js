// Завантаження теми з сервера
fetch('/api/config')
    .then(res => res.json())
    .then(data => document.documentElement.style.setProperty('--bg-color', data.themeColor))
    .catch(console.error);

// Головний розрахунок
document.getElementById('calcBtn').addEventListener('click', async () => {
    const alertBox = document.getElementById('alertBox');
    const resultBox = document.getElementById('resultBox');
    
    // Очищення інтерфейсу
    alertBox.classList.add('hidden');
    alertBox.classList.remove('error'); // Знімаємо червоний фон з повідомлення
    resultBox.classList.add('hidden');
    
    // Масив полів для перевірки
    const inputFields = [
        document.getElementById('budget'),
        document.getElementById('cost'),
        document.getElementById('experience'),
        document.getElementById('complexity'),
        document.getElementById('load')
    ];
    
    inputFields.forEach(input => input.classList.remove('input-error'));

    let hasEmptyError = false;
    let hasFormatError = false;
    const strictRegex = /^[0-9]+(\.[0-9]+)?$/;

    // Валідація: порожні поля та формат (тільки цифри/крапка)
    inputFields.forEach(input => {
        const val = input.value.trim();
        if (!val) {
            hasEmptyError = true;
            input.classList.add('input-error');
        } else if (!strictRegex.test(val)) {
            hasFormatError = true;
            input.classList.add('input-error'); 
        }
    });

    // Вивід помилок вводу з червоним підсвічуванням
    if (hasEmptyError || hasFormatError) {
        alertBox.textContent = hasEmptyError 
            ? "Помилка: Заповніть усі виділені поля."
            : "Помилка: Використовуйте тільки цифри та крапку.";
        alertBox.classList.add('error'); // Робимо блок повідомлення червоним
        alertBox.classList.remove('hidden');
        return; 
    }

    // Нормалізація валюти до USD
    const currency = document.getElementById('currency').value;
    const rates = { 'USD': 1, 'EUR': 1.08, 'UAH': 0.026 };
    const rate = rates[currency] || 1;

    const data = {
        budget: parseFloat(inputFields[0].value.trim()) * rate,
        cost: parseFloat(inputFields[1].value.trim()) * rate,
        currency: currency,
        experience: parseFloat(inputFields[2].value.trim()),
        complexity: parseFloat(inputFields[3].value.trim()),
        load: parseFloat(inputFields[4].value.trim())
    };

    // Бізнес-валідація
    if (data.budget <= 0 || data.cost <= 0) {
        alertBox.textContent = "Помилка: Бюджет та вартість мають бути > 0.";
        alertBox.classList.add('error');
        alertBox.classList.remove('hidden');
        inputFields[0].classList.add('input-error');
        inputFields[1].classList.add('input-error');
        return;
    }

    if ([data.experience, data.complexity, data.load].some(v => v < 0 || v > 100)) {
        alertBox.textContent = "Помилка: Відсотки мають бути від 0 до 100.";
        alertBox.classList.add('error');
        alertBox.classList.remove('hidden');
        inputFields[2].classList.add('input-error');
        inputFields[3].classList.add('input-error');
        inputFields[4].classList.add('input-error');
        return;
    }

    // Відправка на сервер
    try {
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data) 
        });
        const resData = await response.json();
        
        if (resData.success) {
            let color = resData.riskLevel === "ВИСОКИЙ" ? "#d32f2f" : (resData.riskLevel === "СЕРЕДНІЙ" ? "#f57c00" : "#388e3c");
            resultBox.innerHTML = `Рівень ризику: <strong style="color:${color}">${resData.riskLevel}</strong><br>Ймовірність зриву: <strong>${resData.riskProb}%</strong>`;
            resultBox.classList.remove('hidden');
        } else {
            alertBox.textContent = resData.message;
            alertBox.classList.add('error');
            alertBox.classList.remove('hidden');
        }
    } catch (err) {
        alertBox.textContent = "Помилка сервера. Перевірте підключення.";
        alertBox.classList.add('error');
        alertBox.classList.remove('hidden');
    }
});

// Експорт (Excel та JSON)
document.getElementById('exportExcelBtn').addEventListener('click', () => {
    window.location.href = '/api/export/excel';
});

document.getElementById('exportJsonBtn').addEventListener('click', () => {
    window.location.href = '/api/export/json';
});