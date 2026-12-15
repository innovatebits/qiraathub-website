/**
 * Window event that opens the reading-settings drawer. It lives in its own module so a component that only
 * needs to ask for the drawer (the reader) does not import the large drawer component to get a string.
 */
export const OPEN_SETTINGS_EVENT = "reader-settings:open";
