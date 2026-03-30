fetch('/api/config')
    .then(res => res.json())
    .then(data => {
        document.documentElement.style.setProperty('--bg-color', data.themeColor);
    })
    .catch(console.error);

document.getElementById('calcBtn').addEventListener('click', async () => {
    const alertBox = document.getElementById('alertBox');
    const resultBox = document.getElementById('resultBox');
    const resultText = document.getElementById('resultText');
    
    alertBox.classList.add('hidden');
    resultBox.classList.add('hidden');
    
    const budgetStr = document.getElementById('budget').value.trim();
    const costStr = document.getElementById('cost').value.trim();
    const currency = document.getElementById('currency').value;
    
    const strictNumberRegex = /^[0-9]+(\.[0-9]+)?$/;
    if (!strictNumberRegex.test(budgetStr) || !strictNumberRegex.test(costStr)) {
        alertBox.textContent = "Помилка: Використовуйте тільки цифри та крапку для дробів (без ком).";
        alertBox.className = "alert error";
        alertBox.classList.remove('hidden'); // Не забуваємо показувати блок
        return;
    }

    const exchangeRates = {
        'USD': 1,
        'EUR': 1.08,
        'UAH': 0.026
    };
    
    const rawBudget = parseFloat(budgetStr);
    const rawCost = parseFloat(costStr);
    const rate = exchangeRates[currency] || 1;

    const data = {
        budget: rawBudget * rate,
        currency: currency,
        cost: rawCost * rate,    
        experience: parseFloat(document.getElementById('experience').value),
        complexity: parseFloat(document.getElementById('complexity').value),
        load: parseFloat(document.getElementById('load').value)
    };

    if (isNaN(data.experience) || isNaN(data.complexity) || isNaN(data.load)) {
        alertBox.textContent = "Помилка: Заповніть усі поля числами.";
        alertBox.className = "alert error";
        alertBox.classList.remove('hidden');
        return;
    }

    if (data.budget <= 0 || data.cost <= 0) {
        alertBox.textContent = "Помилка: Бюджет та вартість мають бути більше нуля.";
        alertBox.className = "alert error";
        alertBox.classList.remove('hidden');
        return;
    }

    if ([data.experience, data.complexity, data.load].some(v => v < 0 || v > 100)) {
        alertBox.textContent = "Помилка: Досвід, складність та завантаженість мають бути від 0 до 100%.";
        alertBox.className = "alert error";
        alertBox.classList.remove('hidden');
        return;
    }

    try {
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const resData = await response.json();
        
        if (resData.success) {
            let color = resData.riskLevel === "ВИСОКИЙ" ? "#d32f2f" : (resData.riskLevel === "СЕРЕДНІЙ" ? "#f57c00" : "#388e3c");
            resultText.innerHTML = `Рівень ризику: <strong style="color:${color}">${resData.riskLevel}</strong><br>Ймовірність зриву: <strong>${resData.riskProb}%</strong>`;
            resultBox.classList.remove('hidden');
        } else {
            alertBox.textContent = resData.message;
            alertBox.className = "alert error";
            alertBox.classList.remove('hidden');
        }
    } catch (error) {
        alertBox.textContent = "Помилка зв'язку з сервером.";
        alertBox.className = "alert error";
        alertBox.classList.remove('hidden');
    }
});