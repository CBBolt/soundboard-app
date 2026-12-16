import { useAppStartup } from "./hooks/useAppStartup";
import { useLibrary } from "./store/library";
import { useUI } from "./store/ui";

import ActionsBar from "./components/ActionsBar";
import AppModals from "./components/AppModals";
import BoardManager from "./components/Board/BoardManager";
import NotificationManager from "./components/Notifications/NotificationManager";
import SideBar from "./components/SideBar";
import SoundsTab from "./components/Sound/SoundsTab";
import Splashscreen from "./components/SplashScreen";
import TagManager from "./components/Tag/TagManager";
import GlobalTooltip from "./components/Tooltip/GlobalTooltip";

import styles from "./styles/App.module.css";

/*

REQUESTS:
 - Custom Icons (SVG upload, / draw?)
 - Multiple pop out boards
 - Smaller text for board tiles

*/

// Layout only: data lives in src/store, startup logic in useAppStartup.
function App() {
  useAppStartup();

  const ready = useLibrary((s) => s.ready);
  const tab = useUI((s) => s.tab);

  if (!ready) return <Splashscreen />;

  return (
    <div className={styles.app}>
      <NotificationManager />
      <GlobalTooltip />
      <ActionsBar />
      <AppModals />

      <div className={styles.main}>
        <SideBar />

        <main className={styles.content}>
          {tab === "SOUND" ? (
            <SoundsTab />
          ) : tab === "BOARD" ? (
            <BoardManager />
          ) : (
            <TagManager />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
