const express = require("express");
const cors = require("cors");

const colaboradorRoutes = require("./routes/colaboradorRoutes");
const tipoEscalaRoutes = require("./routes/tipoEscalaRoutes");
const setorRoutes = require("./routes/setorRoutes");
const turnoRoutes = require('./routes/turnoRoutes');

const app = express();

console.log("--- TESTE DAS ROTAS ---");
console.log("Colaboradores:", typeof colaboradorRoutes);
console.log("Tipos de escala:", typeof tipoEscalaRoutes);
console.log("Setores:", typeof setorRoutes);

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "API Sistema de Escalas funcionando!",
  });
});

app.use("/api/colaboradores", colaboradorRoutes);
app.use("/api/setores", setorRoutes);
app.use("/api/tipos-escalas", tipoEscalaRoutes);
app.use('/api/turnos', turnoRoutes);

module.exports = app;
