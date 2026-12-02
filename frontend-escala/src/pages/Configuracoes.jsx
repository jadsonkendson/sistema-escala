
import { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Form,
  Input,
  Popconfirm,
  Space,
  Table,
  Typography,
  Tabs,
  message,
  TimePicker
} from 'antd';

import {
  PlusOutlined,
  DeleteOutlined,
  ReloadOutlined,
  EditOutlined
} from '@ant-design/icons';
import { Modal } from 'antd';

import dayjs from 'dayjs';
import api from '../services/api';

const { Title, Text } = Typography;

function Configuracoes() {
  const [formEscala] = Form.useForm();
  const [formSetor] = Form.useForm();
  const [formTurno] = Form.useForm();

  const [formEdicaoTurno] = Form.useForm();

const [modalTurnoAberto, setModalTurnoAberto] = useState(false);
const [turnoEditando, setTurnoEditando] = useState(null);
const [atualizandoTurno, setAtualizandoTurno] = useState(false);

  const [escalas, setEscalas] = useState([]);
  const [setores, setSetores] = useState([]);
  const [turnos, setTurnos] = useState([]);

  const [carregandoEscalas, setCarregandoEscalas] = useState(false);
  const [carregandoSetores, setCarregandoSetores] = useState(false);
  const [carregandoTurnos, setCarregandoTurnos] = useState(false);

  const [salvandoEscala, setSalvandoEscala] = useState(false);
  const [salvandoSetor, setSalvandoSetor] = useState(false);
  const [salvandoTurno, setSalvandoTurno] = useState(false);

  const buscarEscalas = async () => {
    try {
      setCarregandoEscalas(true);
      const response = await api.get('/tipos-escalas');
      setEscalas(response.data);
    } catch (error) {
      message.error('Erro ao carregar tipos de escala.');
    } finally {
      setCarregandoEscalas(false);
    }
  };

  const buscarSetores = async () => {
    try {
      setCarregandoSetores(true);
      const response = await api.get('/setores');
      setSetores(response.data);
    } catch (error) {
      message.error('Erro ao carregar setores.');
    } finally {
      setCarregandoSetores(false);
    }
  };

  const buscarTurnos = async () => {
    try {
      setCarregandoTurnos(true);
      const response = await api.get('/turnos');
      setTurnos(response.data);
    } catch (error) {
      message.error('Erro ao carregar turnos.');
    } finally {
      setCarregandoTurnos(false);
    }
  };

  useEffect(() => {
    buscarEscalas();
    buscarSetores();
    buscarTurnos();
  }, []);

  const cadastrarEscala = async (valores) => {
    try {
      setSalvandoEscala(true);

      await api.post('/tipos-escalas', {
        tipo: valores.tipo.trim()
      });

      message.success('Tipo de escala cadastrado!');
      formEscala.resetFields();
      buscarEscalas();
    } catch (error) {
      message.error(error.response?.data?.message || 'Erro ao cadastrar tipo de escala.');
    } finally {
      setSalvandoEscala(false);
    }
  };

  const excluirEscala = async (id) => {
    try {
      await api.delete(`/tipos-escalas/${id}`);
      message.success('Tipo de escala excluído!');
      buscarEscalas();
    } catch (error) {
      message.error(error.response?.data?.message || 'Erro ao excluir tipo de escala.');
    }
  };

  const cadastrarSetor = async (valores) => {
    try {
      setSalvandoSetor(true);

      await api.post('/setores', {
        nome: valores.nome.trim()
      });

      message.success('Setor cadastrado!');
      formSetor.resetFields();
      buscarSetores();
    } catch (error) {
      message.error(error.response?.data?.message || 'Erro ao cadastrar setor.');
    } finally {
      setSalvandoSetor(false);
    }
  };

  const excluirSetor = async (id) => {
    try {
      await api.delete(`/setores/${id}`);
      message.success('Setor excluído!');
      buscarSetores();
    } catch (error) {
      message.error(error.response?.data?.message || 'Erro ao excluir setor.');
    }
  };

  const cadastrarTurno = async (valores) => {
    try {
      setSalvandoTurno(true);

      await api.post('/turnos', {
        nome: valores.nome.trim(),
        entrada: valores.entrada.format('HH:mm'),
        inicioIntervalo: valores.intervalo[0].format('HH:mm'),
        fimIntervalo: valores.intervalo[1].format('HH:mm'),
        saida: valores.saida.format('HH:mm')
      });

      message.success('Turno cadastrado com sucesso!');
      formTurno.resetFields();
      buscarTurnos();
    } catch (error) {
      message.error(error.response?.data?.message || 'Erro ao cadastrar turno.');
    } finally {
      setSalvandoTurno(false);
    }
  };

  const excluirTurno = async (id) => {
    try {
      await api.delete(`/turnos/${id}`);
      message.success('Turno excluído!');
      buscarTurnos();
    } catch (error) {
      message.error(error.response?.data?.message || 'Erro ao excluir turno.');
    }
  };

  const calcularCarga = (turno) => {
    const minutos = (horario) => {
      const [hora, minuto] = horario.split(':').map(Number);
      return hora * 60 + minuto;
    };

    const trabalhado =
      minutos(turno.saida) -
      minutos(turno.entrada) -
      (minutos(turno.fimIntervalo) - minutos(turno.inicioIntervalo));

    const horas = Math.floor(trabalhado / 60);
    const restante = trabalhado % 60;

    return `${horas}h${String(restante).padStart(2, '0')}`;
  };

  const formatarHorario = (horario) => horario || '-';

  const colunasEscalas = [
    {
      title: 'Tipo de escala',
      dataIndex: 'tipo',
      key: 'tipo'
    },
    {
      title: 'Ações',
      key: 'acoes',
      align: 'right',
      render: (_, registro) => (
        <Popconfirm
          title="Excluir tipo de escala?"
          onConfirm={() => excluirEscala(registro._id)}
          okText="Sim, excluir"
          cancelText="Cancelar"
        >
          <Button danger type="text" icon={<DeleteOutlined />}>
            Excluir
          </Button>
        </Popconfirm>
      )
    }
  ];

  const colunasSetores = [
    {
      title: 'Nome do setor',
      dataIndex: 'nome',
      key: 'nome'
    },
    {
      title: 'Ações',
      key: 'acoes',
      align: 'right',
      render: (_, registro) => (
        <Popconfirm
          title="Excluir setor?"
          onConfirm={() => excluirSetor(registro._id)}
          okText="Sim, excluir"
          cancelText="Cancelar"
        >
          <Button danger type="text" icon={<DeleteOutlined />}>
            Excluir
          </Button>
        </Popconfirm>
      )
    }
  ];

  const editarTurno = (turno) => {
  setTurnoEditando(turno);

  formEdicaoTurno.setFieldsValue({
    nome: turno.nome,
    entrada: dayjs(turno.entrada, 'HH:mm'),
    intervalo: [
      dayjs(turno.inicioIntervalo, 'HH:mm'),
      dayjs(turno.fimIntervalo, 'HH:mm')
    ],
    saida: dayjs(turno.saida, 'HH:mm')
  });

  setModalTurnoAberto(true);
};

const atualizarTurno = async (valores) => {
  try {
    setAtualizandoTurno(true);

    await api.put(`/turnos/${turnoEditando._id}`, {
      nome: valores.nome.trim(),
      entrada: valores.entrada.format('HH:mm'),
      inicioIntervalo: valores.intervalo[0].format('HH:mm'),
      fimIntervalo: valores.intervalo[1].format('HH:mm'),
      saida: valores.saida.format('HH:mm')
    });

    message.success('Turno atualizado com sucesso!');

    setModalTurnoAberto(false);
    setTurnoEditando(null);
    formEdicaoTurno.resetFields();

    buscarTurnos();
  } catch (error) {
    message.error(
      error.response?.data?.message || 'Erro ao atualizar turno.'
    );
  } finally {
    setAtualizandoTurno(false);
  }
};

const cancelarEdicaoTurno = () => {
  setModalTurnoAberto(false);
  setTurnoEditando(null);
  formEdicaoTurno.resetFields();
};
  const colunasTurnos = [
    {
      title: 'Turno',
      dataIndex: 'nome',
      key: 'nome'
    },
    {
      title: 'Entrada',
      dataIndex: 'entrada',
      key: 'entrada'
    },
    {
      title: 'Intervalo',
      key: 'intervalo',
      render: (_, turno) =>
        `${turno.inicioIntervalo} às ${turno.fimIntervalo}`
    },
    {
      title: 'Saída',
      dataIndex: 'saida',
      key: 'saida'
    },
    {
      title: 'Carga diária',
      key: 'carga',
      render: (_, turno) => calcularCarga(turno)
    },
    {
  title: 'Ações',
  key: 'acoes',
  align: 'right',
  render: (_, registro) => (
    <Space>
      <Button
        type="text"
        icon={<EditOutlined />}
        onClick={() => editarTurno(registro)}
      >
        Editar
      </Button>

      <Popconfirm
        title="Excluir turno?"
        description="Essa ação não poderá ser desfeita."
        onConfirm={() => excluirTurno(registro._id)}
        okText="Sim, excluir"
        cancelText="Cancelar"
      >
        <Button danger type="text" icon={<DeleteOutlined />}>
          Excluir
        </Button>
      </Popconfirm>
    </Space>
  )
}
  ];

  const abaEscalas = (
    <>
      <Card title="Cadastrar novo tipo de escala" style={{ marginBottom: 24 }}>
        <Form form={formEscala} layout="vertical" onFinish={cadastrarEscala}>
          <Space align="start" wrap>
            <Form.Item
              label="Tipo de escala"
              name="tipo"
              style={{ width: 280, marginBottom: 0 }}
              rules={[{ required: true, message: 'Informe o tipo de escala.' }]}
            >
              <Input placeholder="Ex.: 5x2, 6x1, 12x36" maxLength={20} />
            </Form.Item>

            <Form.Item style={{ marginTop: 30 }}>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={salvandoEscala}>
                Cadastrar
              </Button>
            </Form.Item>
          </Space>
        </Form>
      </Card>

      <Card title="Tipos de escala cadastrados">
        <Table rowKey="_id" columns={colunasEscalas} dataSource={escalas} loading={carregandoEscalas} pagination={{ pageSize: 10 }} locale={{ emptyText: 'Nenhum tipo de escala cadastrado.' }} />
      </Card>
    </>
  );

  const abaSetores = (
    <>
      <Card title="Cadastrar novo setor" style={{ marginBottom: 24 }}>
        <Form form={formSetor} layout="vertical" onFinish={cadastrarSetor}>
          <Space align="start" wrap>
            <Form.Item
              label="Nome do setor"
              name="nome"
              style={{ width: 280, marginBottom: 0 }}
              rules={[{ required: true, message: 'Informe o nome do setor.' }]}
            >
              <Input placeholder="Ex.: Vendedores" maxLength={100} />
            </Form.Item>

            <Form.Item style={{ marginTop: 30 }}>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={salvandoSetor}>
                Cadastrar
              </Button>
            </Form.Item>
          </Space>
        </Form>
      </Card>

      <Card title="Setores cadastrados">
        <Table rowKey="_id" columns={colunasSetores} dataSource={setores} loading={carregandoSetores} pagination={{ pageSize: 10 }} locale={{ emptyText: 'Nenhum setor cadastrado.' }} />
      </Card>
    </>
  );

  const abaTurnos = (
    <>
      <Card title="Cadastrar novo turno" style={{ marginBottom: 24 }}>
        <Form form={formTurno} layout="vertical" onFinish={cadastrarTurno}>
          <Form.Item
            label="Nome do turno"
            name="nome"
            rules={[{ required: true, message: 'Informe o nome do turno.' }]}
            style={{ maxWidth: 400 }}
          >
            <Input placeholder="Ex.: Primeiro turno" maxLength={60} />
          </Form.Item>

          <Space align="start" wrap>
            <Form.Item
              label="Entrada"
              name="entrada"
              rules={[{ required: true, message: 'Informe a entrada.' }]}
            >
              <TimePicker format="HH:mm" minuteStep={5} placeholder="Entrada" />
            </Form.Item>

            <Form.Item
              label="Intervalo"
              name="intervalo"
              rules={[{ required: true, message: 'Informe o intervalo.' }]}
            >
              <TimePicker.RangePicker format="HH:mm" minuteStep={5} />
            </Form.Item>

            <Form.Item
              label="Saída"
              name="saida"
              rules={[{ required: true, message: 'Informe a saída.' }]}
            >
              <TimePicker format="HH:mm" minuteStep={5} placeholder="Saída" />
            </Form.Item>
          </Space>

          <div>
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={salvandoTurno}>
              Cadastrar turno
            </Button>
          </div>
        </Form>
      </Card>

      <Card title="Turnos cadastrados">
        <Table
          rowKey="_id"
          columns={colunasTurnos}
          dataSource={turnos}
          loading={carregandoTurnos}
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: 'Nenhum turno cadastrado.' }}
        />
      </Card>
    </>
  );

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Configurações</Title>
          <Text type="secondary">
            Gerencie setores, tipos de escala e turnos.
          </Text>
        </div>

        <Button
          icon={<ReloadOutlined />}
          onClick={() => {
            buscarEscalas();
            buscarSetores();
            buscarTurnos();
          }}
        >
          Atualizar
        </Button>
      </div>

      <Tabs
        defaultActiveKey="escalas"
        items={[
          {
            key: 'escalas',
            label: 'Tipos de escala',
            children: abaEscalas
          },
          {
            key: 'setores',
            label: 'Setores',
            children: abaSetores
          },
          {
            key: 'turnos',
            label: 'Turnos',
            children: abaTurnos
          }
        ]}
      />
      <Modal
  title="Editar turno"
  open={modalTurnoAberto}
  onCancel={cancelarEdicaoTurno}
  footer={null}
  destroyOnHidden
>
  <Form
    form={formEdicaoTurno}
    layout="vertical"
    onFinish={atualizarTurno}
  >
    <Form.Item
      label="Nome do turno"
      name="nome"
      rules={[
        { required: true, message: 'Informe o nome do turno.' }
      ]}
    >
      <Input maxLength={60} />
    </Form.Item>

    <Form.Item
      label="Entrada"
      name="entrada"
      rules={[
        { required: true, message: 'Informe a entrada.' }
      ]}
    >
      <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} />
    </Form.Item>

    <Form.Item
      label="Intervalo"
      name="intervalo"
      rules={[
        { required: true, message: 'Informe o intervalo.' }
      ]}
    >
      <TimePicker.RangePicker
        format="HH:mm"
        minuteStep={5}
        style={{ width: '100%' }}
      />
    </Form.Item>

    <Form.Item
      label="Saída"
      name="saida"
      rules={[
        { required: true, message: 'Informe a saída.' }
      ]}
    >
      <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} />
    </Form.Item>

    <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Button onClick={cancelarEdicaoTurno}>
        Cancelar
      </Button>

      <Button
        type="primary"
        htmlType="submit"
        loading={atualizandoTurno}
      >
        Salvar alterações
      </Button>
    </Space>
  </Form>
</Modal>
    </div>
  );
}

export default Configuracoes;
