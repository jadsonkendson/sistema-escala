
import { useState } from 'react';

import MainLayout from './layouts/MainLayout';
import Colaboradores from './pages/Colaboradores';
import Configuracoes from './pages/Configuracoes';
import Escala from './pages/Escala';

function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('colaboradores');

  const renderizarPagina = () => {
    switch (paginaAtiva) {

      case 'colaboradores':
        return <Colaboradores />;

      case 'escala':
        return <Escala />;

      case 'configuracoes':
        return <Configuracoes />;

      default:
        return <Colaboradores />;
    }
  };

  return (
    <MainLayout
      paginaAtiva={paginaAtiva}
      onNavegar={setPaginaAtiva}
    >
      {renderizarPagina()}
    </MainLayout>
  );
}

export default App;
