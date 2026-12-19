import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@stellar-scaffold/app-lib/styles.css"
import App from "./App.tsx"
import { WalletProvider } from "./providers/WalletProvider.tsx"

createRoot(document.getElementById("root") as HTMLElement).render(
	<StrictMode>
		<WalletProvider>
			<App />
		</WalletProvider>
	</StrictMode>,
)
