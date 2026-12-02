
const mongoose = require('mongoose');

const turnoSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'O nome do turno é obrigatório'],
      trim: true
    },
    entrada: {
      type: String,
      required: [true, 'O horário de entrada é obrigatório']
    },
    inicioIntervalo: {
      type: String,
      required: [true, 'O início do intervalo é obrigatório']
    },
    fimIntervalo: {
      type: String,
      required: [true, 'O fim do intervalo é obrigatório']
    },
    saida: {
      type: String,
      required: [true, 'O horário de saída é obrigatório']
    }
  },
  { timestamps: true }
);

turnoSchema.index({ nome: 1 }, { unique: true });

module.exports = mongoose.model('Turno', turnoSchema);
