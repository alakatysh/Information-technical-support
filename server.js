require('dotenv').config();

const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;
const LOG_FILE = process.env.LOG_FILE || './data/app.log';
const EXPORT_FILE = process.env.EXPORT_FILE || './data/risk_reports.txt';
const MODEL_PATH = process.env.MODEL_PATH || './data/model.json';
const THEME_COLOR = process.env.THEME_COLOR || '#e3f2fd';


function writeLog(level, message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level}] ${message}\n`;
    try {
        if (!fs.existsSync('./data')) fs.mkdirSync('./data');
        fs.appendFileSync(LOG_FILE, logEntry);
    } catch (err) {
        console.error("Критична помилка запису в лог:", err);
    }
}
let modelWeights = [];
let modelBias = 0;
function loadModel() {
    try {
        if (!fs.existsSync(MODEL_PATH)) {
            throw new Error("Файл моделі не знайдено. Запустіть node train.js");
        }
        const data = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf-8'));
        modelWeights = data.weights;
        modelBias = data.bias;
        writeLog('INFO', 'ML-модель успішно завантажена в пам’ять.');
    } catch (err) {
        writeLog('ERROR', `Помилка завантаження моделі: ${err.message}`);
    }
}
loadModel();
function predictRisk(inputs) {
    let sum = modelBias;
    for (let i = 0; i < inputs.length; i++) {
        sum += inputs[i] * modelWeights[i];
    }
    return 1 / (1 + Math.exp(-sum)); 
}
app.get('/api/config', (req, res) => {
    res.json({ themeColor: THEME_COLOR, version: process.env.APP_VERSION || '1.0.0' });
});
app.post('/api/predict', (req, res) => {
    try {
        const { budget, cost, currency, experience, complexity, load } = req.body;
        if (budget <= 0 || cost <= 0) throw new Error("Бюджет та вартість мають бути більше нуля.");
        if ([experience, complexity, load].some(v => v < 0 || v > 100 || isNaN(v))) {
            throw new Error("Досвід, складність та завантаженість мають бути від 0 до 100%.");
        }
        let budgetSufficiency = Math.min(budget / cost, 1.5) / 1.5; 
        const inputs = [
            budgetSufficiency, 
            experience / 100, 
            complexity / 100, 
            load / 100
        ];
        const riskScore = predictRisk(inputs);
        let finalRiskProb = (riskScore * 100);
        if (finalRiskProb < 2.5) finalRiskProb = 2.5 + Math.random() * 2; 
        if (finalRiskProb > 97.5) finalRiskProb = 97.5 - Math.random() * 2; 
        const riskProbFormatted = finalRiskProb.toFixed(1);
        let riskLevel = "НИЗЬКИЙ";
        if (finalRiskProb > 40 && finalRiskProb <= 70) riskLevel = "СЕРЕДНІЙ";
        if (finalRiskProb > 70) riskLevel = "ВИСОКИЙ";
        const reportLine = `[${new Date().toLocaleString()}] Бюджет:${budget}/${cost} ${currency}, Досвід:${experience}%, Склад:${complexity}%, Завант:${load}% | РЕЗУЛЬТАТ: ${riskLevel} (${riskProbFormatted}%)\n`;
        fs.appendFileSync(EXPORT_FILE, reportLine);
        writeLog('INFO', `Успішний прогноз: ${riskLevel} (${riskProbFormatted}%)`);
        res.json({ success: true, riskLevel, riskProb: riskProbFormatted });
    } catch (error) {
        writeLog('ERROR', `Помилка: ${error.message}`);
        res.status(400).json({ success: false, message: error.message });
    }
});
app.listen(PORT, () => {
    console.log(` http://localhost:${PORT}`);
});