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
  stop: () => void;
};

// Skips steps whose conditions say they don't apply right now
// (e.g. "open the sidebar" when it is already open).
function findNextStepIndex(steps: TutorialStep[], startIndex: number) {
  for (let i = startIndex; i < steps.length; i++) {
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
    const nextIndex = findNextStepIndex(
      flows[currentFlowId].steps,
      stepIndex + 1,
    );

    if (nextIndex === -1) stop();
    else set({ stepIndex: nextIndex });
  },

  stop: () => set({ active: false, stepIndex: 0 }),
}));
