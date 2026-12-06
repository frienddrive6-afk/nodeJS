import express from "express";

const app = express();
const PORT = 3000;

const products = [
    { id: 1, name: "Laptop", price: 30000, category: "electronics" },
    { id: 2, name: "Phone", price: 15000, category: "electronics" },
    { id: 3, name: "Book", price: 400, category: "books" },
    { id: 4, name: "Headphones", price: 2000, category: "electronics" }
];


app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();   
});


app.get("/api/products", (req, res) => {
    let result = products;  

    if (req.query.category) {
        result = result.filter(p => p.category === req.query.category);
    }

    if (req.query.minPrice) {
        const minPrice = Number(req.query.minPrice);

        if (Number.isNaN(minPrice)) {
            return res.status(400).json({ 
                error: "minPrice должен быть числом" 
            });
        }

        result = result.filter(p => p.price >= minPrice);
    }

    res.json(result);
});

app.get("/api/products/:id", (req, res) => {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
        return res.status(400).json({ 
            error: "id должен быть числом" 
        });
    }

    const product = products.find(p => p.id === id);

    if (!product) {
        return res.status(404).json({ 
            error: "Товар не найден" 
        });
    }

    res.json(product);
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});