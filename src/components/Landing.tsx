import { useAccount } from 'wagmi'
import { ConnectKitButton } from 'connectkit'
import { useAuth } from '../hooks/useAuth'
import styles from './Landing.module.css'

export default function Landing() {
  const { isConnected } = useAccount()
  const { signIn, isLoading } = useAuth()

  return (
    <div className={styles.landing}>
      <div className={styles.grid} />
      <div className={styles.content}>
        <h1 className={styles.heading}>
          <span className={styles.dim}>Fuel your</span>
          <br />
          <span className="neon-text">transactions</span>
        </h1>
        <p className={styles.sub}>
          Connect your wallet, sign in with Ethereum, and manage your gas
          deposits in one place.
        </p>
        <div className={styles.cta}>
          {!isConnected ? (
            <ConnectKitButton.Custom>
              {({ show }) => (
                <button className={styles.btn} onClick={show}>
                  <span className={styles.btnDot} />
                  Connect Wallet
                </button>
              )}
            </ConnectKitButton.Custom>
          ) : (
            <button
              className={styles.btn}
              onClick={signIn}
              disabled={isLoading}
            >
              <span className={styles.btnDot} />
              {isLoading ? 'Signing…' : 'Sign-In with Ethereum'}
            </button>
          )}
        </div>
        <div className={styles.features}>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>&#128274;</span>
            <span>SIWE Auth</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>&#9889;</span>
            <span>Instant Deposits</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>&#128176;</span>
            <span>Easy Withdrawals</span>
          </div>
        </div>
      </div>
    </div>
  )
}
