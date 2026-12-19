import SplitPaymentCheckout from "../components/SplitPaymentCheckout"
import styles from "./Home.module.css"

const Home = () => (
	<div className={styles.page}>
		<header className={styles.topbar}>
			<a className={styles.brand} href="/" aria-label="SplitTip home">
				<span className={styles.brandMark}>S</span>
				<span>
					split<span className={styles.brandAccent}>tip</span>
				</span>
			</a>
			<div className={styles.topbarRight}>
				<span className={styles.network}>
					<i /> STELLAR TESTNET
				</span>
				<a
					href="https://stellar.expert/explorer/testnet"
					target="_blank"
					rel="noreferrer"
				>
					Explorer ↗
				</a>
			</div>
		</header>

		<main className={styles.main}>
			<section className={styles.intro}>
				<div className={styles.eyebrow}>
					<span /> PAYMENTS, IN GOOD COMPANY
				</div>
				<h1>
					One payment.
					<br />
					<em>Everyone gets their share.</em>
				</h1>
				<p>
					Split SEP-41 tokens on Stellar in one signed transaction. Set the
					weights, check the preview, send the tip.
				</p>
			</section>

			<SplitPaymentCheckout />

			<footer className={styles.footer}>
				<span>BUILT ON STELLAR · TESTNET DEMO</span>
				<nav>
					<a
						href="https://developers.stellar.org/docs/build/smart-contracts"
						target="_blank"
						rel="noreferrer"
					>
						Soroban docs ↗
					</a>
				</nav>
			</footer>
		</main>
	</div>
)

export default Home
