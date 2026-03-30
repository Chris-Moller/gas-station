import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import { useAccount, useSignMessage, useDisconnect } from 'wagmi'
import { SiweMessage } from 'siwe'

interface AuthState {
  isAuthenticated: boolean
  isLoading: boolean
  address: string | undefined
  signIn: () => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthState | null>(null)

const STORAGE_KEY = 'gas-station-siwe-session'

function generateNonce(): string {
  const array = new Uint8Array(16)
  crypto.getRandomValues(array)
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { address, isConnected, chainId } = useAccount()
  const { signMessageAsync } = useSignMessage()
  const { disconnect } = useDisconnect()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // Restore session on mount
  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY)
    if (saved && address) {
      try {
        const session = JSON.parse(saved)
        if (session.address?.toLowerCase() === address.toLowerCase()) {
          setIsAuthenticated(true)
        } else {
          sessionStorage.removeItem(STORAGE_KEY)
        }
      } catch {
        sessionStorage.removeItem(STORAGE_KEY)
      }
    }
  }, [address])

  // Clear auth when wallet disconnects
  useEffect(() => {
    if (!isConnected) {
      setIsAuthenticated(false)
      sessionStorage.removeItem(STORAGE_KEY)
    }
  }, [isConnected])

  const signIn = useCallback(async () => {
    if (!address || !chainId) return
    setIsLoading(true)
    try {
      const nonce = generateNonce()
      const message = new SiweMessage({
        domain: window.location.host,
        address,
        statement: 'Sign in to Gas Station',
        uri: window.location.origin,
        version: '1',
        chainId,
        nonce,
      })

      const messageStr = message.prepareMessage()
      const signature = await signMessageAsync({ message: messageStr })

      // Client-side verification (in production, verify on backend)
      const verified = await message.verify({ signature })
      if (verified.success) {
        setIsAuthenticated(true)
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ address, chainId, timestamp: Date.now() }),
        )
      }
    } catch (err) {
      console.error('SIWE sign-in failed:', err)
    } finally {
      setIsLoading(false)
    }
  }, [address, chainId, signMessageAsync])

  const signOut = useCallback(() => {
    setIsAuthenticated(false)
    sessionStorage.removeItem(STORAGE_KEY)
    disconnect()
  }, [disconnect])

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, address, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
