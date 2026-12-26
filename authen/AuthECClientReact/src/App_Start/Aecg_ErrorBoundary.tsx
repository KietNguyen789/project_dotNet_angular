import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { STR_SHELL_RESOURCE } from "~/Resources/Aecr_Shell";

// Keeps the menu usable when one page fails to render or to download.
export class Aecg_ErrorBoundary extends Component<
  { children: ReactNode },
  { bolFailed: boolean }
> {
  state = { bolFailed: false };

  static getDerivedStateFromError() {
    return { bolFailed: true };
  }

  componentDidCatch(ex: Error, objInfo: ErrorInfo) {
    console.error("Aecg_ErrorBoundary.tsx", ex, objInfo.componentStack);
  }

  render() {
    if (!this.state.bolFailed) return this.props.children;
    const hshLocalLabels = SalGetLocalLabels(STR_SHELL_RESOURCE);
    return (
      <section className="status-page" role="alert">
        <p className="status-page__code">500</p>
        <h1>{hshLocalLabels.RTXT_ERROR_TITLE}</h1>
        <p>{hshLocalLabels.RTXT_ERROR_DESC}</p>
        <AecButton onClick={() => window.location.reload()}>
          {hshLocalLabels.RTXT_ERROR_RELOAD}
        </AecButton>
      </section>
    );
  }
}
