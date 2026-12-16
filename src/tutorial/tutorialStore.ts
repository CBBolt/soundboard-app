import { create } from "zustand";

import { evaluateCondition } from "./tutorials/helpers";
import type { TutorialFlow, TutorialStep } from "./_types/tutorial";

type TutorialStore = {
  active: boolean;
  flows: Record<string, TutorialFlow>;
  currentFlowId: string;
  stepIndex: number;

  startFlow: (flows: Record<string, TutorialFlow>, startFlowId: string) => void;
  goToFlow: (flowId: string) => void;
  next: () => void;
  prev: () => void;
  stop: () => void;
};

// Skips steps whose conditions say they don't apply right now
// (e.g. "open the sidebar" when it is already open).
function findStepIndex(
  steps: TutorialStep[],
  startIndex: number,
  dir: 1 | -1 = 1,
) {
  for (let i = startIndex; i >= 0 && i < steps.length; i += dir) {
    const step = steps[i];
    if (!step.condition || evaluateCondition(step.condition)) return i;
  }
  return -1;
}

export const useTutorial = create<TutorialStore>()((set, get) => ({
  active: false,
  flows: {},
  currentFlowId: "",
  stepIndex: 0,

  startFlow: (flows, startFlowId) =>
    set({ active: true, flows, currentFlowId: startFlowId, stepIndex: 0 }),

  goToFlow: (flowId) => set({ currentFlowId: flowId, stepIndex: 0 }),

  next: () => {
    const { flows, currentFlowId, stepIndex, stop } = get();
    const nextIndex = findStepIndex(flows[currentFlowId].steps, stepIndex + 1);

    if (nextIndex === -1) stop();
    else set({ stepIndex: nextIndex });
  },

  // Back to the previous step that still applies; stays put on the first.
  prev: () => {
    const { flows, currentFlowId, stepIndex } = get();
    const prevIndex = findStepIndex(
      flows[currentFlowId].steps,
      stepIndex - 1,
      -1,
    );

    if (prevIndex !== -1) set({ stepIndex: prevIndex });
  },

  stop: () => set({ active: false, stepIndex: 0 }),
}));
