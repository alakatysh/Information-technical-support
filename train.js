
// Скрипт навчання ML-моделі (Логістична регресія)
require('dotenv').config();
const fs = require('fs');

class SimpleML {
    constructor() {
        this.weights = [0.1, 0.1, 0.1, 0.1]; // Початкові ваги
        this.bias = 0; // Початкове зміщення
    }

    // Прогноз моделі (Сигмоїдна активація)
    predict(inputs) {
        let sum = this.bias;
        for (let i = 0; i < inputs.length; i++) sum += inputs[i] * this.weights[i];
        return 1 / (1 + Math.exp(-sum)); 
    }

    // Алгоритм навчання через градієнтний спуск
    train(data, iterations = 5000, lr = 0.05) { 
        for (let i = 0; i < iterations; i++) {
            for (let item of data) {
                let guess = this.predict(item.input);
                let error = item.output - guess; // Розрахунок помилки

                // Коригування вагів відповідно до помилки
                for (let w = 0; w < this.weights.length; w++) {
                    this.weights[w] += error * item.input[w] * lr;
                }
                this.bias += error * lr;
            }
        }
    }
}

// Генерація 1000 випадкових прикладів для навчання
const trainingData = [];
for (let i = 0; i < 1000; i++) {
    let budgetSufficiency = Math.random(); 
    let experience = Math.random(); 
    let complexity = Math.random(); 
    let load = Math.random(); 
    
    // Формула цільового ризику (чим більша складність, тим вищий ризик)
    let riskFactor = (complexity * 1.2) + (load * 1.0) - (experience * 1.5) - (budgetSufficiency * 0.8);
    let targetRisk = 1 / (1 + Math.exp(-riskFactor)); 
    
    trainingData.push({ input: [budgetSufficiency, experience, complexity, load], output: targetRisk });
}

// Ініціалізація та запуск процесу навчання
const model = new SimpleML();
model.train(trainingData);

// Збереження результатів у файл JSON для подальшого використання сервером
fs.writeFileSync(
    process.env.MODEL_PATH || './data/model.json', 
    JSON.stringify({ weights: model.weights, bias: model.bias })
);
console.log("Модель успішно навчена та збережена.");