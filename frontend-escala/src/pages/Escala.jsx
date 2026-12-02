import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";

import {
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Modal,
  Row,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from "antd";

import {
  LeftOutlined,
  RightOutlined,
  PlusOutlined,
  DeleteOutlined,
  PrinterOutlined,
} from "@ant-design/icons";

import api from "../services/api";

dayjs.locale("pt-br");

const { Title, Text } = Typography;

function Escala() {
  const [mesAtual, setMesAtual] = useState(dayjs());
  const [setorSelecionado, setSetorSelecionado] = useState("todos");

  const [colaboradores, setColaboradores] = useState([]);
  const [setores, setSetores] = useState([]);
  const [turnos, setTurnos] = useState([]);

  const [modalAberto, setModalAberto] = useState(false);
  const [dataSelecionada, setDataSelecionada] = useState(null);

  const [colaboradorSelecionado, setColaboradorSelecionado] = useState(null);
  const [turnoSelecionado, setTurnoSelecionado] = useState(null);

  // Escalas temporárias da tela
  const [escalas, setEscalas] = useState({});

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [resColaboradores, resSetores, resTurnos] = await Promise.all([
        api.get("/colaboradores"),
        api.get("/setores"),
        api.get("/turnos"),
      ]);

      setColaboradores(resColaboradores.data);
      setSetores(resSetores.data);
      setTurnos(resTurnos.data);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      message.error("Erro ao carregar colaboradores, setores ou turnos.");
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

  const colaboradoresFiltrados = colaboradores.filter((colaborador) => {
    if (setorSelecionado === "todos") return true;
    return colaborador.setor === setorSelecionado;
  });

  const abrirModal = (data) => {
    setDataSelecionada(data.format("YYYY-MM-DD"));
    setColaboradorSelecionado(null);
    setTurnoSelecionado(null);
    setModalAberto(true);
  };

  const adicionarColaborador = () => {
    if (!colaboradorSelecionado || !turnoSelecionado) {
      message.warning("Selecione o colaborador e o turno.");
      return;
    }

    const colaborador = colaboradores.find(
      (item) => item._id === colaboradorSelecionado,
    );

    const turno = turnos.find((item) => item._id === turnoSelecionado);

    if (!colaborador || !turno) return;

    const listaAtual = escalas[dataSelecionada] || [];

    const jaAdicionado = listaAtual.some(
      (item) => item.colaboradorId === colaborador._id,
    );

    if (jaAdicionado) {
      message.warning("Esse colaborador já está na escala deste dia.");
      return;
    }

    setEscalas((prev) => ({
      ...prev,
      [dataSelecionada]: [
        ...(prev[dataSelecionada] || []),
        {
          colaboradorId: colaborador._id,
          nome: colaborador.nome,
          setor: colaborador.setor,
          turnoId: turno._id,
          turno: turno.nome,
          entrada: turno.entrada,
          saida: turno.saida,
        },
      ],
    }));

    setModalAberto(false);
    message.success("Colaborador adicionado à escala.");
  };

  const removerColaborador = (data, colaboradorId) => {
    setEscalas((prev) => ({
      ...prev,
      [data]: (prev[data] || []).filter(
        (item) => item.colaboradorId !== colaboradorId,
      ),
    }));

    message.success("Colaborador removido da escala.");
  };

  const mudarMes = (quantidade) => {
    setMesAtual((atual) => atual.add(quantidade, "month"));
  };

  const opcoesSetores = [
    { label: "Todos os setores", value: "todos" },
    ...setores.map((setor) => ({
      label: setor.nome,
      value: setor.nome,
    })),
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>
            Montar escala
          </Title>
          <Text type="secondary">
            Organize os colaboradores e turnos do mês.
          </Text>
        </Col>

        <Col>
          <Space>
            <Col>
              <Space>
                <DatePicker
                  picker="month"
                  value={mesAtual}
                  format="MMMM [de] YYYY"
                  onChange={(data) => data && setMesAtual(data)}
                  allowClear={false}
                />

                <Button onClick={() => setMesAtual(dayjs())}>Hoje</Button>

                <Button
                  type="primary"
                  icon={<PrinterOutlined />}
                  onClick={() => window.print()}
                >
                  Imprimir escala
                </Button>
              </Space>
            </Col>
          </Space>
        </Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Row justify="space-between" align="middle" gutter={[16, 12]}>
          <Col>
            <Space>
              <Button icon={<LeftOutlined />} onClick={() => mudarMes(-1)} />

              <Title
                level={4}
                style={{
                  margin: 0,
                  textTransform: "capitalize",
                  minWidth: 180,
                  textAlign: "center",
                }}
              >
                {mesAtual.format("MMMM [de] YYYY")}
              </Title>

              <Button icon={<RightOutlined />} onClick={() => mudarMes(1)} />
            </Space>
          </Col>

          <Col>
            <Select
              style={{ width: 220 }}
              value={setorSelecionado}
              options={opcoesSetores}
              onChange={setSetorSelecionado}
            />
          </Col>
        </Row>
      </Card>

      <Card styles={{ body: { padding: 8 } }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gap: 4,
          }}
        >
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((dia) => (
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
                    background: "var(--ant-color-fill-quaternary)",
                    borderRadius: 6,
                  }}
                />
              );
            }

            const chaveData = data.format("YYYY-MM-DD");

            const lista = (escalas[chaveData] || []).filter(
              (item) =>
                setorSelecionado === "todos" || item.setor === setorSelecionado,
            );

            const hoje = data.isSame(dayjs(), "day");

            return (
              <div className="pagina-montar-escala">
                <div
                  key={chaveData}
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
                      style={{ color: hoje ? "#1677ff" : undefined }}
                    >
                      {data.format("DD")}
                    </Text>

                    <Button
                      type="text"
                      size="small"
                      icon={<PlusOutlined />}
                      onClick={() => abrirModal(data)}
                    />
                  </div>

                  <div style={{ marginTop: 8 }}>
                    {lista.map((item) => (
                      <div
                        key={item.colaboradorId}
                        style={{
                          background: "var(--ant-color-fill-secondary)",
                          borderRadius: 5,
                          padding: "5px 6px",
                          marginBottom: 5,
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

                        <Text
                          type="secondary"
                          style={{
                            fontSize: 10,
                            display: "block",
                          }}
                        >
                          {item.turno} · {item.entrada}–{item.saida}
                        </Text>

                        <Button
                          type="text"
                          danger
                          size="small"
                          icon={<DeleteOutlined />}
                          onClick={() =>
                            removerColaborador(chaveData, item.colaboradorId)
                          }
                        />
                      </div>
                    ))}

                    {lista.length === 0 && (
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        Sem colaboradores
                      </Text>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Modal
        title={`Adicionar à escala - ${
          dataSelecionada ? dayjs(dataSelecionada).format("DD/MM/YYYY") : ""
        }`}
        open={modalAberto}
        onCancel={() => setModalAberto(false)}
        onOk={adicionarColaborador}
        okText="Adicionar"
        cancelText="Cancelar"
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <div>
            <Text strong>Colaborador</Text>
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Selecione o colaborador"
              style={{ width: "100%", marginTop: 6 }}
              value={colaboradorSelecionado}
              onChange={setColaboradorSelecionado}
              options={colaboradoresFiltrados.map((item) => ({
                label: `${item.nome} - ${item.setor}`,
                value: item._id,
              }))}
            />
          </div>

          <div>
            <Text strong>Turno</Text>
            <Select
              placeholder="Selecione o turno"
              style={{ width: "100%", marginTop: 6 }}
              value={turnoSelecionado}
              onChange={setTurnoSelecionado}
              options={turnos.map((item) => ({
                label: `${item.nome} (${item.entrada} - ${item.saida})`,
                value: item._id,
              }))}
            />
          </div>
        </Space>
      </Modal>
    </div>
  );
}
<style>
  {`
    @media print {
      @page {
        size: A4 landscape;
        margin: 10mm;
      }

      body {
        background: white !important;
      }

      body * {
        visibility: hidden;
      }

      .pagina-montar-escala,
      .pagina-montar-escala * {
        visibility: visible;
      }

      .pagina-montar-escala {
        position: absolute;
        left: 0;
        top: 0;
        width: 100%;
        background: white !important;
        color: black !important;
      }

      .pagina-montar-escala button,
      .pagina-montar-escala .ant-picker,
      .pagina-montar-escala .ant-select,
      .pagina-montar-escala .anticon {
        display: none !important;
      }

      .pagina-montar-escala .ant-card {
        box-shadow: none !important;
        border: 1px solid #ddd !important;
      }

      .pagina-montar-escala .ant-typography {
        color: black !important;
      }

      .pagina-montar-escala .ant-tag {
        color: black !important;
      }

      .pagina-montar-escala {
        break-inside: avoid;
      }
    }
  `}
</style>;

export default Escala;
