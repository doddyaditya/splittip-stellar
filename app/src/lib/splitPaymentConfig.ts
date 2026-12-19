import { Networks, StrKey } from "@stellar/stellar-sdk"

const configuredNetwork = import.meta.env.VITE_STELLAR_NETWORK?.toLowerCase()

export const splitPaymentConfig = {
	network: configuredNetwork || "testnet",
	networkPassphrase: Networks.TESTNET,
	rpcUrl:
		import.meta.env.VITE_STELLAR_RPC_URL ||
		"https://soroban-testnet.stellar.org",
	splitContractId: import.meta.env.VITE_SPLIT_CONTRACT_ID?.trim() || "",
	tokenContractId: import.meta.env.VITE_TOKEN_CONTRACT_ID?.trim() || "",
	tokenSymbol: import.meta.env.VITE_TOKEN_SYMBOL?.trim() || "TOKEN",
}

export const isTestnetConfig = splitPaymentConfig.network === "testnet"

export const contractConfigError = () => {
	if (!isTestnetConfig)
		return "This demo is configured for Stellar Testnet only."
	if (!splitPaymentConfig.splitContractId)
		return "Set VITE_SPLIT_CONTRACT_ID to enable payments."
	if (!splitPaymentConfig.tokenContractId)
		return "Set VITE_TOKEN_CONTRACT_ID to enable payments."
	if (!StrKey.isValidContract(splitPaymentConfig.splitContractId)) {
		return "VITE_SPLIT_CONTRACT_ID must be a valid Stellar contract address (C...)."
	}
	if (!StrKey.isValidContract(splitPaymentConfig.tokenContractId)) {
		return "VITE_TOKEN_CONTRACT_ID must be a valid Stellar token contract address (C...)."
	}
	return undefined
}
