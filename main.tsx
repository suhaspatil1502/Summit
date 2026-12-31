import { createRoot } from "react-dom/client"
import Summit from "./Summit"

const root = document.getElementById("root")
if (root) createRoot(root).render(<Summit initialTime={Date.now()} />)
