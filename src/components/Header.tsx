import { ConnectKitButton } from 'connectkit'
import { useAuth } from '../hooks/useAuth'
import styles from './Header.module.css'

export default function Header() {
  const { isAuthenticated, signOut } = useAuth()

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <span className={styles.icon}>&#9981;</span>
        <span className={styles.title}>GAS STATION</span>
      </div>
      <div className={styles.actions}>
        {isAuthenticated && (
          <button className={styles.signOut} onClick={signOut}>
            Sign Out
          </button>
        )}
        <ConnectKitButton />
      </div>
    </header>
  )
}
