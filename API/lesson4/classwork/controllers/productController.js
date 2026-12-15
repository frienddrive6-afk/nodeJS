import { products } from "../data/products.js";   

export const getProducts = (req, res) => 
{
    res.json(products);
};

export const getPoductsById = (req, res) =>
{
    const id = Number(req.params.id);
    const product = products.find(item => item.id === id);
    if(!product)
    {
        return res.status(404).json({
            message: "Продукт не найден"
        });
    }
    res.json(product);
};


export const createProduct = (req, res) =>
{
    const { name, price } = req.body;
    if(!name || price === undefined)
    {
        return res.status(400).json({
            message: "Имя и цена не найдены"
        });
    }

    if(typeof name !== "string" || name.trim() === "")
    {
        return res.status(400).json({
            message: "Имя должно быть непустой строкой"
        });
    }

    if(typeof price !== "number" || price < 0)
    {
        return res.status(400).json({
            message: "Цена должна быть неотрицательным числом"
        });
    }

    const newProduct =
    {
        id: products.length ? Math.max(...products.map(item => item.id)) + 1 : 1,
        name: name.trim(),
        price
    };

    products.push(newProduct);
    res.status(201).json(newProduct);

};


export const updateProduct = (req, res) =>
{
    const id = Number(req.params.id);

    const {name, price} = req.body;
    const product = products.find(item => item.id === id);
    if(!product)
    {
        return res.status(404).json({
            message: "Продукт не найден"
        });
    }

    if(typeof name !== "string" || name.trim() === "")
    {
        return res.status(400).json({
            message: "Имя должно быть непустой строкой"
        });
    }

    if(typeof price !== "number" || price < 0)
    {
        return res.status(400).json({
            message: "Цена должна быть неотрицательным числом"
        });
    }

    product.name = name.trim();
    product.price = price;

    res.json(product);
};


export const deleteProduct = (req, res) =>
{
    const id = Number(req.params.id);

    const index = products.findIndex(item => item.id === id);
    if(index === -1)
    {
        return res.status(404).json({
            message: "Продукт не найден"
        });
    }

    const deleteProduct = products.splice(index, 1);
    res.json({message: "Продукт успешно удален", product: deleteProduct[0]});
};