
const mongoose = require("mongoose");

const colaboradorSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, "O nome é obrigatório"],
      trim: true,
    },
    setor: {
      type: String,
      required: [true, "O setor é obrigatório"],
      trim: true,
    },
    tipoEscala: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TipoEscala",
      required: [true, "A escala é obrigatória"],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Colaborador", colaboradorSchema);
