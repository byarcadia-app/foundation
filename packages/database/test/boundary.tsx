import { Component, type ReactNode } from "react";

/** The app's error boundary: it shows the message of what its tree threw. */
export class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override render() {
    const { error } = this.state;

    return error === null ? this.props.children : <p role="alert">{error.message}</p>;
  }
}
