require('dotenv').config();

const fs = require('fs');

class SimpleML {
    constructor() {
        this.weights = [0.1, 0.1, 0.1, 0.1];
        this.bias = 0;
    }
    predict(inputs) {
        let sum = this.bias;
        for (let i = 0; i < inputs.length; i++) sum += inputs[i] * this.weights[i];
        return 1 / (1 + Math.exp(-sum)); 
    }
    train(data, iterations = 5000, lr = 0.05) { 
        for (let i = 0; i < iterations; i++) {
            for (let item of data) {
                let guess = this.predict(item.input);
                let error = item.output - guess;
                for (let w = 0; w < this.weights.length; w++) {
                    this.weights[w] += error * item.input[w] * lr;
                }
                this.bias += error * lr;
            }
        }
    }
}
const trainingData = [];
for (let i = 0; i < 1000; i++) {
    let budgetSufficiency = Math.random(); 
    let experience = Math.random(); 
    let complexity = Math.random(); 
    let load = Math.random(); 
    let riskFactor = (complexity * 1.2) + (load * 1.0) - (experience * 1.5) - (budgetSufficiency * 0.8);
    let targetRisk = 1 / (1 + Math.exp(-riskFactor)); 
    trainingData.push({ input: [budgetSufficiency, experience, complexity, load], output: targetRisk });
}
const model = new SimpleML();
model.train(trainingData);
fs.writeFileSync(process.env.MODEL_PATH || './data/model.json', JSON.stringify({ weights: model.weights, bias: model.bias }));