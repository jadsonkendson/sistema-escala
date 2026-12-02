const mongoose = require('mongoose');

const tipoEscalaSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      required: [true, 'O tipo de escala é obrigatório'],
      unique: true,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('TipoEscala', tipoEscalaSchema);