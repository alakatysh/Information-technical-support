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
    
    const data = {
        budget: parseFloat(document.getElementById('budget').value),
        currency: document.getElementById('currency').value,
        cost: parseFloat(document.getElementById('cost').value),
        experience: parseFloat(document.getElementById('experience').value),
        complexity: parseFloat(document.getElementById('complexity').value),
        load: parseFloat(document.getElementById('load').value)
    };
    if (isNaN(data.budget) || isNaN(data.cost) || isNaN(data.experience) || isNaN(data.complexity) || isNaN(data.load)) {
        alertBox.textContent = "Помилка: Заповніть усі поля числами.";
        alertBox.className = "alert error";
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
        }
    } catch (error) {
        alertBox.textContent = "Помилка зв'язку з сервером.";
        alertBox.className = "alert error";
    }
});