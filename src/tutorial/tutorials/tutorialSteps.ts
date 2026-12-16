import type { TutorialFlow } from "../_types/tutorial";

const createFlow = (id: string, ...flows: TutorialFlow[]): TutorialFlow => ({
  id,
  steps: flows.flatMap((flow) => flow.steps),
});

export const sounds: Record<string, TutorialFlow> = {
  sounds: {
    id: "sounds",
    steps: [
      {
        id: "1",
        text: "Let's go ahead and add your first sound!",
      },
      {
        id: "3",
        text: "Go to Sounds",
        placement: "right",
        target: "[data-tour='SOUND-button']",
        advance: "click-target",
        condition: [{ type: "sidebar-item", item: "SOUND" }],
      },
      {
        id: "4",
        text: "Click here to add a sound",
        placement: "right",
        target: "[data-tour='add-sound']",
        advance: "click-target",
      },
      {
        id: "5",
        text: "Here you can add a sound via file, link, or record your own!",
        placement: "left",
        target: "[data-tour='add-sound-modal']",
        advance: "click-target",
      },
    ],
  },
};

export const boards: Record<string, TutorialFlow> = {
  boards: {
    id: "boards",
    steps: [
      {
        id: "1",
        text: "Once you have some sounds and have customized them, it's time to setup a board!",
      },
      {
        id: "3",
        text: "Go to Boards",
        placement: "right",
        target: "[data-tour='BOARD-button']",
        advance: "click-target",
        condition: [{ type: "sidebar-item", item: "BOARD" }],
      },
      {
        id: "4",
        text: "Here you can add boards and edit the layout of the sounds",
      },
      {
        id: "5",
        text: "For fun, let's make a new board",
        placement: "left",
        target: "[data-tour='add-board']",
        advance: "click-target",
        condition: [{ type: "boards-created" }],
      },
      {
        id: "6",
        text: "Here you can rename the board, pick its style, and show it on the overlay. Changes save automatically",
        target: "[data-tour='board-edit-bar']",
      },
      {
        id: "7",
        text: "Click here to add a tile. Pick a sound, or an empty slot to leave a gap",
        target: "[data-tour='board-add-sound']",
        placement: "right",
        advance: "click-target",
      },
      {
        id: "8",
        placement: "top",
        text: "Click a tile to play it. Hover a tile to change its sound or remove it",
      },
      {
        id: "9",
        placement: "top",
        text: "Tiles can also be swapped by dragging and dropping them",
      },
    ],
  },
};

export const tags: Record<string, TutorialFlow> = {
  tags: {
    id: "tags",
    steps: [
      {
        id: "1",
        text: "Tags can be used to better organize sounds and are super simple",
      },
      {
        id: "3",
        text: "Go to Tags",
        placement: "right",
        target: "[data-tour='TAG-button']",
        advance: "click-target",
        condition: [{ type: "sidebar-item", item: "TAG" }],
      },
      {
        id: "4",
        text: "Create a tag here and give it a name and color. Click a tag to edit it",
        placement: "bottom",
        target: "[data-tour='add-tag']",
      },
      {
        id: "5",
        text: "Once you have tags, they can be added to sounds!",
      },
    ],
  },
};

export const overlay: Record<string, TutorialFlow> = {
  overlay: {
    id: "overlay",
    steps: [
      {
        id: "1",
        text: "The controller overlay is useful for allowing you to trigger sounds over games or other windows",
      },
      {
        id: "2",
        text: "Here is the toggle for the overlay",
        placement: "bottom",
        target: "[data-tour='overlay-controller']",
        advance: "click-target",
      },
      {
        id: "3",
        text: "To change what the overlay shows, go to a board and click Show on overlay",
      },
      {
        id: "4",
        text: "This can also be toggled via the hotkey set in settings",
      },
    ],
  },
};

export const baseTutorial = {
  baseTutorial: createFlow(
    "baseTutorial",
    { id: "welcome", steps: [{ id: "1", text: "Welcome to the soundboard!" }] },
    sounds.sounds,
    boards.boards,
    overlay.overlay,
    tags.tags,
  ),
};
