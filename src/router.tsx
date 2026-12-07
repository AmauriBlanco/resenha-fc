import { createHashRouter } from 'react-router'
import { Layout } from './components/Layout'
import { AdvancePage } from './pages/AdvancePage'
import { AwardsPage } from './pages/AwardsPage'
import { ChampionshipPage } from './pages/ChampionshipPage'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Manage } from './pages/Manage'
import { MatchEditorRoute } from './pages/MatchEditor'
import { NewChampionship } from './pages/NewChampionship'
import { NotFound } from './pages/NotFound'
import { ScorersPage } from './pages/ScorersPage'

// HashRouter (#/rota): funciona no GitHub Pages sem truques de 404 ao recarregar a página.
export const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'login', element: <Login /> },
      { path: 'novo', element: <NewChampionship /> },
      { path: 'c/:id', element: <ChampionshipPage /> },
      { path: 'c/:id/jogo/:matchId', element: <MatchEditorRoute /> },
      { path: 'c/:id/avancar', element: <AdvancePage /> },
      { path: 'c/:id/premiacao', element: <AwardsPage /> },
      { path: 'artilharia', element: <ScorersPage /> },
      { path: 'historico', element: <History /> },
      { path: 'gerenciar', element: <Manage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

