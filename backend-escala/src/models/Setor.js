const mongoose = require('mongoose');

const setorSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'O nome do setor é obrigatório'],
      unique: true,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Setor', setorSchema);