/**
 * What differs between the website and the Android app. "@platform" stands for one of the two
 * implementations; Vite picks it when it builds.
 */
export interface Platform {
  /** An app that never needs a connection has no reason to say that there is none. */
  readonly showsOffline: boolean;
  /** Runs once, before the first render. */
  start(): void;
}
