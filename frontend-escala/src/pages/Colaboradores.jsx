
import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Form,
  Input,
  Select,
  Space,
  Table,
  Popconfirm,
  message,
  Modal,
} from "antd";

import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from "@ant-design/icons";

import api from "../services/api";

function Colaboradores() {
  const [form] = Form.useForm();
  const [formEdicao] = Form.useForm();

  const [colaboradores, setColaboradores] = useState([]);
  const [setores, setSetores] = useState([]);
  const [escalas, setEscalas] = useState([]);
  const [editando, setEditando] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [loading, setLoading] = useState(false);

  const carregarColaboradores = async () => {
    try {
      setLoading(true);
      const response = await api.get("/colaboradores");
      setColaboradores(response.data);
    } catch (error) {
      message.error("Erro ao carregar colaboradores.");
    } finally {
      setLoading(false);
    }
  };

  const carregarEscalas = async () => {
    try {
      const response = await api.get("/tipos-escalas");
      setEscalas(response.data);
    } catch (error) {
      message.error("Erro ao carregar tipos de escala.");
    }
  };

  const carregarSetores = async () => {
    try {
      const response = await api.get("/setores");

      setSetores(
        response.data.map((setor) => ({
          label: setor.nome,
          value: setor.nome,
        }))
      );
    } catch (error) {
      message.error("Erro ao carregar setores.");
    }
  };

  useEffect(() => {
    carregarColaboradores();
    carregarEscalas();
    carregarSetores();
  }, []);

  const salvar = async (values) => {
    try {
      await api.post("/colaboradores", values);

      message.success("Colaborador cadastrado!");
      form.resetFields();
      carregarColaboradores();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Erro ao cadastrar colaborador."
      );
    }
  };

 const editar = (colaborador) => {
  setEditando(colaborador);

  formEdicao.setFieldsValue({
    nome: colaborador.nome,
    setor: colaborador.setor,
    tipoEscala: colaborador.tipoEscala?._id,
  });

  setModalAberto(true);
};

  const atualizar = async (values) => {
    try {
      await api.put(`/colaboradores/${editando._id}`, values);

      message.success("Colaborador atualizado!");

      setModalAberto(false);
      setEditando(null);
      formEdicao.resetFields();

      carregarColaboradores();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Erro ao atualizar colaborador."
      );
    }
  };

  const cancelarEdicao = () => {
    setModalAberto(false);
    setEditando(null);
    formEdicao.resetFields();
  };

  const excluir = async (id) => {
    try {
      await api.delete(`/colaboradores/${id}`);
      message.success("Colaborador excluído!");
      carregarColaboradores();
    } catch (error) {
      message.error("Erro ao excluir colaborador.");
    }
  };

  const columns = [
    {
      title: "Nome",
      dataIndex: "nome",
      key: "nome",
    },
    {
      title: "Setor",
      dataIndex: "setor",
      key: "setor",
    },
    {
      title: "Escala",
      key: "tipoEscala",
      render: (_, colaborador) =>
        colaborador.tipoEscala?.tipo || "-",
    },
    {
      title: "Ações",
      key: "acoes",
      render: (_, colaborador) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => editar(colaborador)}
          >
            Editar
          </Button>

          <Popconfirm
            title="Excluir colaborador?"
            description="Essa ação não poderá ser desfeita."
            onConfirm={() => excluir(colaborador._id)}
            okText="Sim"
            cancelText="Não"
          >
            <Button danger icon={<DeleteOutlined />}>
              Excluir
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const opcoesEscalas = escalas.map((escala) => ({
    label: escala.tipo,
    value: escala._id,
  }));

  return (
    <div style={{ padding: 24 }}>
      <h2>Colaboradores</h2>

      <Card title="Novo colaborador" style={{ marginBottom: 24 }}>
        <Form form={form} layout="vertical" onFinish={salvar}>
          <Form.Item
            label="Nome do colaborador"
            name="nome"
            rules={[
              {
                required: true,
                message: "Informe o nome do colaborador.",
              },
            ]}
          >
            <Input
              placeholder="Digite o nome do colaborador"
              maxLength={100}
            />
          </Form.Item>

          <Form.Item
            label="Setor"
            name="setor"
            rules={[
              {
                required: true,
                message: "Selecione um setor.",
              },
            ]}
          >
            <Select placeholder="Selecione o setor" options={setores} />
          </Form.Item>

          <Form.Item
            label="Escala"
            name="tipoEscala"
            rules={[
              {
                required: true,
                message: "Selecione uma escala.",
              },
            ]}
          >
            <Select
              placeholder="Selecione a escala"
              options={opcoesEscalas}
            />
          </Form.Item>

          <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
            Cadastrar
          </Button>
        </Form>
      </Card>

      <Card title="Colaboradores cadastrados">
        <Table
          rowKey="_id"
          columns={columns}
          dataSource={colaboradores}
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
          }}
          locale={{
            emptyText: "Nenhum colaborador cadastrado.",
          }}
        />
      </Card>

      <Modal
        title="Editar colaborador"
        open={modalAberto}
        onCancel={cancelarEdicao}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={formEdicao}
          layout="vertical"
          onFinish={atualizar}
        >
          <Form.Item
            label="Nome do colaborador"
            name="nome"
            rules={[
              {
                required: true,
                message: "Informe o nome do colaborador.",
              },
            ]}
          >
            <Input maxLength={100} />
          </Form.Item>

          <Form.Item
            label="Setor"
            name="setor"
            rules={[
              {
                required: true,
                message: "Selecione um setor.",
              },
            ]}
          >
            <Select options={setores} />
          </Form.Item>

          <Form.Item
            label="Escala"
            name="tipoEscala"
            rules={[
              {
                required: true,
                message: "Selecione uma escala.",
              },
            ]}
          >
            <Select options={opcoesEscalas} />
          </Form.Item>

          <Space style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button onClick={cancelarEdicao}>
              Cancelar
            </Button>

            <Button type="primary" htmlType="submit">
              Salvar alterações
            </Button>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}

export default Colaboradores;
