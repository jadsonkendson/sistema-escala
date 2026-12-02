const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Turno = require("../models/Turno");

const converterMinutos = (horario) => {
  const [hora, minuto] = horario.split(":").map(Number);
  return hora * 60 + minuto;
};

const validarTurno = ({ entrada, inicioIntervalo, fimIntervalo, saida }) => {
  const horarios = [entrada, inicioIntervalo, fimIntervalo, saida];

  if (horarios.some((h) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(h || ""))) {
    return false;
  }

  return (
    converterMinutos(entrada) < converterMinutos(inicioIntervalo) &&
    converterMinutos(inicioIntervalo) < converterMinutos(fimIntervalo) &&
    converterMinutos(fimIntervalo) < converterMinutos(saida)
  );
};

// Listar turnos
router.get("/", async (req, res) => {
  try {
    const turnos = await Turno.find().sort({ nome: 1 });
    res.json(turnos);
  } catch (error) {
    console.error("ERRO AO BUSCAR TURNOS:", error);
    res.status(500).json({ message: "Erro ao buscar turnos." });
  }
});

// Cadastrar turno
router.post("/", async (req, res) => {
  try {
    const { nome, entrada, inicioIntervalo, fimIntervalo, saida } = req.body;

    if (
      !nome?.trim() ||
      !entrada ||
      !inicioIntervalo ||
      !fimIntervalo ||
      !saida
    ) {
      return res.status(400).json({
        message: "Preencha todos os campos do turno.",
      });
    }

    if (!validarTurno({ entrada, inicioIntervalo, fimIntervalo, saida })) {
      return res.status(400).json({
        message:
          "Os horários devem seguir a ordem: entrada, início do intervalo, fim do intervalo e saída.",
      });
    }

    const turno = await Turno.create({
      nome: nome.trim(),
      entrada,
      inicioIntervalo,
      fimIntervalo,
      saida,
    });

    res.status(201).json(turno);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Já existe um turno com esse nome.",
      });
    }

    console.error("ERRO AO CADASTRAR TURNO:", error);
    res.status(500).json({ message: "Erro ao cadastrar turno." });
  }
});

// Editar turno
router.put("/:id", async (req, res) => {
  try {
    const { nome, entrada, inicioIntervalo, fimIntervalo, saida } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "ID do turno inválido.",
      });
    }

    if (
      !nome?.trim() ||
      !entrada ||
      !inicioIntervalo ||
      !fimIntervalo ||
      !saida
    ) {
      return res.status(400).json({
        message: "Preencha todos os campos do turno.",
      });
    }

    if (!validarTurno({ entrada, inicioIntervalo, fimIntervalo, saida })) {
      return res.status(400).json({
        message:
          "Os horários devem seguir a ordem: entrada, início do intervalo, fim do intervalo e saída.",
      });
    }

    const turnoExistente = await Turno.findById(id);

    if (!turnoExistente) {
      return res.status(404).json({
        message: "Turno não encontrado.",
      });
    }

    const nomeNormalizado = nome.trim();

    const duplicado = await Turno.findOne({
      _id: { $ne: id },
      nome: {
        $regex: `^${nomeNormalizado.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });

    if (duplicado) {
      return res.status(409).json({
        message: "Já existe um turno com esse nome.",
      });
    }

    turnoExistente.nome = nomeNormalizado;
    turnoExistente.entrada = entrada;
    turnoExistente.inicioIntervalo = inicioIntervalo;
    turnoExistente.fimIntervalo = fimIntervalo;
    turnoExistente.saida = saida;

    await turnoExistente.save();

    res.json(turnoExistente);
  } catch (error) {
    console.error("ERRO AO ATUALIZAR TURNO:", error);

    res.status(500).json({
      message: "Erro ao atualizar turno.",
    });
  }
});

// Excluir turno
router.delete("/:id", async (req, res) => {
  try {
    const turno = await Turno.findByIdAndDelete(req.params.id);

    if (!turno) {
      return res.status(404).json({
        message: "Turno não encontrado.",
      });
    }

    res.json({ message: "Turno excluído com sucesso!" });
  } catch (error) {
    console.error("ERRO AO EXCLUIR TURNO:", error);
    res.status(500).json({ message: "Erro ao excluir turno." });
  }
});

module.exports = router;
