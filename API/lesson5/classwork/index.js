import "dotenv/config";
import express from "express";
import { GoogleGenAI } from "@google/genai";


const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

const ai = new GoogleGenAI(
{
    apiKey: process.env.GEMINI_API_KEY,
});

const chats = new Map();


app.post("/api/chat", async (req, res) =>
{
    try 
    {
        const { sessionId, message } = req.body;

        if (
            typeof sessionId !== "string" ||
            !sessionId.trim() ||
            typeof message !== "string" ||
            !message.trim()
        )
        {
            return res.status(400).json(
            {
                message: "Потрібно передати sessionId та message",
            });
        }

        let chat = chats.get(sessionId);

        if (!chat)
        {
            chat = ai.chats.create(
            {
                model: MODEL,
                config: 
                {
                    systemInstruction: `
                        Ти - дружній AI-помічник з програмування.
                        Пояснюй складні речі простими словами.
                        Наводь короткі приклади. Відповідай українською мовою.`,
                },
            });
            chats.set(sessionId, chat);
        }

        const response = await chat.sendMessage(
        {
            message: message,
        });

        res.json(
        {
            sessionId,
            answer: response.text,
        });
    } 
    catch (error) 
    {
        console.error("Chat error:", error);
        res.status(500).json(
        {
            message: "Не вдалось отримати відповідь від ШІ",
        });
    }
});


app.listen(PORT, () =>
{
    console.log(`Server is run`);
});