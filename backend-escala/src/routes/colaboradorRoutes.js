
const express = require('express');
const router = express.Router();

const mongoose = require('mongoose');
const Colaborador = require('../models/Colaborador');

// Verificar se já existe colaborador com o mesmo nome e setor
const verificarDuplicidade = async (nome, setor, idIgnorado = null) => {
  const nomeNormalizado = nome.trim();
  const setorNormalizado = setor.trim();

  const filtro = {
    nome: { $regex: `^${nomeNormalizado.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    setor: { $regex: `^${setorNormalizado.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' }
  };

  if (idIgnorado) {
    filtro._id = { $ne: idIgnorado };
  }

  return Colaborador.exists(filtro);
};

// Listar colaboradores
router.get('/', async (req, res) => {
  try {
    const colaboradores = await Colaborador.find()
      .populate('tipoEscala', 'tipo')
      .sort({ nome: 1 });

    res.json(colaboradores);
  } catch (error) {
    console.error('ERRO AO BUSCAR COLABORADORES:', error);

    res.status(500).json({
      message: 'Erro ao buscar colaboradores.'
    });
  }
});

// Cadastrar colaborador
router.post('/', async (req, res) => {
  try {
    const { nome, setor, tipoEscala } = req.body;

    if (!nome?.trim() || !setor?.trim() || !tipoEscala) {
      return res.status(400).json({
        message: 'Nome, setor e escala são obrigatórios.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(tipoEscala)) {
      return res.status(400).json({
        message: 'Tipo de escala inválido.'
      });
    }

    const duplicado = await verificarDuplicidade(nome, setor);

    if (duplicado) {
      return res.status(409).json({
        message: 'Já existe um colaborador com esse nome neste setor.'
      });
    }

    const colaborador = await Colaborador.create({
      nome: nome.trim(),
      setor: setor.trim(),
      tipoEscala
    });

    await colaborador.populate('tipoEscala', 'tipo');

    res.status(201).json(colaborador);
  } catch (error) {
    console.error('ERRO AO CADASTRAR COLABORADOR:', error);

    res.status(500).json({
      message: 'Erro ao cadastrar colaborador.'
    });
  }
});

// Editar colaborador
router.put('/:id', async (req, res) => {
  try {
    const { nome, setor, tipoEscala } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'ID do colaborador inválido.'
      });
    }

    if (!nome?.trim() || !setor?.trim() || !tipoEscala) {
      return res.status(400).json({
        message: 'Nome, setor e escala são obrigatórios.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(tipoEscala)) {
      return res.status(400).json({
        message: 'Tipo de escala inválido.'
      });
    }

    const colaboradorExistente = await Colaborador.findById(id);

    if (!colaboradorExistente) {
      return res.status(404).json({
        message: 'Colaborador não encontrado.'
      });
    }

    const duplicado = await verificarDuplicidade(nome, setor, id);

    if (duplicado) {
      return res.status(409).json({
        message: 'Já existe um colaborador com esse nome neste setor.'
      });
    }

    colaboradorExistente.nome = nome.trim();
    colaboradorExistente.setor = setor.trim();
    colaboradorExistente.tipoEscala = tipoEscala;

    await colaboradorExistente.save();
    await colaboradorExistente.populate('tipoEscala', 'tipo');

    res.json(colaboradorExistente);
  } catch (error) {
    console.error('ERRO AO ATUALIZAR COLABORADOR:', error);

    res.status(500).json({
      message: 'Erro ao atualizar colaborador.'
    });
  }
});

// Excluir colaborador
router.delete('/:id', async (req, res) => {
  try {
    const colaborador = await Colaborador.findByIdAndDelete(req.params.id);

    if (!colaborador) {
      return res.status(404).json({
        message: 'Colaborador não encontrado.'
      });
    }

    res.json({
      message: 'Colaborador excluído com sucesso.'
    });
  } catch (error) {
    console.error('ERRO AO EXCLUIR COLABORADOR:', error);

    res.status(500).json({
      message: 'Erro ao excluir colaborador.'
    });
  }
});

module.exports = router;
