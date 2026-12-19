import { onWalletChange } from "@stellar-scaffold/app-lib"
import { createContext, useEffect, useMemo, useState } from "react"

export interface WalletContextType {
	address?: string
	networkPassphrase?: string
}

export const WalletContext = createContext<WalletContextType | null>(null)

export const WalletProvider = ({ children }: { children: React.ReactNode }) => {
	const [address, setAddress] = useState<string>()
	const [networkPassphrase, setNetworkPassphrase] = useState<string>()

	// Subscribe to wallet state. Gets values immediately and on every subsequent
	// change: connect, disconnect, and the wallet switching networks.
	useEffect(() => {
		return onWalletChange((state) => {
			setAddress(state.address)
			setNetworkPassphrase(state.networkPassphrase)
		})
	}, [])

	const contextValue = useMemo(
		() => ({ address, networkPassphrase }),
		[address, networkPassphrase],
	)

	return <WalletContext value={contextValue}>{children}</WalletContext>
}
