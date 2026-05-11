// Підключення зовнішніх бібліотек та модулів
require('dotenv').config(); // Завантаження конфігурації з .env
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const xlsx = require('xlsx');

// Налаштування посередників (middleware)
app.use(express.json()); // Парсинг JSON-тіла запитів
app.use(express.static('public')); // Надання доступу до фронтенд-файлів

// Ініціалізація глобальних конфігурацій з файлу .env 
const PORT = process.env.PORT || 3000;
const LOG_FILE = process.env.LOG_FILE || './data/app.log';
const EXPORT_FILE = process.env.EXPORT_FILE || './data/risk_reports.txt';
const MODEL_PATH = process.env.MODEL_PATH || './data/model.json';
const THEME_COLOR = process.env.THEME_COLOR || '#e3f2fd';
const JSON_EXPORT_FILE = process.env.JSON_EXPORT_FILE || './data/risk_data.json';

 // Функція для запису системних подій у .log файл 
function writeLog(level, message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level}] ${message}\n`;
    try {
        if (!fs.existsSync('./data')) fs.mkdirSync('./data'); // Створення папки при відсутності
        fs.appendFileSync(LOG_FILE, logEntry);
    } catch (err) {
        console.error("Критична помилка запису в лог:", err);
    }
}

//Експорт даних у формат JSON

function exportToJSON(dataObject) {
    let currentData = [];
    try {
        // 1. Якщо файл вже існує, зчитуємо його вміст
        if (fs.existsSync(JSON_EXPORT_FILE)) {
            const fileContent = fs.readFileSync(JSON_EXPORT_FILE, 'utf-8');
            if (fileContent) {
                currentData = JSON.parse(fileContent);
            }
        }
        
        // 2. Створюємо новий запис із міткою часу та унікальним ID
        const record = {
            id: Date.now(),
            date: new Date().toISOString(),
            ...dataObject // розпаковуємо всі дані, що прийшли з прогнозу
        };
        
        // 3. Додаємо новий запис у масив
        currentData.push(record);
        
        // 4. Зберігаємо оновлений масив у файл (з гарним форматуванням)
        fs.writeFileSync(JSON_EXPORT_FILE, JSON.stringify(currentData, null, 2));
        
    } catch (err) {
        writeLog('ERROR', `Помилка збереження JSON: ${err.message}`);
    }
}

// Блок роботи з ML-моделлю: завантаження вагів та прогнозування
let modelWeights = [];
let modelBias = 0;

function loadModel() {
    try {
        if (!fs.existsSync(MODEL_PATH)) throw new Error("Файл моделі не знайдено");
        const data = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf-8'));
        modelWeights = data.weights;
        modelBias = data.bias;
        writeLog('INFO', 'ML-модель успішно завантажена.');
    } catch (err) {
        writeLog('ERROR', `Помилка завантаження моделі: ${err.message}`);
    }
}

// Завантаження моделі при старті 
loadModel();

// Математична функція розрахунку ризику на основі логістичної регресії
function predictRisk(inputs) {
    let sum = modelBias;
    for (let i = 0; i < inputs.length; i++) {
        sum += inputs[i] * modelWeights[i];
    }
    return 1 / (1 + Math.exp(-sum)); // Активаційна функція Сигмоїда
}

// Маршрути (Endpoints)
app.get('/api/config', (req, res) => {
    res.json({ themeColor: THEME_COLOR, version: process.env.APP_VERSION || '1.0.0' });
});

app.post('/api/predict', (req, res) => {
    try {
        const { budget, cost, currency, experience, complexity, load } = req.body;
        
        // Серверна валідація даних
        if (budget <= 0 || cost <= 0) throw new Error("Бюджет та вартість мають бути більше нуля.");

        // Розрахунок показника достатності бюджету
        let budgetSufficiency = Math.min(budget / cost, 1.5) / 1.5; 
        const inputs = [budgetSufficiency, experience / 100, complexity / 100, load / 100];

        const riskScore = predictRisk(inputs);
        const finalRiskProb = (riskScore * 100).toFixed(1);

        // Визначення вербального рівня ризику
        let riskLevel = finalRiskProb > 70 ? "ВИСОКИЙ" : (finalRiskProb > 40 ? "СЕРЕДНІЙ" : "НИЗЬКИЙ");

        // Формування звіту у текстовий файл (тут reportLine створюється ОДИН раз)
        const reportLine = `[${new Date().toLocaleString()}] Бюджет:${budget}/${cost} ${currency} | РЕЗУЛЬТАТ: ${riskLevel} (${finalRiskProb}%)\n`;
        fs.appendFileSync(EXPORT_FILE, reportLine);
        
        // ВИКЛИК НОВОГО МОДУЛЯ ЕКСПОРТУ В JSON
        exportToJSON({
            budget: budget,
            cost: cost,
            currency: currency,
            experience: experience,
            complexity: complexity,
            load: load,
            riskLevel: riskLevel,
            riskProb: finalRiskProb
        });
        
        writeLog('INFO', `Успішний прогноз: ${riskLevel}`);
        res.json({ success: true, riskLevel, riskProb: finalRiskProb });
    } catch (error) {
        writeLog('ERROR', `Помилка запиту: ${error.message}`);
        res.status(400).json({ success: false, message: error.message });
    }
});

// Новий модуль: Генерація та завантаження Excel-звіту
app.get('/api/export/excel', (req, res) => {
    try {
        // Перевіряємо, чи є файл з даними
        if (!fs.existsSync(JSON_EXPORT_FILE)) {
            return res.status(404).send("Немає даних для експорту.");
        }
        
        // Читаємо JSON
        const rawData = fs.readFileSync(JSON_EXPORT_FILE, 'utf-8');
        const jsonData = JSON.parse(rawData);

        if (jsonData.length === 0) {
            return res.status(404).send("База даних порожня.");
        }

        // Конвертуємо JSON у формат Excel
        const worksheet = xlsx.utils.json_to_sheet(jsonData);
        const workbook = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(workbook, worksheet, "Risk_Reports");

        // Генеруємо файл у пам'яті
        const excelBuffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

        // Відправляємо файл користувачу для завантаження
        res.setHeader('Content-Disposition', 'attachment; filename="risk_reports.xlsx"');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(excelBuffer);
        
        writeLog('INFO', 'Експорт Excel успішно виконано.');
    } catch (err) {
        writeLog('ERROR', `Помилка експорту Excel: ${err.message}`);
        res.status(500).send("Помилка генерації файлу.");
    }
});
// Маршрут для завантаження накопичених даних у форматі JSON
app.get('/api/export/json', (req, res) => {
    try {
        if (!fs.existsSync(JSON_EXPORT_FILE)) {
            return res.status(404).send("Файл даних ще не створений.");
        }
        // Відправляємо файл клієнту
        res.download(JSON_EXPORT_FILE, 'risk_history.json');
        writeLog('INFO', 'Експорт JSON-історії успішно виконано.');
    } catch (err) {
        writeLog('ERROR', `Помилка завантаження JSON: ${err.message}`);
        res.status(500).send("Помилка при завантаженні файлу.");
    }
});

app.listen(PORT, () => console.log(`Сервер запущено: http://localhost:${PORT}`));
