// import readlineSync from 'readline-sync';
// import express from "express";

// const app = express();
// const PORT = 3000;

// app.use((req, res, next) =>
// {
//     console.log(`${req.method} ${req.url}`);
// });

// app.get("/", (req, res) => {
//     const users = [
//         { id: 1, name: "Anna", age: 20 },
//         { id: 2, name: "Max", age: 22 },
//         { id: 3, name: "Olena", age: 19 }
//     ];

//     const userId = Number(req.params.id);

//     const user = users.find((u) => u.id === userId);

//     if (!user) {
//         return res.status(404).json({ message: "User not found" });
//     }

//     res.json(user);
// });

// app.listen(PORT, () => {
//     console.log(`Server run on ${PORT}`);
// });




import express from "express";
 
const app = express();
 
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});
 

app.get("/", (req, res) => {
  res.send("Мій перший Express-сервер!");
});
 
app.get("/api/users", (req, res) => {
  res.json([
    { id: 1, name: "Anna" },
    { id: 2, name: "Ivan" },
    { id: 3, name: "Maria" }
  ]);
});
 
app.get("/api/users/:id", (req, res) => {
  const userId = Number(req.params.id);
 
  const users = [
    { id: 1, name: "Anna" },
    { id: 2, name: "Ivan" },
    { id: 3, name: "Maria" }
  ];
 
  const user = users.find(user => user.id === userId);
 
  if (!user) {
    return res.status(404).json({ message: "Користувача не знайдено" });
  }
 
  res.json(user);
});
 
app.listen(3000, () => {
  console.log("Сервер запущено: http://localhost:3000");
});

