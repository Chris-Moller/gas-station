import { useState } from 'react'
import { useAccount, useBalance, useSendTransaction, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther, formatEther } from 'viem'
import styles from './Dashboard.module.css'

type Tab = 'deposit' | 'withdraw'

// Demo vault address (in production, this would come from a contract)
const VAULT_ADDRESS = '0x000000000000000000000000000000000000dEaD' as const

export default function Dashboard() {
  const { address } = useAccount()
  const { data: balance, refetch: refetchBalance } = useBalance({ address })

  const [tab, setTab] = useState<Tab>('deposit')
  const [amount, setAmount] = useState('')

  const { sendTransaction, data: txHash, isPending, reset } = useSendTransaction()
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return

    if (tab === 'deposit') {
      sendTransaction({
        to: VAULT_ADDRESS,
        value: parseEther(amount),
      })
    } else {
      // Withdrawal in a real app would call a contract method
      // Here we simulate with a self-transfer for demo purposes
      sendTransaction({
        to: address!,
        value: parseEther('0'),
      })
    }
  }

  const handleReset = () => {
    reset()
    setAmount('')
    refetchBalance()
  }

  const shortAddr = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : ''

  return (
    <div className={styles.dashboard}>
      {/* ── Stats Row ── */}
      <div className={styles.stats}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>WALLET</span>
          <span className={styles.statAddr}>{shortAddr}</span>
        </div>
        <div className={`${styles.statCard} ${styles.statHighlight}`}>
          <span className={styles.statLabel}>BALANCE</span>
          <span className={styles.statValue}>
            {balance ? Number(formatEther(balance.value)).toFixed(4) : '0.0000'}
            <span className={styles.statUnit}> {balance?.symbol ?? 'ETH'}</span>
          </span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>NETWORK</span>
          <span className={styles.statValue} style={{ fontSize: '1rem' }}>
            {balance?.symbol === 'ETH' ? 'Ethereum' : 'Testnet'}
          </span>
        </div>
      </div>

      {/* ── Transaction Panel ── */}
      <div className={styles.panel}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${tab === 'deposit' ? styles.tabActive : ''}`}
            onClick={() => { setTab('deposit'); handleReset() }}
          >
            &#9889; Deposit
          </button>
          <button
            className={`${styles.tab} ${tab === 'withdraw' ? styles.tabActive : ''}`}
            onClick={() => { setTab('withdraw'); handleReset() }}
          >
            &#8599; Withdraw
          </button>
        </div>

        {isConfirmed ? (
          <div className={styles.success}>
            <div className={styles.successIcon}>&#10003;</div>
            <p className={styles.successText}>
              {tab === 'deposit' ? 'Deposit' : 'Withdrawal'} confirmed
            </p>
            <p className={styles.txHash}>
              tx: {txHash?.slice(0, 10)}...{txHash?.slice(-8)}
            </p>
            <button className={styles.btnSecondary} onClick={handleReset}>
              New Transaction
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.label}>
              Amount ({balance?.symbol ?? 'ETH'})
            </label>
            <div className={styles.inputRow}>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={styles.input}
                disabled={isPending || isConfirming}
              />
              <button
                type="button"
                className={styles.maxBtn}
                onClick={() => {
                  if (balance) setAmount(formatEther(balance.value))
                }}
              >
                MAX
              </button>
            </div>

            {tab === 'deposit' && (
              <p className={styles.hint}>
                Sends ETH to the vault contract
              </p>
            )}
            {tab === 'withdraw' && (
              <p className={styles.hint}>
                Requests withdrawal from your vault balance
              </p>
            )}

            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={isPending || isConfirming || !amount}
            >
              {isPending
                ? 'Confirm in wallet…'
                : isConfirming
                ? 'Confirming…'
                : tab === 'deposit'
                ? 'Deposit'
                : 'Withdraw'}
            </button>
          </form>
        )}
      </div>

      {/* ── Activity (placeholder) ── */}
      <div className={styles.activity}>
        <h3 className={styles.activityTitle}>RECENT ACTIVITY</h3>
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>&#9776;</span>
          <p>Transactions will appear here</p>
        </div>
      </div>
    </div>
  )
}
