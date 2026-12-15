import "dotenv/config";
import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY не задан в .env");
    process.exit(1);
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const chats = new Map();

function calculate(a, b, operation) {
    if (
        typeof a !== "number" ||
        Number.isNaN(a) ||
        typeof b !== "number" ||
        Number.isNaN(b)
    ) {
        throw new Error("Не те аргументы");
    }

    if (operation === "add") {
        return a + b;
    }
    if (operation === "subtract") {
        return a - b;
    }
    if (operation === "multiply") {
        return a * b;
    }
    if (operation === "divide") {
        if (b === 0) {
            throw new Error("Деление на ноль");
        }
        return a / b;
    }

    throw new Error("Неизвестная операция");
}

const calculateDeclaration = {
    name: "calculate",
    description: "использует базовую математическую операцию над двумя числами",
    parametersJsonSchema: {
        type: "object",
        properties: {
            a: {
                type: "number",
                description: "первое число",
            },
            b: {
                type: "number",
                description: "второе число",
            },
            operation: {
                type: "string",
                enum: ["add", "subtract", "multiply", "divide"],
                description: "Операция: прибавления, вычитания, умножения или деления",
            },
        },
        required: ["a", "b", "operation"],
    },
};

function weatherCodeToText(code) {
    const map = {
        0: "ясно",
        1: "переважно ясно",
        2: "мінлива хмарність",
        3: "похмуро",
        45: "туман",
        48: "паморозь / туман",
        51: "слабка мряка",
        61: "слабкий дощ",
        63: "помірний дощ",
        65: "сильний дощ",
        71: "слабкий сніг",
        73: "помірний сніг",
        80: "короткочасний дощ",
        95: "гроза",
    };

    return map[code] ?? `Код погоды ${code}`;
}

async function getWeather(city) {
    if (typeof city !== "string" || city.trim() === "") {
        throw new Error("Не верный город");
    }

    const cleanCity = city.trim();

    const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geoUrl.searchParams.set("name", cleanCity);
    geoUrl.searchParams.set("count", "1");
    geoUrl.searchParams.set("language", "uk");
    geoUrl.searchParams.set("format", "json");

    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) {
        throw new Error(`ошибка геокодирования: ${geoRes.status}`);
    }

    const geoData = await geoRes.json();
    const place = geoData.results?.[0];
    if (!place) {
        return {
            found: false,
            city: cleanCity,
            error: "не найдено",
        };
    }

    const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast");
    weatherUrl.searchParams.set("latitude", String(place.latitude));
    weatherUrl.searchParams.set("longitude", String(place.longitude));
    weatherUrl.searchParams.set(
        "current",
        "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code"
    );

    const weatherRes = await fetch(weatherUrl);
    if (!weatherRes.ok) {
        throw new Error(`ошибка получения данных о погоде: ${weatherRes.status}`);
    }

    const weatherData = await weatherRes.json();
    const current = weatherData.current;

    return {
        found: true,
        city: place.name,
        country: place.country ?? "",
        temperatureC: current?.temperature_2m,
        feelsLikeC: current?.apparent_temperature,
        humidityPercent: current?.relative_humidity_2m,
        windSpeedKmh: current?.wind_speed_10m,
        condition: weatherCodeToText(current?.weather_code),
    };
}

const getWeatherDeclaration = {
    name: "getWeather",
    description: "возвращает текущую погоду в указанном городе",
    parametersJsonSchema: {
        type: "object",
        properties: {
            city: {
                type: "string",
                description: "название города",
            },
        },
        required: ["city"],
    },
};

const toolsConfig = [
    {
        functionDeclarations: [calculateDeclaration, getWeatherDeclaration],
    },
];

async function executeToolCall(call) {
    switch (call.name) {
        case "calculate": {
            const { a, b, operation } = call.args ?? {};
            return { results: calculate(a, b, operation) };
        }
        case "getWeather": {
            const { city } = call.args ?? {};
            return { results: await getWeather(city) };
        }
        default:
            throw new Error(`Неизвестная функция: ${call.name}`);
    }
}

app.post("/api/chat", async (req, res) => {
    try {
        const { sessionId, message } = req.body;
        if (
            typeof sessionId !== "string" ||
            !sessionId.trim() ||
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({ message: "неверные данные" });
        }

        let chat = chats.get(sessionId);
        if (!chat) {
            chat = ai.chats.create({
                model: MODEL,
                config: {
                    systemInstruction: `Ты дружественный AI помощник по программированию. 
                    Объясняй сложные вещи простыми словами. 
                    Приводи короткие примеры. Если для ответа нужны расчёты или актуальная погода — используй доступные инструменты. 
                    Не выдумывай данные о погоде, если инструмент выдал ошибку или город не найден.`,
                    tools: toolsConfig,
                },
            });

            chats.set(sessionId, chat);
        }

        let response = await chat.sendMessage({
            message: message,
        });

        const usedTools = [];
        const maxIterations = 5;
        let step = 0;

        while (
            response.functionCalls &&
            response.functionCalls.length > 0 &&
            step < maxIterations
        ) {
            step++;
            const functionResponseParts = [];

            for (const call of response.functionCalls) {
                let output;
                try {
                    output = await executeToolCall(call);
                } catch (toolError) {
                    output = {
                        error:
                            toolError instanceof Error
                                ? toolError.message
                                : String(toolError),
                    };
                }

                usedTools.push({
                    name: call.name,
                    args: call.args,
                    output: output,
                });

                functionResponseParts.push({
                    functionResponse: {
                        id: call.id,
                        name: call.name,
                        response: output,
                    },
                });
            }

            response = await chat.sendMessage({
                message: functionResponseParts,
            });
        }

        res.json({
            sessionId,
            answer: response.text ?? "",
            usedTools,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "внутренняя ошибка сервера" });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});