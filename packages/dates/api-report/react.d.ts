/**
 * The present, renewed at the turn of each minute and at every return to the foreground, so a
 * screen never shows a time the phone has left. One timer, aligned to the minute, and one `AppState`
 * listener, both removed on unmount.
 */
export declare function useNow(): Date;