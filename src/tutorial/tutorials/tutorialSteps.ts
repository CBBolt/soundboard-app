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
        id: "2",
        text: "Go to Sounds",
        placement: "right",
        target: "[data-tour='SOUND-button']",
        advance: "click-target",
        condition: [{ type: "sidebar-item", item: "SOUND" }],
      },
      {
        id: "3",
        text: "Click here to add a sound",
        placement: "right",
        target: "[data-tour='add-sound']",
        advance: "click-target",
      },
      {
        id: "4",
        text: "Add a sound from a file, record your own, or grab one from YouTube",
        placement: "right",
        target: "[data-tour='add-sound-modal']",
      },
      {
        id: "5",
        text: "Click a sound to play it. Use the pencil next to it to change its name, icon, color, tags and hotkey, or to trim it",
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
        text: "Once you have some sounds and have customized them, it's time to set up a board!",
      },
      {
        id: "2",
        text: "Go to Boards",
        placement: "right",
        target: "[data-tour='BOARD-button']",
        advance: "click-target",
        condition: [{ type: "sidebar-item", item: "BOARD" }],
      },
      {
        id: "3",
        text: "A board is a set of sounds laid out for the overlay. Make as many as you like and pick one to show",
      },
      {
        id: "4",
        text: "For fun, let's make a new board",
        placement: "bottom",
        target: "[data-tour='add-board']",
        advance: "click-target",
        condition: [{ type: "boards-created" }],
      },
      {
        id: "5",
        text: "Here you can rename the board, pick its style, and show it on the overlay. Changes save automatically",
        target: "[data-tour='board-edit-bar']",
      },
      {
        id: "6",
        text: "Click here to add a tile",
        target: "[data-tour='board-add-sound']",
        placement: "right",
        advance: "click-target",
      },
      {
        id: "7",
        text: "Pick a sound for the tile, or Empty slot to leave a gap",
        target: "[role='dialog']",
        placement: "top",
      },
      {
        id: "8",
        placement: "top",
        text: "Click a tile to play it. Hover a tile to change its sound or clear it",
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
        id: "2",
        text: "Go to Tags",
        placement: "right",
        target: "[data-tour='TAG-button']",
        advance: "click-target",
        condition: [{ type: "sidebar-item", item: "TAG" }],
      },
      {
        id: "3",
        text: "Create a tag here and give it a name and color. Click a tag to edit it",
        placement: "bottom",
        target: "[data-tour='add-tag']",
      },
      {
        id: "4",
        text: "Add tags to a sound from its editor, then click the tag chips above your sounds to filter by them",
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
        text: "The overlay lets you play sounds from a small window that stays on top of games and other apps",
      },
      {
        id: "2",
        text: "This button shows or hides the overlay",
        placement: "bottom",
        target: "[data-tour='overlay-controller']",
        advance: "click-target",
      },
      {
        id: "3",
        text: "This shows which board is on the overlay and lets you change it. You can also click Show on overlay on any board",
        placement: "right",
        target: "[data-tour='overlay-card']",
      },
      {
        id: "4",
        text: "On the overlay, drag the move button to reposition it and drag the bottom-right corner to resize it",
      },
      {
        id: "5",
        text: "You can also show or hide it with a hotkey, which you can change in Settings",
        placement: "bottom",
        target: "[data-tour='settings']",
      },
    ],
  },
};

// Only in the first-run tour: where to go next.
const finish: TutorialFlow = {
  id: "finish",
  steps: [
    {
      id: "1",
      text: "Sounds play through your default speakers and mic. Click here to see how to send them somewhere else",
      placement: "bottom",
      target: "[data-tour='audio-routing']",
    },
    {
      id: "2",
      text: "That's it! You can replay any of these tutorials from Help",
      placement: "bottom",
      target: "[data-tour='help']",
    },
  ],
};

export const baseTutorial = {
  baseTutorial: createFlow(
    "baseTutorial",
    { id: "welcome", steps: [{ id: "1", text: "Welcome to the soundboard!" }] },
    sounds.sounds,
    boards.boards,
    overlay.overlay,
    tags.tags,
    finish,
  ),
};
