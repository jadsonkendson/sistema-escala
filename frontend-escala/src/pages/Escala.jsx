
import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";

import {
  Button,
  Card,
  Col,
  DatePicker,
  Modal,
  Row,
  Select,
  Space,
  Typography,
  message,
  Radio,
  Empty,
} from "antd";

import {
  PlusOutlined,
  DeleteOutlined,
  PrinterOutlined,
  ReloadOutlined,
  EditOutlined,
} from "@ant-design/icons";

import api from "../services/api";

dayjs.locale("pt-br");

const { Title, Text } = Typography;

const tiposFolga = [
  { label: "Folga semanal (DSR)", value: "DSR" },
  { label: "Folga compensatória", value: "compensatoria" },
  { label: "Banco de horas", value: "banco_horas" },
  { label: "Feriado", value: "feriado" },
  { label: "Folga acordada", value: "acordada" },
  { label: "Outro", value: "outro" },
];

function embaralhar(array) {
  const resultado = [...array];

  for (let i = resultado.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [resultado[i], resultado[j]] = [
      resultado[j],
      resultado[i],
    ];
  }

  return resultado;
}

function obterPadraoEscala(colaborador) {
  const tipo =
    colaborador.tipoEscala?.tipo ||
    colaborador.tipoEscala?.nome ||
    colaborador.tipoEscala ||
    "5x2";

  const normalizado = String(tipo).replace(/\s/g, "").toLowerCase();

  if (normalizado.includes("6x1")) {
    return { trabalho: 6, folga: 1 };
  }

  if (normalizado.includes("5x2")) {
    return { trabalho: 5, folga: 2 };
  }

  if (normalizado.includes("4x2")) {
    return { trabalho: 4, folga: 2 };
  }

  // Padrão utilizado quando o tipo não está identificado.
  return { trabalho: 5, folga: 2 };
}

function obterNomeTipoFolga(tipo) {
  const opcao = tiposFolga.find(
    (item) => item.value === tipo
  );

  return opcao?.label || tipo || "Folga";
}

function Escala() {
  const [mesAtual, setMesAtual] = useState(dayjs());
  const [setorSelecionado, setSetorSelecionado] = useState("todos");

  const [colaboradores, setColaboradores] = useState([]);
  const [setores, setSetores] = useState([]);
  const [turnos, setTurnos] = useState([]);

  const [escalas, setEscalas] = useState({});

  const [modalAberto, setModalAberto] = useState(false);
  const [dataSelecionada, setDataSelecionada] = useState(null);

  const [colaboradorSelecionado, setColaboradorSelecionado] =
    useState(null);

  const [turnoSelecionado, setTurnoSelecionado] = useState(null);
  const [statusSelecionado, setStatusSelecionado] =
    useState("trabalho");

  const [tipoFolgaSelecionado, setTipoFolgaSelecionado] =
    useState(null);

  const [editando, setEditando] = useState(false);

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [
        resColaboradores,
        resSetores,
        resTurnos,
      ] = await Promise.all([
        api.get("/colaboradores"),
        api.get("/setores"),
        api.get("/turnos"),
      ]);

      setColaboradores(resColaboradores.data);
      setSetores(resSetores.data);
      setTurnos(resTurnos.data);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);

      message.error(
        "Erro ao carregar colaboradores, setores ou turnos."
      );
    }
  };

  const diasNoMes = mesAtual.daysInMonth();
  const primeiroDia = mesAtual.startOf("month").day();

  const diasCalendario = useMemo(() => {
    const dias = [];

    for (let i = 0; i < primeiroDia; i++) {
      dias.push(null);
    }

    for (let dia = 1; dia <= diasNoMes; dia++) {
      dias.push(mesAtual.date(dia));
    }

    return dias;
  }, [mesAtual, primeiroDia, diasNoMes]);

  const colaboradoresFiltrados = colaboradores.filter(
    (colaborador) => {
      if (setorSelecionado === "todos") return true;

      return colaborador.setor === setorSelecionado;
    }
  );

  // Verifica se o colaborador trabalha em determinada data.
  const estaTrabalhando = (colaboradorId, data, registros = escalas) => {
    const lista = registros[data] || [];

    return lista.some(
      (item) =>
        item.colaboradorId === colaboradorId &&
        item.status !== "folga"
    );
  };

  // Verifica os dias consecutivos anteriores e posteriores.
  const ultrapassaLimite5x2 = (
    colaboradorId,
    data,
    registros = escalas
  ) => {
    let consecutivos = 1;

    for (let i = 1; i <= 5; i++) {
      const anterior = dayjs(data)
        .subtract(i, "day")
        .format("YYYY-MM-DD");

      if (estaTrabalhando(colaboradorId, anterior, registros)) {
        consecutivos++;
      } else {
        break;
      }
    }

    for (let i = 1; i <= 5; i++) {
      const posterior = dayjs(data)
        .add(i, "day")
        .format("YYYY-MM-DD");

      if (estaTrabalhando(colaboradorId, posterior, registros)) {
        consecutivos++;
      } else {
        break;
      }
    }

    return consecutivos > 5;
  };

  // =====================================================
  // GERAÇÃO AUTOMÁTICA DA ESCALA
  // =====================================================

  const gerarEscalaAutomatica = () => {
    if (colaboradores.length === 0) {
      message.warning("Cadastre colaboradores antes de gerar a escala.");
      return;
    }

    if (turnos.length === 0) {
      message.warning("Cadastre pelo menos um turno antes de gerar a escala.");
      return;
    }

    Modal.confirm({
      title: "Gerar escala automaticamente?",
      content:
        "A escala do mês selecionado será substituída por uma nova distribuição aleatória de trabalho, folgas e turnos.",
      okText: "Gerar escala",
      cancelText: "Cancelar",
      onOk: () => {
        const novaEscala = {};

        const totalDias = mesAtual.daysInMonth();

        const colaboradoresEmbaralhados = embaralhar(
          colaboradores
        );

        colaboradoresEmbaralhados.forEach((colaborador) => {
          const padrao = obterPadraoEscala(colaborador);

          const tamanhoCiclo =
            padrao.trabalho + padrao.folga;

          // Cada colaborador recebe um início de ciclo aleatório.
          const inicioAleatorio = Math.floor(
            Math.random() * tamanhoCiclo
          );

          // Embaralha os turnos para distribuir aleatoriamente.
          const turnosEmbaralhados = embaralhar(turnos);

          for (let dia = 1; dia <= totalDias; dia++) {
            const posicao =
              (dia - 1 + inicioAleatorio) % tamanhoCiclo;

            const trabalhando = posicao < padrao.trabalho;

            const data = mesAtual
              .date(dia)
              .format("YYYY-MM-DD");

            if (!novaEscala[data]) {
              novaEscala[data] = [];
            }

            let turno = null;

            if (trabalhando) {
              turno =
                turnosEmbaralhados[
                  (dia - 1) % turnosEmbaralhados.length
                ];
            }

            const registro = {
              colaboradorId: colaborador._id,
              nome: colaborador.nome,
              setor: colaborador.setor,

              status: trabalhando ? "trabalho" : "folga",

              tipoFolga: trabalhando ? null : "DSR",

              turnoId: turno?._id || null,
              turno: turno?.nome || null,
              entrada: turno?.entrada || null,
              saida: turno?.saida || null,
            };

            novaEscala[data].push(registro);
          }
        });

        setEscalas(novaEscala);

        message.success(
          "Escala mensal gerada com sucesso! Agora você pode editá-la."
        );
      },
    });
  };

  // =====================================================
  // ADICIONAR REGISTRO
  // =====================================================

  const abrirModal = (data) => {
    setDataSelecionada(data.format("YYYY-MM-DD"));

    setColaboradorSelecionado(null);
    setTurnoSelecionado(null);
    setStatusSelecionado("trabalho");
    setTipoFolgaSelecionado(null);

    setEditando(false);
    setModalAberto(true);
  };

  // =====================================================
  // EDITAR REGISTRO EXISTENTE
  // =====================================================

  const abrirEdicao = (data, item) => {
    setDataSelecionada(data);

    setColaboradorSelecionado(item.colaboradorId);
    setTurnoSelecionado(item.turnoId || null);
    setStatusSelecionado(item.status || "trabalho");
    setTipoFolgaSelecionado(item.tipoFolga || null);

    setEditando(true);
    setModalAberto(true);
  };

  // =====================================================
  // SALVAR ADIÇÃO OU EDIÇÃO
  // =====================================================

  const adicionarColaborador = () => {
    if (!colaboradorSelecionado) {
      message.warning("Selecione um colaborador.");
      return;
    }

    if (
      statusSelecionado === "trabalho" &&
      !turnoSelecionado
    ) {
      message.warning("Selecione um turno.");
      return;
    }

    if (
      statusSelecionado === "folga" &&
      !tipoFolgaSelecionado
    ) {
      message.warning("Selecione o tipo de folga.");
      return;
    }

    const colaborador = colaboradores.find(
      (item) => item._id === colaboradorSelecionado
    );

    if (!colaborador) return;

    const listaAtual = escalas[dataSelecionada] || [];

    const registroExistente = listaAtual.find(
      (item) => item.colaboradorId === colaborador._id
    );

    if (!editando && registroExistente) {
      message.warning(
        "Esse colaborador já possui uma situação definida neste dia."
      );

      return;
    }

    const tipoEscala =
      colaborador.tipoEscala?.tipo ||
      colaborador.tipoEscala?.nome ||
      colaborador.tipoEscala ||
      "";

    const eh5x2 = String(tipoEscala)
      .replace(/\s/g, "")
      .toLowerCase()
      .includes("5x2");

    // Monta uma versão temporária sem o registro atual.
    const escalasTemporarias = {
      ...escalas,
      [dataSelecionada]: listaAtual.filter(
        (item) => item.colaboradorId !== colaborador._id
      ),
    };

    // Verifica o limite de dias consecutivos.
    if (
      statusSelecionado === "trabalho" &&
      eh5x2 &&
      ultrapassaLimite5x2(
        colaborador._id,
        dataSelecionada,
        escalasTemporarias
      )
    ) {
      message.error(
        "Não é permitido trabalhar mais de 5 dias consecutivos na escala 5x2."
      );

      return;
    }

    const turno =
      statusSelecionado === "trabalho"
        ? turnos.find(
            (item) => item._id === turnoSelecionado
          )
        : null;

    if (statusSelecionado === "trabalho" && !turno) {
      message.error("Turno não encontrado.");
      return;
    }

    const novoRegistro = {
      colaboradorId: colaborador._id,
      nome: colaborador.nome,
      setor: colaborador.setor,

      status: statusSelecionado,

      tipoFolga:
        statusSelecionado === "folga"
          ? tipoFolgaSelecionado
          : null,

      turnoId: turno?._id || null,
      turno: turno?.nome || null,
      entrada: turno?.entrada || null,
      saida: turno?.saida || null,
    };

    setEscalas((prev) => {
      const lista = (prev[dataSelecionada] || []).filter(
        (item) => item.colaboradorId !== colaborador._id
      );

      return {
        ...prev,
        [dataSelecionada]: [
          ...lista,
          novoRegistro,
        ],
      };
    });

    setModalAberto(false);

    message.success(
      editando
        ? "Escala atualizada com sucesso."
        : "Colaborador adicionado à escala."
    );
  };

  // =====================================================
  // REMOVER REGISTRO
  // =====================================================

  const removerColaborador = (data, colaboradorId) => {
    Modal.confirm({
      title: "Remover registro?",
      content: "Deseja remover este colaborador deste dia?",
      okText: "Remover",
      cancelText: "Cancelar",
      okButtonProps: { danger: true },

      onOk: () => {
        setEscalas((prev) => ({
          ...prev,

          [data]: (prev[data] || []).filter(
            (item) => item.colaboradorId !== colaboradorId
          ),
        }));

        message.success("Registro removido da escala.");
      },
    });
  };

  // =====================================================
  // =====================================================
  // DADOS DA TABELA COMPACTA DE IMPRESSÃO
  // =====================================================

  const colaboradoresParaImpressao = colaboradoresFiltrados
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome));

  const diasDoMes = Array.from(
    { length: diasNoMes },
    (_, index) => index + 1
  );

  // A impressão é dividida em duas tabelas na mesma página: dias 01–15 e 16–fim do mês.
  const faixasDeImpressao = [
    { titulo: "Dias 01 a 15", dias: diasDoMes.filter((dia) => dia <= 15) },
    { titulo: `Dias 16 a ${diasNoMes}`, dias: diasDoMes.filter((dia) => dia >= 16) },
  ].filter((faixa) => faixa.dias.length > 0);

  const obterRegistro = (colaboradorId, dia) => {
    const data = mesAtual.date(dia).format("YYYY-MM-DD");

    return (escalas[data] || []).find(
      (item) =>
        item.colaboradorId === colaboradorId &&
        (setorSelecionado === "todos" ||
          item.setor === setorSelecionado)
    );
  };

  const siglasFolga = {
    DSR: "DSR",
    compensatoria: "COMP",
    banco_horas: "BH",
    feriado: "FER",
    acordada: "AC",
    outro: "OUT",
  };

  const siglasTurno = (nome) => {
    if (!nome) return "T";
    return nome.trim().substring(0, 2).toUpperCase();
  };

  const turnosUtilizados = turnos.filter((turno) =>
    Object.values(escalas).some((lista) =>
      lista.some(
        (item) =>
          item.turnoId === turno._id &&
          (setorSelecionado === "todos" ||
            item.setor === setorSelecionado)
      )
    )
  );

  // =====================================================
  // RENDERIZAÇÃO
  // =====================================================

  return (
    <div>
      {/* CABEÇALHO */}

      <Row
        justify="space-between"
        align="middle"
        style={{ marginBottom: 24 }}
      >
        <Col>
          <Title level={3} style={{ margin: 0 }}>
            Montar escala
          </Title>

          <Text type="secondary">
            Gere automaticamente e ajuste a escala mensal.
          </Text>
        </Col>

        <Col>
          <Space wrap>
            <DatePicker
              picker="month"
              value={mesAtual}
              format="MMMM [de] YYYY"
              onChange={(data) => data && setMesAtual(data)}
              allowClear={false}
            />

            <Button onClick={() => setMesAtual(dayjs())}>
              Hoje
            </Button>

            <Button
              type="primary"
              icon={<ReloadOutlined />}
              onClick={gerarEscalaAutomatica}
            >
              Gerar escala
            </Button>

            <Button
              icon={<PrinterOutlined />}
              onClick={() => window.print()}
            >
              Imprimir
            </Button>
          </Space>
        </Col>
      </Row>

      {/* FILTRO DE SETOR */}

      <Row style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={8}>
          <Text strong>Setor</Text>

          <Select
            style={{ width: "100%", marginTop: 6 }}
            value={setorSelecionado}
            onChange={setSetorSelecionado}
            options={[
              { label: "Todos os setores", value: "todos" },
              ...setores.map((item) => ({
                label: item.nome,
                value: item.nome,
              })),
            ]}
          />
        </Col>
      </Row>

      {/* ÁREA DE IMPRESSÃO */}

      <div className="area-impressao-escala">
        <div className="cabecalho-impressao">
          <Title
            level={3}
            style={{
              margin: 0,
              textTransform: "capitalize",
            }}
          >
            Escala de {mesAtual.format("MMMM [de] YYYY")}
          </Title>

          <Text>
            {setorSelecionado === "todos"
              ? "Todos os setores"
              : `Setor: ${setorSelecionado}`}
          </Text>
        </div>

        {/* TABELAS COMPACTAS: DUAS METADES DO MÊS NA MESMA PÁGINA */}
        <div className="tabelas-impressao-escala">
          {faixasDeImpressao.map((faixa, indice) => (
            <section
              className="pagina-impressao-escala"
              key={faixa.titulo}
            >
              <div className="cabecalho-pagina-impressao">
                <strong>
                  Escala de {mesAtual.format("MMMM [de] YYYY")}
                </strong>
                <span>
                  {setorSelecionado === "todos"
                    ? "Todos os setores"
                    : `Setor: ${setorSelecionado}`}
                </span>
                <b>{faixa.titulo}</b>
              </div>

              <table>
                <thead>
                  <tr>
                    <th className="colaborador-nome">Colaborador</th>
                    {faixa.dias.map((dia) => (
                      <th key={dia}>{String(dia).padStart(2, "0")}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {colaboradoresParaImpressao.map((colaborador) => (
                    <tr key={colaborador._id}>
                      <td className="colaborador-nome">
                        {colaborador.nome}
                      </td>

                      {faixa.dias.map((dia) => {
                        const registro = obterRegistro(colaborador._id, dia);

                        if (!registro) {
                          return <td key={dia} className="celula-vazia">-</td>;
                        }

                        if (registro.status === "folga") {
                          return (
                            <td key={dia} className="celula-folga">
                              {siglasFolga[registro.tipoFolga] || "F"}
                            </td>
                          );
                        }

                        return (
                          <td key={dia} className="celula-trabalho">
                            {siglasTurno(registro.turno)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="legenda-impressao">
                <strong>Legenda:</strong>
                <span>Sigla do turno = Trabalho</span>
                <span>DSR = Descanso semanal</span>
                <span>COMP = Compensatória</span>
                <span>BH = Banco de horas</span>
                <span>FER = Feriado</span>
                <span>AC = Folga acordada</span>
                <span>OUT = Outro</span>
              </div>

              <div className="turnos-impressao">
                <strong>Turnos:</strong>
                {turnosUtilizados.length > 0 ? (
                  turnosUtilizados.map((turno) => (
                    <span key={turno._id}>
                      {siglasTurno(turno.nome)} — {turno.nome}: {turno.entrada} às {turno.saida}
                    </span>
                  ))
                ) : (
                  <span>Nenhum turno utilizado no mês.</span>
                )}
              </div>
            </section>
          ))}
        </div>

        {/* CALENDÁRIO */}

        <Card
          className="card-escala-impressao"
          styles={{ body: { padding: 8 } }}
        >
          <div
            className="grade-calendario"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
              gap: 4,
            }}
          >
            {[
              "Dom",
              "Seg",
              "Ter",
              "Qua",
              "Qui",
              "Sex",
              "Sáb",
            ].map((dia) => (
              <div
                key={dia}
                style={{
                  textAlign: "center",
                  padding: 12,
                  fontWeight: 600,
                }}
              >
                {dia}
              </div>
            ))}

            {diasCalendario.map((data, index) => {
              if (!data) {
                return (
                  <div
                    key={`vazio-${index}`}
                    style={{
                      minHeight: 145,
                      background:
                        "var(--ant-color-fill-quaternary)",
                      borderRadius: 6,
                    }}
                  />
                );
              }

              const chaveData = data.format("YYYY-MM-DD");

              const lista = (escalas[chaveData] || [])
                .filter(
                  (item) =>
                    setorSelecionado === "todos" ||
                    item.setor === setorSelecionado
                )
                .sort((a, b) =>
                  a.nome.localeCompare(b.nome)
                );

              const hoje = data.isSame(dayjs(), "day");

              return (
                <div
                  key={chaveData}
                  className="dia-calendario"
                  style={{
                    minHeight: 145,
                    minWidth: 0,

                    border: hoje
                      ? "1px solid #1677ff"
                      : "1px solid var(--ant-color-border)",

                    borderRadius: 6,
                    padding: 8,

                    background: hoje
                      ? "var(--ant-color-primary-bg)"
                      : "var(--ant-color-bg-container)",

                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      strong
                      style={{
                        color: hoje ? "#1677ff" : undefined,
                      }}
                    >
                      {data.format("DD")}
                    </Text>

                    <Button
                      className="botao-acao-escala"
                      type="text"
                      size="small"
                      icon={<PlusOutlined />}
                      onClick={() => abrirModal(data)}
                    />
                  </div>

                  <div style={{ marginTop: 8 }}>
                    {lista.map((item) => {
                      const estaDeFolga =
                        item.status === "folga";

                      return (
                        <div
                          key={item.colaboradorId}
                          className="item-colaborador-escala"
                          onClick={() =>
                            abrirEdicao(chaveData, item)
                          }
                          style={{
                            background: estaDeFolga
                              ? "#fff7e6"
                              : "var(--ant-color-fill-secondary)",

                            border: estaDeFolga
                              ? "1px solid #ffd591"
                              : "1px solid transparent",

                            borderRadius: 5,
                            padding: "5px 6px",
                            marginBottom: 5,
                            cursor: "pointer",
                          }}
                          title="Clique para editar"
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <Text
                              strong
                              style={{
                                fontSize: 11,
                                display: "block",
                              }}
                              ellipsis
                            >
                              {item.nome}
                            </Text>

                            <Space size={0}>
                              <Button
                                className="botao-acao-escala"
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  abrirEdicao(chaveData, item);
                                }}
                              />

                              <Button
                                className="botao-acao-escala"
                                type="text"
                                danger
                                size="small"
                                icon={<DeleteOutlined />}
                                onClick={(e) => {
                                  e.stopPropagation();

                                  removerColaborador(
                                    chaveData,
                                    item.colaboradorId
                                  );
                                }}
                              />
                            </Space>
                          </div>

                          {estaDeFolga ? (
                            <Text
                              style={{
                                fontSize: 10,
                                color: "#d48806",
                                fontWeight: 600,
                                display: "block",
                              }}
                            >
                              {obterNomeTipoFolga(item.tipoFolga)}
                            </Text>
                          ) : (
                            <>
                              <Text
                                type="secondary"
                                style={{
                                  fontSize: 10,
                                  display: "block",
                                }}
                              >
                                {item.turno || "Sem turno"}{" "}
                                · {item.entrada || "--"}–
                                {item.saida || "--"}
                              </Text>

                              <Text
                                style={{
                                  fontSize: 10,
                                  color: "#389e0d",
                                  fontWeight: 600,
                                }}
                              >
                                Trabalho
                              </Text>
                            </>
                          )}
                        </div>
                      );
                    })}

                    {lista.length === 0 && (
                      <Text
                        className="texto-sem-colaboradores"
                        type="secondary"
                        style={{ fontSize: 11 }}
                      >
                        Sem registros
                      </Text>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* MODAL DE ADIÇÃO E EDIÇÃO */}

      <Modal
        title={`${editando ? "Editar" : "Adicionar"} à escala - ${
          dataSelecionada
            ? dayjs(dataSelecionada).format("DD/MM/YYYY")
            : ""
        }`}
        open={modalAberto}
        onCancel={() => setModalAberto(false)}
        onOk={adicionarColaborador}
        okText={editando ? "Salvar alterações" : "Adicionar"}
        cancelText="Cancelar"
        okButtonProps={{
          disabled:
            !colaboradorSelecionado ||
            (statusSelecionado === "trabalho" &&
              !turnoSelecionado) ||
            (statusSelecionado === "folga" &&
              !tipoFolgaSelecionado),
        }}
        destroyOnHidden
      >
        <Space
          direction="vertical"
          style={{ width: "100%" }}
          size="middle"
        >
          <div>
            <Text strong>Colaborador</Text>

            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Buscar colaborador..."
              style={{ width: "100%", marginTop: 6 }}
              value={colaboradorSelecionado}
              disabled={editando}
              onChange={setColaboradorSelecionado}
              options={colaboradoresFiltrados.map((item) => ({
                label: `${item.nome} - ${item.setor}`,
                value: item._id,
              }))}
            />
          </div>

          <div>
            <Text strong>Situação do dia</Text>

            <Radio.Group
              value={statusSelecionado}
              onChange={(e) => {
                setStatusSelecionado(e.target.value);
                setTurnoSelecionado(null);
                setTipoFolgaSelecionado(null);
              }}
              style={{
                display: "flex",
                width: "100%",
                marginTop: 8,
              }}
            >
              <Radio.Button
                value="trabalho"
                style={{ flex: 1, textAlign: "center" }}
              >
                Trabalho
              </Radio.Button>

              <Radio.Button
                value="folga"
                style={{ flex: 1, textAlign: "center" }}
              >
                Folga
              </Radio.Button>
            </Radio.Group>
          </div>

          {statusSelecionado === "trabalho" && (
            <div>
              <Text strong>Turno</Text>

              <Select
                placeholder="Selecione o turno..."
                style={{ width: "100%", marginTop: 6 }}
                value={turnoSelecionado}
                onChange={setTurnoSelecionado}
                options={turnos.map((item) => ({
                  label: `${item.nome} (${item.entrada} - ${item.saida})`,
                  value: item._id,
                }))}
              />
            </div>
          )}

          {statusSelecionado === "folga" && (
            <div>
              <Text strong>Tipo de folga</Text>

              <Select
                placeholder="Selecione o tipo de folga..."
                style={{ width: "100%", marginTop: 6 }}
                value={tipoFolgaSelecionado}
                onChange={setTipoFolgaSelecionado}
                options={tiposFolga}
              />
            </div>
          )}
        </Space>
      </Modal>

      {/* ESTILIZAÇÃO DA IMPRESSÃO */}

      <style>
        {`
          .cabecalho-impressao {
            display: none;
          }

          .tabelas-impressao-escala {
            display: none;
          }

          @media print {
            @page {
              size: A4 landscape;
              margin: 6mm;
            }

            html,
            body {
              background: white !important;
              margin: 0 !important;
              padding: 0 !important;
            }

            body * {
              visibility: hidden !important;
            }

            .area-impressao-escala,
            .area-impressao-escala * {
              visibility: visible !important;
            }

            .area-impressao-escala {
              position: absolute !important;
              top: 0 !important;
              left: 0 !important;
              width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
              color: #222 !important;
            }

            /* As duas metades do mês ficam empilhadas na mesma folha. */
            .cabecalho-impressao {
              display: none !important;
            }

            /* O calendário visual fica apenas na tela. */
            .card-escala-impressao {
              display: none !important;
            }

            .tabelas-impressao-escala {
              display: block !important;
              width: 100% !important;
              font-family: Arial, sans-serif !important;
            }

            .pagina-impressao-escala {
              width: 100% !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              margin: 0 0 7mm !important;
            }

            .pagina-impressao-escala + .pagina-impressao-escala {
              margin-top: 4mm !important;
              padding-top: 3mm !important;
              border-top: 1px dashed #888 !important;
            }

            .cabecalho-pagina-impressao {
              display: flex !important;
              align-items: center !important;
              justify-content: space-between !important;
              gap: 10px !important;
              margin: 0 0 6px !important;
              font-size: 11pt !important;
              color: #111 !important;
              text-transform: capitalize !important;
            }

            .tabelas-impressao-escala table {
              width: 100% !important;
              border-collapse: collapse !important;
              table-layout: fixed !important;
              font-size: 9pt !important;
            }

            .tabelas-impressao-escala th,
            .tabelas-impressao-escala td {
              border: 0.5px solid #b8b8b8 !important;
              text-align: center !important;
              vertical-align: middle !important;
              padding: 3px 1px !important;
              height: 11mm !important;
              line-height: 1.2 !important;
              color: #222 !important;
              overflow: hidden !important;
              white-space: nowrap !important;
            }

            .tabelas-impressao-escala th {
              background: #e9e9e9 !important;
              font-weight: 700 !important;
            }

            .tabelas-impressao-escala .colaborador-nome {
              width: 38mm !important;
              min-width: 38mm !important;
              max-width: 38mm !important;
              text-align: left !important;
              padding-left: 4px !important;
              font-size: 9pt !important;
              font-weight: 700 !important;
            }

            .tabelas-impressao-escala .celula-folga {
              background: #fff0d9 !important;
              color: #8a5700 !important;
              font-weight: 700 !important;
            }

            .tabelas-impressao-escala .celula-trabalho {
              color: #176b35 !important;
              font-weight: 700 !important;
            }

            .tabelas-impressao-escala .celula-vazia {
              color: #999 !important;
            }

            .legenda-impressao,
            .turnos-impressao {
              display: flex !important;
              flex-wrap: wrap !important;
              gap: 5px 12px !important;
              margin-top: 5px !important;
              font-size: 8pt !important;
              color: black !important;
            }

            .tabelas-impressao-escala tr {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }

            .tabelas-impressao-escala thead {
              display: table-header-group !important;
            }

            .botao-acao-escala,
            .texto-sem-colaboradores,
            .anticon {
              display: none !important;
            }

            .area-impressao-escala * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}
      </style>
    </div>
  );
}

export default Escala;
