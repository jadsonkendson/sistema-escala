import { useState } from "react";
import { Layout, Menu, Typography } from "antd";
import {
  TeamOutlined,
  SettingOutlined,
  CalendarOutlined,
} from "@ant-design/icons";

const { Sider, Header, Content } = Layout;
const { Title } = Typography;

function MainLayout({ children, paginaAtiva, onNavegar }) {
  const [recolhido, setRecolhido] = useState(false);

  const itensMenu = [
    {
      key: "colaboradores",
      icon: <TeamOutlined />,
      label: "Colaboradores",
    },
    {
      key: "escala",
      icon: <CalendarOutlined />,
      label: "Escala",
    },

    {
      key: "configuracoes",
      icon: <SettingOutlined />,
      label: "Configurações",
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        collapsible
        collapsed={recolhido}
        onCollapse={setRecolhido}
        theme="dark"
        width={240}
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          height: "100vh",
          overflow: "auto",
        }}
      >
        <div
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontSize: 18,
            fontWeight: 600,
          }}
        >
          {recolhido ? "SE" : "Sistema de Escalas"}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[paginaAtiva]}
          items={itensMenu}
          onClick={({ key }) => onNavegar(key)}
        />
      </Sider>

      <Layout
        style={{
          marginLeft: recolhido ? 80 : 240,
          transition: "all 0.2s",
        }}
      >
        {/* <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            position: 'sticky',
            top: 0,
            zIndex: 10
          }}
        >
          <Title level={5} style={{ margin: 0 }}>
            Sistema de Escalas
          </Title>
        </Header> */}

        <Content style={{ margin: 24 }}>{children}</Content>
      </Layout>
    </Layout>
  );
}

export default MainLayout;
