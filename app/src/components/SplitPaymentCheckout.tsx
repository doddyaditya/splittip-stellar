import { Address } from "@stellar/stellar-sdk"
import {
	connectWallet,
	disconnectWallet,
	shortAddress,
	simulateAndSubmitSplitPayment,
	wallet,
} from "@stellar-scaffold/app-lib"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useWallet } from "../hooks/useWallet"
import {
	contractConfigError,
	splitPaymentConfig,
} from "../lib/splitPaymentConfig"
import styles from "./SplitPaymentCheckout.module.css"

const BPS_TOTAL = 10_000
const TOKEN_SCALE = 10_000_000n
const MAX_I128 = (1n << 127n) - 1n
const COLORS = [
	"#6ee7d2",
	"#68a7e8",
	"#bd91ef",
	"#f0b968",
	"#ef829b",
	"#9aa9b4",
]

interface RecipientRow {
	id: string
	label: string
	address: string
	bps: number
}

interface WalletOption {
	id: string
	name: string
	isAvailable: boolean
	url: string
}

let nextRowId = 0
const makeRow = (label = "", bps = 0, address = ""): RecipientRow => ({
	id: `split-${Date.now()}-${nextRowId++}`,
	label,
	address,
	bps,
})

const initialRows = () => [
	makeRow("Creator", 8_000),
	makeRow("Editor", 1_500),
	makeRow("Community", 500),
]

const parseTokenAmount = (value: string): bigint | undefined => {
	if (!/^\d+(?:\.\d{0,7})?$/.test(value)) return undefined
	const [whole = "0", fraction = ""] = value.split(".")
	const amount = BigInt(whole) * TOKEN_SCALE + BigInt(fraction.padEnd(7, "0"))
	if (amount <= 0n || amount > MAX_I128) return undefined
	return amount
}

const formatTokenAmount = (amount: bigint): string => {
	const whole = amount / TOKEN_SCALE
	const fraction = (amount % TOKEN_SCALE)
		.toString()
		.padStart(7, "0")
		.replace(/0+$/, "")
	return fraction ? `${whole}.${fraction}` : whole.toString()
}

const errorMessage = (error: unknown): string => {
	const message = error instanceof Error ? error.message : String(error)
	if (
		/host(?:error)?[^\n]*#?13|error\s*\(\s*host\s*,\s*#?13\s*\)|trust.?line/i.test(
			message,
		)
	) {
		return "The token transfer may have failed because a recipient is missing the asset trustline or is not authorized by the issuer. Check each recipient in Stellar Lab and try again."
	}
	if (/invalidamount|error\s*\(\s*contract\s*,\s*#?1\s*\)/i.test(message)) {
		return "Enter an amount greater than zero with up to 7 decimal places."
	}
	if (/emptyrecipients|error\s*\(\s*contract\s*,\s*#?2\s*\)/i.test(message)) {
		return "Add at least one recipient before splitting the payment."
	}
	if (/invalidsplits|error\s*\(\s*contract\s*,\s*#?3\s*\)/i.test(message)) {
		return "Every recipient needs a positive share and all shares must add up to 10,000 bps."
	}
	if (/reject|denied|cancel/i.test(message)) {
		return "Wallet signing was cancelled. No payment was sent."
	}
	if (
		/not installed|not available|not supported|does not support|missing.*(?:api|provider)|provider.*(?:api|support)/i.test(
			message,
		)
	) {
		return "This wallet does not expose a compatible Stellar signing API in this browser. Install or enable its Stellar integration, or connect with Varial."
	}
	if (/network|passphrase/i.test(message)) {
		return "Wallet network does not match Stellar Testnet. Switch the selected wallet to Testnet and reconnect."
	}
	return message
}

const copyText = async (value: string, label: string) => {
	if (!value) throw new Error(`${label} is not configured yet.`)
	await navigator.clipboard.writeText(value)
}

const SplitPaymentCheckout = () => {
	const { address, networkPassphrase } = useWallet()
	const [amount, setAmount] = useState("25")
	const [splits, setSplits] = useState<RecipientRow[]>(initialRows)
	const [isWorking, setIsWorking] = useState(false)
	const [phase, setPhase] = useState("")
	const [statusError, setStatusError] = useState("")
	const [walletError, setWalletError] = useState("")
	const [txHash, setTxHash] = useState("")
	const [copied, setCopied] = useState("")
	const [walletOptions, setWalletOptions] = useState<WalletOption[]>([])

	const amountInStroops = useMemo(() => parseTokenAmount(amount), [amount])
	const totalBps = useMemo(
		() => splits.reduce((total, split) => total + split.bps, 0),
		[splits],
	)
	const isValidSplits =
		splits.length > 0 &&
		splits.every((split) => Number.isInteger(split.bps) && split.bps > 0) &&
		totalBps === BPS_TOTAL
	const configError = contractConfigError()
	const isWalletOnTestnet =
		networkPassphrase === splitPaymentConfig.networkPassphrase
	const canSubmit =
		!isWorking &&
		!configError &&
		Boolean(address) &&
		isWalletOnTestnet &&
		Boolean(amountInStroops) &&
		isValidSplits &&
		splits.every((split) => isValidAddress(split.address))

	useEffect(() => {
		try {
			const query = new URLSearchParams(window.location.search)
			const sharedAmount = query.get("amount")
			const sharedSplits = query.get("splits")
			if (sharedAmount !== null) setAmount(sharedAmount)
			if (sharedSplits !== null) {
				const parsed: unknown = JSON.parse(sharedSplits)
				if (Array.isArray(parsed)) {
					const rows = parsed.flatMap((entry): RecipientRow[] => {
						if (
							typeof entry !== "object" ||
							entry === null ||
							!("recipient" in entry) ||
							!("bps" in entry) ||
							typeof entry.recipient !== "string" ||
							typeof entry.bps !== "number" ||
							!Number.isInteger(entry.bps)
						) {
							return []
						}
						return [makeRow("Shared recipient", entry.bps, entry.recipient)]
					})
					if (rows.length === parsed.length) setSplits(rows)
				}
			}
		} catch {
			setStatusError(
				"The shared preset link is malformed; the sample split is shown instead.",
			)
		}
	}, [])

	useEffect(() => {
		let cancelled = false
		void wallet
			.refreshSupportedWallets()
			.then((items) => {
				if (cancelled) return
				setWalletOptions(
					items
						.filter((item) => item.id === "varial")
						.map((item) => ({
							id: item.id,
							name: item.name,
							isAvailable: item.isAvailable,
							url: item.url,
						})),
				)
			})
			.catch((error: unknown) => {
				if (!cancelled) setWalletError(errorMessage(error))
			})
		return () => {
			cancelled = true
		}
	}, [])

	const updateSplit = (id: string, update: Partial<RecipientRow>) => {
		setSplits((current) =>
			current.map((split) =>
				split.id === id ? { ...split, ...update } : split,
			),
		)
	}

	const applyPreset = (preset: "team" | "equal") => {
		setSplits(
			preset === "team"
				? [
						makeRow("Creator", 8_000),
						makeRow("Editor", 1_500),
						makeRow("Community", 500),
					]
				: [makeRow("Creator", 5_000), makeRow("Partner", 5_000)],
		)
		setStatusError("")
	}

	const openWalletPicker = async () => {
		setWalletError("")
		try {
			await connectWallet()
		} catch (error) {
			setWalletError(errorMessage(error))
		}
	}

	const handleShare = async () => {
		try {
			const query = new URLSearchParams({
				amount,
				splits: JSON.stringify(
					splits.map(({ address: recipient, bps }) => ({ recipient, bps })),
				),
			})
			const link = `${window.location.origin}${window.location.pathname}?${query}`
			window.history.replaceState(null, "", link)
			await copyText(link, "Share link")
			setCopied("Share link copied")
			window.setTimeout(() => setCopied(""), 2200)
		} catch (error) {
			setStatusError(errorMessage(error))
		}
	}

	const handleCopy = async (value: string, label: string) => {
		try {
			await copyText(value, label)
			setCopied(`${label} copied`)
			window.setTimeout(() => setCopied(""), 2200)
		} catch (error) {
			setStatusError(errorMessage(error))
		}
	}

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		setStatusError("")
		setTxHash("")
		let submittedTxHash = ""

		if (!address) {
			setWalletError("Connect a Stellar wallet before sending.")
			return
		}
		if (!isWalletOnTestnet) {
			setWalletError(
				"Switch the selected wallet to Stellar Testnet, then reconnect.",
			)
			return
		}
		if (configError) {
			setStatusError(configError)
			return
		}
		if (!amountInStroops) {
			setStatusError("Enter a positive amount with up to 7 decimal places.")
			return
		}
		if (!isValidSplits) {
			setStatusError(
				"Set a positive bps value for every recipient; the total must equal 10,000.",
			)
			return
		}
		if (!splits.every((split) => isValidAddress(split.address))) {
			setStatusError(
				"Enter a valid Stellar G... or C... address for every recipient.",
			)
			return
		}

		setIsWorking(true)
		setPhase("Loading contract and simulating on Testnet…")
		try {
			const hash = await simulateAndSubmitSplitPayment({
				contractId: splitPaymentConfig.splitContractId,
				token: splitPaymentConfig.tokenContractId,
				rpcUrl: splitPaymentConfig.rpcUrl,
				networkPassphrase: splitPaymentConfig.networkPassphrase,
				from: address,
				amount: amountInStroops,
				splits: splits.map(({ address: recipient, bps }) => ({
					recipient,
					bps,
				})),
				onSimulated: () =>
					setPhase("Simulation passed · waiting for wallet signature…"),
				onSubmitted: (hash) => {
					submittedTxHash = hash
					setTxHash(hash)
					setPhase("Submitted · waiting for ledger confirmation…")
				},
			})
			setTxHash(hash)
			setPhase("Payment confirmed on Stellar Testnet.")
		} catch (error) {
			setPhase(
				submittedTxHash
					? "The transaction was submitted but confirmation could not be verified."
					: "",
			)
			setStatusError(errorMessage(error))
		} finally {
			setIsWorking(false)
		}
	}

	const previewShares = amountInStroops
		? getPreviewShares(amountInStroops, splits, totalBps)
		: splits.map(() => undefined)
	const bpsDifference = BPS_TOTAL - totalBps
	let remainingWidth = 100

	return (
		<section className={styles.card} aria-label="Split payment checkout">
			<div className={styles.cardTop}>
				<div>
					<div className={styles.sectionLabel}>
						PAYMENT BUILDER <span>01 / 01</span>
					</div>
					<h2>Configure your split</h2>
				</div>
				<div className={styles.tokenTag}>
					<span>●</span> SEP-41 TOKEN · 7 DECIMALS
				</div>
			</div>

			<div className={styles.splitPreview}>
				<div className={styles.previewHeading}>
					<div>
						<span className={styles.fieldLabel}>LIVE SPLIT</span>
						<strong>
							{formatBps(totalBps)} <small>/ 10,000 bps</small>
						</strong>
					</div>
					<span
						className={`${styles.balance} ${isValidSplits ? styles.balanceGood : styles.balanceWarning}`}
					>
						{isValidSplits
							? "✓ Balanced"
							: bpsDifference > 0
								? `${formatBps(bpsDifference)} bps remaining`
								: bpsDifference < 0
									? `${formatBps(Math.abs(bpsDifference))} bps over`
									: "Check each share"}
					</span>
				</div>
				<div
					className={styles.bar}
					role="img"
					aria-label={`${totalBps} basis points allocated`}
				>
					{splits.map((split, index) => {
						const width = Math.min(Math.max(split.bps / 100, 0), remainingWidth)
						remainingWidth -= width
						return (
							<span
								key={split.id}
								className={styles.barSegment}
								style={{
									width: `${width}%`,
									backgroundColor: COLORS[index % COLORS.length],
								}}
								title={`${split.label || `Recipient ${index + 1}`}: ${formatBps(split.bps)} bps`}
							/>
						)
					})}
					<span
						className={styles.barRemainder}
						style={{ width: `${remainingWidth}%` }}
					/>
				</div>
				<div className={styles.barLegend}>
					{splits.map((split, index) => (
						<span key={split.id}>
							<i style={{ backgroundColor: COLORS[index % COLORS.length] }} />
							{split.label || `Recipient ${index + 1}`}
						</span>
					))}
				</div>
			</div>

			<form
				className={styles.formGrid}
				onSubmit={(event) => void handleSubmit(event)}
			>
				<div className={styles.editor}>
					<div className={styles.amountRow}>
						<label className={styles.fieldLabel} htmlFor="split-amount">
							TOTAL PAYMENT
						</label>
						<div className={styles.amountInput}>
							<input
								id="split-amount"
								inputMode="decimal"
								value={amount}
								onChange={(event) => setAmount(event.target.value)}
								placeholder="0.00"
								aria-describedby="amount-hint"
							/>
							<span>
								{splitPaymentConfig.tokenSymbol} <small>Testnet</small>
							</span>
						</div>
						<div className={styles.inputHint} id="amount-hint">
							Up to 7 decimal places · amount is entered in token units
						</div>
					</div>

					<div className={styles.recipientsHeading}>
						<span className={styles.fieldLabel}>
							RECIPIENTS <small>({splits.length})</small>
						</span>
						<div className={styles.presets}>
							<button type="button" onClick={() => applyPreset("team")}>
								80 / 15 / 5 <i>Simulated</i>
							</button>
							<button type="button" onClick={() => applyPreset("equal")}>
								50 / 50 <i>Simulated</i>
							</button>
						</div>
					</div>

					<div className={styles.recipientList}>
						{splits.map((split, index) => (
							<div className={styles.recipientRow} key={split.id}>
								<span
									className={styles.index}
									style={{ color: COLORS[index % COLORS.length] }}
								>
									{String(index + 1).padStart(2, "0")}
								</span>
								<div className={styles.recipientInputs}>
									<div className={styles.identityInputs}>
										<input
											aria-label={`Recipient ${index + 1} label`}
											value={split.label}
											onChange={(event) =>
												updateSplit(split.id, { label: event.target.value })
											}
											placeholder="Name"
											maxLength={28}
										/>
										<input
											aria-label={`Recipient ${index + 1} Stellar address`}
											value={split.address}
											onChange={(event) =>
												updateSplit(split.id, {
													address: event.target.value.trim(),
												})
											}
											placeholder="G... or C... address"
											autoComplete="off"
										/>
									</div>
								</div>
								<label className={styles.bpsInput}>
									<input
										aria-label={`Recipient ${index + 1} share in basis points`}
										type="number"
										min="0"
										max="10000"
										step="1"
										value={split.bps}
										onChange={(event) =>
											updateSplit(split.id, {
												bps: Number(event.target.value) || 0,
											})
										}
									/>
									<span>bps</span>
								</label>
								<button
									className={styles.removeButton}
									type="button"
									onClick={() =>
										setSplits((current) =>
											current.filter((item) => item.id !== split.id),
										)
									}
									aria-label={`Remove recipient ${index + 1}`}
									title="Remove recipient"
								>
									×
								</button>
								<div className={styles.recipientEstimate}>
									<span>
										{isValidAddress(split.address)
											? shortAddress(split.address)
											: "Address needed"}
									</span>
									<strong>
										{previewShares[index] === undefined
											? "—"
											: `${formatTokenAmount(previewShares[index]!)} ${splitPaymentConfig.tokenSymbol}`}
									</strong>
								</div>
							</div>
						))}
						<button
							className={styles.addButton}
							type="button"
							onClick={() =>
								setSplits((current) => [...current, makeRow("", 0)])
							}
						>
							<span>＋</span> Add recipient
						</button>
					</div>

					<div className={styles.trustlineNotice}>
						<span className={styles.noticeIcon}>!</span>
						<p>
							<strong>Recipient check</strong> · For non-XLM assets, each
							account needs a trustline and issuer authorization. A missing
							trustline can fail with HostError #13. Preview values are
							calculated locally.
						</p>
					</div>
				</div>

				<aside className={styles.summary}>
					<div className={styles.summaryTitle}>
						<span className={styles.fieldLabel}>REVIEW & SEND</span>
						<span className={styles.previewBadge}>Preview only</span>
					</div>
					<div className={styles.summaryAmount}>
						<span>YOU SEND</span>
						<strong>
							{amount || "0"} <small>{splitPaymentConfig.tokenSymbol}</small>
						</strong>
						<small>
							Split into {splits.length} recipient
							{splits.length === 1 ? "" : "s"}
						</small>
					</div>

					<div className={styles.walletBox}>
						<div className={styles.walletBoxHeading}>
							<span className={styles.fieldLabel}>SIGNING WALLET</span>
							<span
								className={`${styles.walletNetwork} ${address && isWalletOnTestnet ? styles.statusOk : styles.statusWarn}`}
							>
								<i />
								{address
									? !networkPassphrase
										? "NETWORK UNVERIFIED"
										: isWalletOnTestnet
											? "TESTNET"
											: "NETWORK MISMATCH"
									: "NOT CONNECTED"}
							</span>
						</div>
						{address ? (
							<>
								<div className={styles.addressLine}>
									<span className={styles.walletDot} />
									{shortAddress(address)}
								</div>
								<div className={styles.walletActions}>
									<button type="button" onClick={() => void openWalletPicker()}>
										Switch wallet / account
									</button>
									<button
										type="button"
										onClick={() =>
											void disconnectWallet().catch((error: unknown) =>
												setWalletError(errorMessage(error)),
											)
										}
									>
										Disconnect
									</button>
								</div>
							</>
						) : (
							<>
								<p>Connect with the Varial Stellar wallet extension.</p>
								<button
									className={styles.connectButton}
									type="button"
									onClick={() => void openWalletPicker()}
								>
									Connect wallet <span>↗</span>
								</button>
							</>
						)}
						{walletOptions.length > 0 && (
							<div className={styles.walletAvailability}>
								{walletOptions.map((option) => (
									<span
										key={option.id}
										className={
											option.isAvailable ? styles.available : styles.unavailable
										}
										title={
											option.isAvailable
												? "Wallet extension detected"
												: `Install ${option.name} to connect`
										}
									>
										<i />
										{option.name}
										{!option.isAvailable && option.url && (
											<a href={option.url} target="_blank" rel="noreferrer">
												Install ↗
											</a>
										)}
									</span>
								))}
							</div>
						)}
					</div>

					{(walletError ||
						(!address &&
							walletOptions.length > 0 &&
							walletOptions.every((option) => !option.isAvailable))) && (
						<div className={styles.inlineError} role="status">
							{walletError ||
								"Varial was not detected. Install or enable the Varial extension to continue."}
						</div>
					)}

					<button
						className={styles.submitButton}
						type="submit"
						disabled={!canSubmit}
					>
						{isWorking ? "Processing…" : "Review & split payment"}
						{!isWorking && <span>↗</span>}
					</button>
					<div className={styles.simulationNote}>
						<span>◆</span> Simulation runs before wallet signature
					</div>
					{configError && <p className={styles.configNotice}>{configError}</p>}
					{!isTestnetAddress(address, isWalletOnTestnet) && address && (
						<p className={styles.configNotice}>
							Switch the connected wallet to Stellar Testnet.
						</p>
					)}

					{phase && (
						<div
							className={txHash ? styles.successStatus : styles.pendingStatus}
							role="status"
						>
							<strong>{phase}</strong>
							{txHash && (
								<>
									<code>{txHash}</code>
									<a
										href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
										target="_blank"
										rel="noreferrer"
									>
										View on Stellar Expert ↗
									</a>
								</>
							)}
						</div>
					)}
					{statusError && (
						<div className={styles.inlineError} role="alert">
							{statusError}
						</div>
					)}
				</aside>
			</form>

			<div className={styles.shareRow}>
				<button type="button" onClick={() => void handleShare()}>
					↗ Copy shareable preset link
				</button>
				<span>Share the exact amount and recipient weights</span>
				{copied && (
					<span className={styles.copied} role="status">
						{copied}
					</span>
				)}
			</div>

			<div className={styles.inspector}>
				<div className={styles.inspectorTitle}>
					<span>CONTRACT INSPECTOR</span>
					<i>TESTNET</i>
				</div>
				<InspectorRow
					label="SPLIT PAYMENT"
					value={splitPaymentConfig.splitContractId}
					onCopy={() =>
						void handleCopy(
							splitPaymentConfig.splitContractId,
							"SplitPayment contract ID",
						)
					}
				/>
				<InspectorRow
					label={`TOKEN · ${splitPaymentConfig.tokenSymbol}`}
					value={splitPaymentConfig.tokenContractId}
					onCopy={() =>
						void handleCopy(
							splitPaymentConfig.tokenContractId,
							"Token contract ID",
						)
					}
				/>
			</div>
			<div className={styles.cardFoot}>
				<span>NON-CUSTODIAL · YOUR WALLET SIGNS EVERY PAYMENT</span>
				<a
					href="https://stellar.expert/explorer/testnet"
					target="_blank"
					rel="noreferrer"
				>
					STELLAR EXPERT ↗
				</a>
			</div>
		</section>
	)
}

const InspectorRow = ({
	label,
	value,
	onCopy,
}: {
	label: string
	value: string
	onCopy: () => void
}) => (
	<div className={styles.inspectorRow}>
		<span>{label}</span>
		<code>{value || "Not configured"}</code>
		<button
			type="button"
			disabled={!value}
			onClick={onCopy}
			aria-label={`Copy ${label}`}
		>
			Copy
		</button>
	</div>
)

const getPreviewShares = (
	amount: bigint,
	splits: RecipientRow[],
	totalBps: number,
): Array<bigint | undefined> => {
	if (totalBps === BPS_TOTAL && splits.length > 0) {
		let distributed = 0n
		return splits.map((split, index) => {
			if (index === splits.length - 1) return amount - distributed
			const share = (amount * BigInt(split.bps)) / BigInt(BPS_TOTAL)
			distributed += share
			return share
		})
	}
	return splits.map((split) =>
		split.bps > 0
			? (amount * BigInt(split.bps)) / BigInt(BPS_TOTAL)
			: undefined,
	)
}

const isValidAddress = (value: string): boolean => {
	if (!value) return false
	try {
		Address.fromString(value)
		return true
	} catch {
		return false
	}
}

const isTestnetAddress = (address: string | undefined, isOnTestnet: boolean) =>
	Boolean(address) && isOnTestnet

const formatBps = (value: number) =>
	new Intl.NumberFormat("en-US").format(value)

export default SplitPaymentCheckout
