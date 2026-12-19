import { contract } from "@stellar/stellar-sdk"
import { signTransaction } from "./wallet"

export interface SplitPaymentPart {
	recipient: string
	bps: number
}

interface SplitPaymentArgs {
	from: string
	token: string
	amount: bigint
	splits: SplitPaymentPart[]
}

interface SplitPaymentContract {
	split_payment: (
		args: SplitPaymentArgs,
		options?: contract.MethodOptions,
	) => Promise<contract.AssembledTransaction<void>>
}

interface SplitPaymentRequest extends SplitPaymentArgs {
	contractId: string
	rpcUrl: string
	networkPassphrase: string
	onSimulated?: () => void
	onSubmitted?: (hash: string) => void
}

export const simulateAndSubmitSplitPayment = async ({
	contractId,
	rpcUrl,
	networkPassphrase,
	from,
	token,
	amount,
	splits,
	onSimulated,
	onSubmitted,
}: SplitPaymentRequest): Promise<string> => {
	const client = await contract.Client.from<SplitPaymentContract>({
		contractId,
		rpcUrl,
		networkPassphrase,
		publicKey: from,
		signTransaction: (xdr) => signTransaction(xdr, { networkPassphrase }),
	})

	// Client method construction performs the RPC simulation before prompting the wallet.
	const assembled = await client.split_payment({ from, token, amount, splits })
	onSimulated?.()

	const sent = await assembled.signAndSend({
		watcher: {
			onSubmitted: (response) => {
				if (response?.hash) onSubmitted?.(response.hash)
			},
		},
	})
	const hash = sent.sendTransactionResponse?.hash
	if (!hash) throw new Error("The RPC did not return a transaction hash.")
	return hash
}
