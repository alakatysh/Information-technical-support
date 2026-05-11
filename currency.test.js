const assert = require('assert'); // Підключення модуля тверджень

// Тестування нормалізації валют (BUG-001)
function normalizeToUSD(amount, currency) {
    const rates = { 'USD': 1, 'EUR': 1.08, 'UAH': 0.026 };
    return amount * (rates[currency] || 1);
}

// Тестування регулярного виразу (BUG-002) 
function isValidFormat(inputString) {
    return /^[0-9]+(\.[0-9]+)?$/.test(inputString);
}

console.log("=== Запуск Unit-тестів ===");
try {
    assert.strictEqual(normalizeToUSD(1000, 'EUR'), 1080);
    assert.strictEqual(isValidFormat("100,5"), false);
    console.log("Усі тести пройдено успішно.");
} catch (err) {
    console.error("Тест провалено: " + err.message);
}