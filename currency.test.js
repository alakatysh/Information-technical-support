const assert = require('assert');

function normalizeToUSD(amount, currency) {
    const rates = { 'USD': 1, 'EUR': 1.08, 'UAH': 0.026 };
    return amount * (rates[currency] || 1);
}

function isValidFormat(inputString) {
    return /^[0-9]+(\.[0-9]+)?$/.test(inputString);
}

console.log("=== Запуск Unit-тестів ===");
try {
    assert.strictEqual(normalizeToUSD(1000, 'USD'), 1000, "USD має залишатися USD");
    assert.strictEqual(normalizeToUSD(1000, 'EUR'), 1080, "Помилка конвертації EUR");
    assert.strictEqual(normalizeToUSD(100000, 'UAH'), 2600, "Помилка конвертації UAH");
    console.log("Нормалізація валют працює коректно.");

    assert.strictEqual(isValidFormat("50000.50"), true, "Крапка має пропускатися");
    assert.strictEqual(isValidFormat("50000,50"), false, "Кома має блокуватися");
    assert.strictEqual(isValidFormat("100abc"), false, "Літери мають блокуватися");
    console.log("Строга валідація формату працює коректно.");

} catch (err) {
    console.error(" Тест провалено: " + err.message);
}