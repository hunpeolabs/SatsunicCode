import { Component, type ReactNode } from "react";
/** Keep navigation available when a module/chunk fails. Never discard edits silently. */
export default class StudioModuleBoundary extends Component<
  {
    children: ReactNode;
    title: string;
    description: string;
    reloadLabel: string;
  },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="studio-panel" role="alert">
        <h1>{this.props.title}</h1>
        <p>{this.props.description}</p>
        <button type="button" onClick={() => window.location.reload()}>
          {this.props.reloadLabel}
        </button>
      </section>
    );
  }
}
