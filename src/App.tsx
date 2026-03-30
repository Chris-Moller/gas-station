import { useAccount } from 'wagmi'
import { useAuth } from './hooks/useAuth'
import Header from './components/Header'
import Landing from './components/Landing'
import Dashboard from './components/Dashboard'

export default function App() {
  const { isConnected } = useAccount()
  const { isAuthenticated } = useAuth()

  return (
    <>
      <Header />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {isConnected && isAuthenticated ? <Dashboard /> : <Landing />}
      </main>
    </>
  )
}
