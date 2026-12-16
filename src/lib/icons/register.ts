// Registers the bundled Material Design Icons with Iconify, so every
// "mdi:..." icon draws straight away with no network request.
import { addCollection } from "@iconify/react";
import { icons } from "@iconify-json/mdi";

addCollection(icons);
