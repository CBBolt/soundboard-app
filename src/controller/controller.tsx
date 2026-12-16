import ReactDOM from "react-dom/client";

import "../index.css";
import "./controller.css";
import "../lib/icons/register";
import ControllerApp from "./ControllerApp";
import { trackClickThrough, trackWindowDrag } from "./clickThrough";

trackClickThrough();
trackWindowDrag();

ReactDOM.createRoot(document.getElementById("root")!).render(<ControllerApp />);
