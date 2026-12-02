const express = require('express');
const router = express.Router();

const Setor = require('../models/Setor');

// Listar setores
router.get('/', async (req, res) => {
  try {
    const setores = await Setor.find().sort({ nome: 1 });

    res.json(setores);
  } catch (error) {
    console.error('ERRO AO BUSCAR SETORES:', error);

    res.status(500).json({
      message: 'Erro ao buscar setores.'
    });
  }
});

// Cadastrar setor
router.post('/', async (req, res) => {
  try {
    const { nome } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({
        message: 'Informe o nome do setor.'
      });
    }

    const setor = await Setor.create({
      nome: nome.trim()
    });

    res.status(201).json(setor);
  } catch (error) {
    console.error('ERRO AO CADASTRAR SETOR:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Esse setor já está cadastrado.'
      });
    }

    res.status(500).json({
      message: error.message || 'Erro ao cadastrar setor.'
    });
  }
});

// Excluir setor
router.delete('/:id', async (req, res) => {
  try {
    const setor = await Setor.findByIdAndDelete(req.params.id);

    if (!setor) {
      return res.status(404).json({
        message: 'Setor não encontrado.'
      });
    }

    res.json({
      message: 'Setor excluído com sucesso.'
    });
  } catch (error) {
    console.error('ERRO AO EXCLUIR SETOR:', error);

    res.status(500).json({
      message: 'Erro ao excluir setor.'
    });
  }
});

module.exports = router;
