const express = require('express');
const router = express.Router();

const TipoEscala = require('../models/TipoEscala');

// Listar escalas
router.get('/', async (req, res) => {
  try {
    const escalas = await TipoEscala.find().sort({ tipo: 1 });
    res.json(escalas);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao buscar escalas.' });
  }
});

// Cadastrar escala
router.post('/', async (req, res) => {
  try {
    const { tipo } = req.body;

    if (!tipo || !tipo.trim()) {
      return res.status(400).json({
        message: 'Informe o tipo de escala.'
      });
    }

    const escala = await TipoEscala.create({
      tipo: tipo.trim()
    });

    res.status(201).json(escala);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Esse tipo de escala já está cadastrado.'
      });
    }

    res.status(500).json({
      message: 'Erro ao cadastrar escala.'
    });
  }
});

// Excluir escala
router.delete('/:id', async (req, res) => {
  try {
    const escala = await TipoEscala.findByIdAndDelete(req.params.id);

    if (!escala) {
      return res.status(404).json({
        message: 'Escala não encontrada.'
      });
    }

    res.json({ message: 'Escala excluída com sucesso.' });
  } catch (error) {
    res.status(500).json({
      message: 'Erro ao excluir escala.'
    });
  }
});
console.log('Router:', typeof router);
console.log('Exportação:', typeof module.exports);
module.exports = router;