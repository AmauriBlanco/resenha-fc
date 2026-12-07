import { createHashRouter } from 'react-router'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { History } from './pages/History'
import { Login } from './pages/Login'
import { Manage } from './pages/Manage'
import { NotFound } from './pages/NotFound'
import { Placeholder } from './pages/Placeholder'

// HashRouter (#/rota): funciona no GitHub Pages sem truques de 404 ao recarregar a página.
export const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'login', element: <Login /> },
      { path: 'novo', element: <Placeholder title="Novo campeonato" stage={3} /> },
      { path: 'campeonato/:id', element: <Placeholder title="Campeonato" stage={3} /> },
      { path: 'historico', element: <History /> },
      { path: 'gerenciar', element: <Manage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
